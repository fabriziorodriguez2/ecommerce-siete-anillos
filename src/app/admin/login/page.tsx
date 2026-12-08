import type { Metadata } from "next";

import { LoginForm } from "@/components/admin/login-form";

export const metadata: Metadata = { title: "Ingresar" };
export const dynamic = "force-dynamic";

export default function AdminLoginPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-admin-background px-4 py-10">
      <section className="w-full max-w-md rounded-panel border border-border bg-surface p-6 sm:p-8">
        <p className="font-display text-2xl leading-none">Siete Anillos</p>

        <div className="mt-8">
          <h1 className="font-display text-4xl tracking-[-0.03em]">Ingresar</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">Panel de administración de la tienda.</p>
        </div>

        <LoginForm />

      </section>
    </main>
  );
}
