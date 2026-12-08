import { Info } from "lucide-react";

function DemoNotice() {
  return (
    <div className="bg-dark text-dark-foreground">
      <div className="mx-auto flex min-h-9 max-w-[var(--container-max)] items-center justify-center gap-2 px-[var(--page-gutter)] py-2 text-center text-[0.6875rem] font-semibold tracking-[0.02em] sm:text-xs">
        <Info className="size-4 shrink-0" aria-hidden="true" />
        Las solicitudes se confirman manualmente. Abrir WhatsApp no confirma una compra ni reserva stock.
      </div>
    </div>
  );
}

export { DemoNotice };
