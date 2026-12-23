"use client";

import { useId } from "react";
import { X } from "lucide-react";

import { cn } from "@/lib/utils";

type SheetProps = {
  ref: React.RefObject<HTMLDialogElement | null>;
  title: string;
  side?: "center" | "left" | "right";
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
};

/**
 * `<dialog>` nativo: el navegador atrapa el foco, cierra con Escape y devuelve el foco al abridor.
 * Se abre con `ref.current?.showModal()`.
 */
function Sheet({ ref, title, side = "center", children, footer, className }: SheetProps) {
  const titleId = useId();
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className={cn("sheet", `sheet--${side}`, className)}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
    >
      <div className="flex shrink-0 items-center justify-between gap-4 border-b border-border py-2 pl-5 pr-2 sm:pl-8 sm:pr-4">
        <h2 id={titleId} className="text-title text-2xl">{title}</h2>
        <form method="dialog">
          <button className="grid size-11 place-items-center transition-colors hover:bg-muted" aria-label="Cerrar">
            <X className="size-5 stroke-[1.4]" aria-hidden="true" />
          </button>
        </form>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-6 sm:px-8">{children}</div>
      {footer ? <div className="shrink-0 border-t border-border px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:px-8">{footer}</div> : null}
    </dialog>
  );
}

export { Sheet };
