import type { Metadata } from "next";
import { Gem, ShieldCheck } from "lucide-react";

import { LoginForm } from "@/components/admin/login-form";

export const metadata: Metadata = { title: "Ingresar" };
export const dynamic = "force-dynamic";

export default function AdminLoginPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-admin-background px-4 py-10">
      <section className="w-full max-w-md rounded-card border border-border bg-surface p-6 shadow-lifted sm:p-8">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-full bg-dark text-dark-foreground">
            <Gem className="size-5" aria-hidden="true" />
          </span>
          <div>
            <p className="font-display text-2xl leading-none">Siete Anillos</p>
            <p className="mt-1 text-xs font-bold uppercase tracking-[0.15em] text-muted-foreground">Administración</p>
          </div>
        </div>

        <div className="mt-8">
          <h1 className="font-display text-4xl tracking-[-0.03em]">Ingresar</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Acceso exclusivo para personas administradoras autorizadas.
          </p>
        </div>

        <LoginForm />

        <p className="mt-7 flex items-start gap-2 border-t border-border pt-5 text-xs leading-5 text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          La sesión se protege con una cookie cifrada, segura y no accesible desde JavaScript.
        </p>
      </section>
    </main>
  );
}
