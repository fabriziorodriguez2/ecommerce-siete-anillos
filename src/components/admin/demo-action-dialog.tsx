"use client";

import { useRef, useState } from "react";
import { CheckCircle2, X } from "lucide-react";

import { Button } from "@/components/ui/button";

type DemoActionDialogProps = {
  triggerLabel: string;
  title: string;
  description: string;
  confirmLabel?: string;
  triggerVariant?: "default" | "secondary" | "outline" | "ghost" | "destructive";
  children?: React.ReactNode;
};

function DemoActionDialog({
  triggerLabel,
  title,
  description,
  confirmLabel = "Probar acción",
  triggerVariant = "outline",
  children,
}: DemoActionDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [notification, setNotification] = useState(false);

  function handleConfirm() {
    dialogRef.current?.close();
    setNotification(true);
    window.setTimeout(() => setNotification(false), 3500);
  }

  return (
    <>
      <Button type="button" variant={triggerVariant} onClick={() => dialogRef.current?.showModal()}>
        {triggerLabel}
      </Button>

      <dialog
        ref={dialogRef}
        className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-card border border-border bg-surface p-0 text-foreground shadow-lifted backdrop:bg-dark/45"
        onCancel={() => dialogRef.current?.close()}
      >
        <div className="p-6 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold tracking-[-0.025em]">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="-mr-2 -mt-2"
              onClick={() => dialogRef.current?.close()}
              aria-label="Cerrar modal"
            >
              <X aria-hidden="true" />
            </Button>
          </div>

          {children ? <div className="mt-6">{children}</div> : null}

          <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button type="button" variant="ghost" onClick={() => dialogRef.current?.close()}>
              Cancelar
            </Button>
            <Button type="button" onClick={handleConfirm}>{confirmLabel}</Button>
          </div>
        </div>
      </dialog>

      {notification ? (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-50 flex max-w-sm items-start gap-3 rounded-panel bg-dark p-4 text-sm text-dark-foreground shadow-lifted"
        >
          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-champagne" aria-hidden="true" />
          <span>Acción demostrativa completada en la interfaz. No se guardó ningún cambio.</span>
        </div>
      ) : null}
    </>
  );
}

export { DemoActionDialog };
