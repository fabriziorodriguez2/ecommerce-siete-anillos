import type { Metadata } from "next";
import Image from "next/image";

import { LoginForm } from "@/components/admin/login-form";

export const metadata: Metadata = { title: "Ingresar" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<{ passwordChanged?: string }>;

export default async function AdminLoginPage({ searchParams }: { searchParams: SearchParams }) {
  const query = await searchParams;
  return (
    <main className="grid min-h-screen bg-admin-background lg:grid-cols-[minmax(24rem,0.9fr)_1.1fr]">
      <section className="relative z-10 flex items-center px-5 py-10 sm:px-10 lg:px-16">
        <div className="mx-auto w-full max-w-md animate-in fade-in slide-in-from-bottom-3 duration-500">
          <div className="flex items-center gap-3">
            <Image src="/images/brand/siete-anillos-emblem-round.png" alt="Isotipo de Siete Anillos" width={48} height={48} className="rounded-full" priority />
            <p className="text-lg font-bold tracking-[-0.02em]">Siete Anillos</p>
          </div>
          <div className="mt-12">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">Administración</p>
            <h1 className="mt-3 text-4xl font-bold tracking-[-0.045em] sm:text-5xl">Bienvenido de nuevo</h1>
            <p className="mt-4 max-w-sm text-sm leading-6 text-muted-foreground">Gestioná el catálogo, el inventario y las solicitudes de la tienda.</p>
          </div>
          {query.passwordChanged ? <p role="status" className="mt-6 rounded-panel bg-success/10 p-3 text-sm text-success">Contraseña actualizada. Ingresá nuevamente.</p> : null}
          <LoginForm />
        </div>
      </section>
      <section className="relative hidden min-h-screen overflow-hidden bg-dark lg:block" aria-hidden="true">
        <Image src="/images/campaign/hero-bands.webp" alt="" fill sizes="55vw" className="object-cover opacity-90" priority />
        <div className="absolute inset-0 bg-gradient-to-t from-dark/75 via-dark/10 to-transparent" />
        <div className="absolute inset-x-12 bottom-12 max-w-lg text-white">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-white/70">Siete Anillos</p>
          <p className="mt-3 text-3xl font-semibold leading-tight tracking-[-0.035em]">Un espacio claro para cuidar cada pieza y cada pedido.</p>
        </div>
      </section>
    </main>
  );
}
