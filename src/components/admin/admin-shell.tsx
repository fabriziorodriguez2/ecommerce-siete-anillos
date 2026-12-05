"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Boxes,
  ClipboardList,
  FolderTree,
  Gem,
  LayoutDashboard,
  Menu,
  Settings,
  Store,
} from "lucide-react";

import { LogoutButton } from "@/components/admin/logout-button";
import { cn } from "@/lib/utils";

const adminNavigation = [
  { label: "Resumen", href: "/admin", icon: LayoutDashboard },
  { label: "Productos", href: "/admin/productos", icon: Gem },
  { label: "Categorías", href: "/admin/categorias", icon: FolderTree },
  { label: "Inventario", href: "/admin/inventario", icon: Boxes },
  { label: "Pedidos", href: "/admin/pedidos", icon: ClipboardList },
  { label: "Configuración", href: "/admin/configuracion", icon: Settings },
];

const pageTitles: Record<string, string> = {
  "/admin": "Resumen",
  "/admin/productos": "Productos",
  "/admin/productos/nuevo": "Nuevo producto",
  "/admin/categorias": "Categorías",
  "/admin/inventario": "Inventario",
  "/admin/pedidos": "Pedidos",
  "/admin/configuracion": "Configuración",
};

function getPageTitle(pathname: string) {
  if (pageTitles[pathname]) return pageTitles[pathname];
  if (pathname.startsWith("/admin/productos/")) return "Editar producto";
  if (pathname.startsWith("/admin/pedidos/")) return "Detalle del pedido";
  return "Administración";
}

function AdminNavigation({ onDark = false }: { onDark?: boolean }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Navegación administrativa">
      <ul className="grid gap-1.5">
        {adminNavigation.map((item) => {
          const active =
            item.href === "/admin"
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={cn(
                  "flex min-h-11 items-center gap-3 rounded-panel px-3 text-sm font-semibold transition-colors",
                  onDark
                    ? active
                      ? "bg-dark-foreground text-dark"
                      : "text-dark-foreground/65 hover:bg-dark-foreground/10 hover:text-dark-foreground"
                    : active
                      ? "bg-muted text-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
                aria-current={active ? "page" : undefined}
              >
                <item.icon className="size-4.5" aria-hidden="true" />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

type AdminShellProps = {
  children: React.ReactNode;
  admin: { name: string; email: string };
};

function AdminShell({ children, admin }: AdminShellProps) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-admin-background text-foreground">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-dark px-4 py-5 text-dark-foreground lg:flex">
        <Link href="/admin" className="flex min-h-12 items-center px-3 font-display text-2xl leading-none">
          Siete Anillos
        </Link>

        <div className="mt-8 flex-1">
          <AdminNavigation onDark />
        </div>

        <Link
          href="/"
          className="flex min-h-11 items-center gap-3 rounded-panel px-3 text-sm font-semibold text-dark-foreground/65 hover:bg-dark-foreground/10 hover:text-dark-foreground"
        >
          <Store className="size-4.5" aria-hidden="true" /> Ver tienda
        </Link>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-border bg-surface">
          <div className="flex min-h-18 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <details className="group relative lg:hidden">
                <summary className="grid size-11 cursor-pointer list-none place-items-center rounded-panel hover:bg-muted [&::-webkit-details-marker]:hidden">
                  <Menu className="size-5" aria-hidden="true" />
                  <span className="sr-only">Abrir navegación administrativa</span>
                </summary>
                <div className="absolute left-0 top-[calc(100%+0.5rem)] w-[min(20rem,calc(100vw-2rem))] rounded-panel border border-border bg-surface p-3 shadow-card">
                  <AdminNavigation />
                  <Link
                    href="/"
                    className="mt-3 flex min-h-11 items-center gap-3 border-t border-border px-3 pt-3 text-sm font-semibold text-muted-foreground"
                  >
                    <Store className="size-4" aria-hidden="true" /> Ver tienda
                  </Link>
                </div>
              </details>
              <h1 className="min-w-0 truncate text-lg font-bold tracking-[-0.02em]">{getPageTitle(pathname)}</h1>
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden max-w-48 truncate text-sm text-muted-foreground sm:inline">{admin.name}</span>
              <LogoutButton />
            </div>
          </div>
        </header>

        <main className="min-w-0 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}

export { AdminShell };
