"use client";

import { useActionState, useState } from "react";
import { Eye, EyeOff, LockKeyhole, LogIn } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { loginAction, type LoginState } from "@/modules/auth/actions";

const initialState: LoginState = {};

function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, initialState);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={formAction} className="mt-8 grid gap-5">
      <Field>
        <FieldLabel htmlFor="admin-email">Correo electrónico</FieldLabel>
        <Input
          id="admin-email"
          name="email"
          type="email"
          autoComplete="username"
          className="rounded-panel"
          required
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="admin-password">Contraseña</FieldLabel>
        <div className="relative">
          <Input
            id="admin-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            className="rounded-panel pr-12"
            required
          />
          <button type="button" className="absolute right-1 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-control text-muted-foreground hover:bg-muted hover:text-foreground" aria-label={showPassword ? "Ocultar clave" : "Mostrar clave"} aria-pressed={showPassword} onClick={() => setShowPassword((value) => !value)}>
            {showPassword ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
          </button>
        </div>
      </Field>

      {state.error ? (
        <p role="alert" className="rounded-panel border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
          {state.error}
        </p>
      ) : null}

      <Button type="submit" size="lg" disabled={pending}>
        {pending ? <LockKeyhole className="animate-pulse" aria-hidden="true" /> : <LogIn aria-hidden="true" />}
        {pending ? "Verificando…" : "Ingresar"}
      </Button>
    </form>
  );
}

export { LoginForm };
