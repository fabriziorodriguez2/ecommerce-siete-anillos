"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Boxes,
  CircleDashed,
  ClipboardList,
  FolderTree,
  Gem,
  Layers,
  LayoutDashboard,
  Menu,
  Settings,
  Store,
  Users,
  X,
} from "lucide-react";

import { LogoutButton } from "@/components/admin/logout-button";
import { cn } from "@/lib/utils";

const adminNavigation = [
  { label: "Resumen", href: "/admin", icon: LayoutDashboard },
  { label: "Productos", href: "/admin/productos", icon: Gem },
  { label: "Categorías", href: "/admin/categorias", icon: FolderTree },
  { label: "Colecciones", href: "/admin/colecciones", icon: Layers },
  { label: "Inventario", href: "/admin/inventario", icon: Boxes },
  { label: "Pedidos", href: "/admin/pedidos", icon: ClipboardList },
  { label: "Guía de talles", href: "/admin/guia-de-talles", icon: CircleDashed },
  { label: "Administradores", href: "/admin/usuarios", icon: Users },
  { label: "Configuración", href: "/admin/configuracion", icon: Settings },
];

const pageTitles: Record<string, string> = {
  "/admin": "Resumen",
  "/admin/productos": "Productos",
  "/admin/productos/nuevo": "Nuevo producto",
  "/admin/categorias": "Categorías",
  "/admin/colecciones": "Colecciones",
  "/admin/guia-de-talles": "Guía de talles",
  "/admin/inventario": "Inventario",
  "/admin/pedidos": "Pedidos",
  "/admin/usuarios": "Administradores",
  "/admin/configuracion": "Configuración",
};

function getPageTitle(pathname: string) {
  if (pageTitles[pathname]) return pageTitles[pathname];
  if (pathname.startsWith("/admin/productos/")) return "Editar producto";
  if (pathname.startsWith("/admin/pedidos/")) return "Detalle del pedido";
  return "Administración";
}

function AdminNavigation({ onDark = false, onNavigate }: { onDark?: boolean; onNavigate?: () => void }) {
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
                onClick={onNavigate}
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
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const mobilePanelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const panel = mobilePanelRef.current;
    const focusable = panel?.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])');
    focusable?.[0]?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileOpen(false);
        menuButtonRef.current?.focus();
        return;
      }
      if (event.key !== "Tab" || !focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen]);

  return (
    <div className="min-h-screen bg-admin-background text-foreground">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-dark px-4 py-5 text-dark-foreground lg:flex">
        <Link href="/admin" className="flex min-h-12 items-center gap-3 px-3 text-lg font-bold leading-none">
          <Image src="/images/brand/siete-anillos-emblem-round.png" alt="" width={34} height={34} className="rounded-full" />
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
              <button
                ref={menuButtonRef}
                type="button"
                className="grid size-11 place-items-center rounded-panel hover:bg-muted lg:hidden"
                aria-label="Abrir navegación administrativa"
                aria-expanded={mobileOpen}
                aria-controls="admin-mobile-navigation"
                onClick={() => setMobileOpen(true)}
              >
                  <Menu className="size-5" aria-hidden="true" />
              </button>
              <Image src="/images/brand/siete-anillos-emblem-round.png" alt="" width={30} height={30} className="hidden rounded-full sm:block lg:hidden" />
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

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="presentation">
          <button type="button" className="absolute inset-0 bg-dark/55" aria-label="Cerrar navegación" onClick={() => { setMobileOpen(false); menuButtonRef.current?.focus(); }} />
          <div ref={mobilePanelRef} id="admin-mobile-navigation" role="dialog" aria-modal="true" aria-label="Navegación administrativa" className="absolute inset-y-0 left-0 w-[min(20rem,88vw)] overflow-y-auto bg-surface p-4 shadow-card">
            <div className="mb-6 flex items-center justify-between gap-3">
              <Link href="/admin" onClick={() => setMobileOpen(false)} className="flex items-center gap-3 font-bold">
                <Image src="/images/brand/siete-anillos-emblem-round.png" alt="" width={38} height={38} className="rounded-full" />
                Siete Anillos
              </Link>
              <button type="button" className="grid size-11 place-items-center rounded-panel hover:bg-muted" aria-label="Cerrar navegación" onClick={() => { setMobileOpen(false); menuButtonRef.current?.focus(); }}><X className="size-5" aria-hidden="true" /></button>
            </div>
            <AdminNavigation onNavigate={() => setMobileOpen(false)} />
            <Link href="/" onClick={() => setMobileOpen(false)} className="mt-4 flex min-h-11 items-center gap-3 border-t border-border px-3 pt-4 text-sm font-semibold text-muted-foreground">
              <Store className="size-4" aria-hidden="true" /> Ver tienda
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export { AdminShell };
