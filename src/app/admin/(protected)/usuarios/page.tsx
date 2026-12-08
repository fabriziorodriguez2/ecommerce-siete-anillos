import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  changeOwnPasswordAction,
  createAdminUserAction,
  resetAdminPasswordAction,
  setAdminUserActiveAction,
  updateAdminUserAction,
} from "@/modules/admin-users/actions";
import { listAdminUsers } from "@/modules/admin-users/service";
import { requireAdmin } from "@/modules/auth/server";

const formatter = new Intl.DateTimeFormat("es-UY", {
  dateStyle: "medium", timeStyle: "short", timeZone: "America/Montevideo",
});

const errorMessages: Record<string, string> = {
  conflict: "La operación dejaría el acceso administrativo en un estado inseguro.",
  "current-password": "La contraseña actual no coincide.",
  invalid: "Revisá los datos. Las contraseñas deben tener al menos 12 caracteres.",
  email: "Ese correo ya pertenece a otro administrador.",
  unexpected: "No se pudo completar la operación. Revisá los registros del servidor.",
};

type SearchParams = Promise<{ error?: string; success?: string }>;

export default async function AdminUsersPage({ searchParams }: { searchParams: SearchParams }) {
  const current = await requireAdmin();
  const [users, query] = await Promise.all([listAdminUsers(), searchParams]);

  return (
    <div className="grid gap-7">
      <AdminPageHeader title="Administradores" description="Gestioná el acceso al panel y la vigencia de cada cuenta." />

      {query.error ? <p role="alert" className="rounded-panel bg-destructive/10 p-4 text-sm text-destructive">{errorMessages[query.error] ?? errorMessages.unexpected}</p> : null}
      {query.success ? <p role="status" className="rounded-panel bg-success/10 p-4 text-sm text-success">Cambio guardado correctamente.</p> : null}

      <section className="rounded-panel border border-border bg-surface p-5 shadow-soft sm:p-6">
        <h2 className="text-lg font-bold">Nuevo administrador</h2>
        <p className="mt-1 text-sm text-muted-foreground">No existe registro público: sólo una sesión administrativa puede crear cuentas.</p>
        <form action={createAdminUserAction} className="mt-5 grid gap-4 md:grid-cols-3 md:items-end">
          <Field><FieldLabel htmlFor="new-admin-name">Nombre</FieldLabel><Input id="new-admin-name" name="name" required /></Field>
          <Field><FieldLabel htmlFor="new-admin-email">Correo</FieldLabel><Input id="new-admin-email" name="email" type="email" autoComplete="off" required /></Field>
          <Field><FieldLabel htmlFor="new-admin-password">Contraseña inicial</FieldLabel><Input id="new-admin-password" name="password" type="password" minLength={12} autoComplete="new-password" required /></Field>
          <Button type="submit" className="md:col-start-3">Crear administrador</Button>
        </form>
      </section>

      <section className="grid gap-3">
        <h2 className="text-lg font-bold">Cuentas</h2>
        {users.map((user) => (
          <article key={user.id} className="rounded-panel border border-border bg-surface p-4 shadow-soft sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-bold">{user.name}</h3>
                  <span className={`rounded-control px-2 py-1 text-xs font-bold ${user.isActive ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"}`}>{user.isActive ? "Activo" : "Inactivo"}</span>
                  {user.id === current.id ? <span className="text-xs text-muted-foreground">Tu cuenta</span> : null}
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{user.email}</p>
                <p className="mt-2 text-xs text-muted-foreground">Creado: {formatter.format(user.createdAt)} · Último acceso: {user.lastLoginAt ? formatter.format(user.lastLoginAt) : "Sin registro"}</p>
              </div>
              {user.id !== current.id ? (
                <form action={setAdminUserActiveAction.bind(null, user.id, !user.isActive)}>
                  <Button type="submit" variant={user.isActive ? "destructive" : "outline"}>{user.isActive ? "Desactivar" : "Activar"}</Button>
                </form>
              ) : null}
            </div>

            <div className="mt-4 grid gap-3 border-t border-border pt-4 lg:grid-cols-2">
              <details className="rounded-panel bg-muted p-3">
                <summary className="cursor-pointer font-semibold">Editar datos</summary>
                <form action={updateAdminUserAction.bind(null, user.id)} className="mt-4 grid gap-3">
                  <Field><FieldLabel htmlFor={`name-${user.id}`}>Nombre</FieldLabel><Input id={`name-${user.id}`} name="name" defaultValue={user.name} required /></Field>
                  <Field><FieldLabel htmlFor={`email-${user.id}`}>Correo</FieldLabel><Input id={`email-${user.id}`} name="email" type="email" defaultValue={user.email} required /></Field>
                  <Button type="submit" variant="outline">Guardar datos</Button>
                </form>
              </details>
              <details className="rounded-panel bg-muted p-3">
                <summary className="cursor-pointer font-semibold">Restablecer contraseña</summary>
                <form action={resetAdminPasswordAction.bind(null, user.id)} className="mt-4 grid gap-3">
                  <Field><FieldLabel htmlFor={`password-${user.id}`}>Nueva contraseña</FieldLabel><Input id={`password-${user.id}`} name="password" type="password" minLength={12} autoComplete="new-password" required /></Field>
                  <Button type="submit" variant="outline">Restablecer e invalidar sesiones</Button>
                </form>
              </details>
            </div>
          </article>
        ))}
      </section>

      <section id="mi-clave" className="rounded-panel border border-border bg-surface p-5 shadow-soft sm:p-6">
        <h2 className="text-lg font-bold">Cambiar mi contraseña</h2>
        <p className="mt-1 text-sm text-muted-foreground">Al guardarla se cerrará tu sesión actual.</p>
        <form action={changeOwnPasswordAction} className="mt-5 grid gap-4 md:grid-cols-2 md:items-end">
          <Field><FieldLabel htmlFor="current-password">Contraseña actual</FieldLabel><Input id="current-password" name="currentPassword" type="password" autoComplete="current-password" required /></Field>
          <Field><FieldLabel htmlFor="new-password">Nueva contraseña</FieldLabel><Input id="new-password" name="newPassword" type="password" minLength={12} autoComplete="new-password" required /></Field>
          <Button type="submit" className="md:col-start-2">Cambiar contraseña</Button>
        </form>
      </section>
    </div>
  );
}
