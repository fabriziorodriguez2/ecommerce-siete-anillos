"use client";

import { useId, useRef } from "react";
import { X } from "lucide-react";

import { Button } from "@/components/ui/button";

type PersistentActionDialogProps = {
  action: (formData: FormData) => void | Promise<void>;
  triggerLabel: string;
  title: string;
  description: string;
  confirmLabel: string;
  triggerVariant?: "default" | "secondary" | "outline" | "ghost" | "destructive";
  children?: React.ReactNode;
};

function PersistentActionDialog({
  action,
  triggerLabel,
  title,
  description,
  confirmLabel,
  triggerVariant = "outline",
  children,
}: PersistentActionDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  return (
    <>
      <Button type="button" variant={triggerVariant} onClick={() => dialogRef.current?.showModal()}>
        {triggerLabel}
      </Button>
      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-card border border-border bg-surface p-0 text-foreground shadow-lifted backdrop:bg-dark/45"
        onCancel={() => dialogRef.current?.close()}
      >
        <form action={action} className="p-6 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id={titleId} className="text-xl font-bold tracking-[-0.025em]">{title}</h2>
              <p id={descriptionId} className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
            </div>
            <Button type="button" variant="ghost" size="icon" className="-mr-2 -mt-2" onClick={() => dialogRef.current?.close()} aria-label="Cerrar modal">
              <X aria-hidden="true" />
            </Button>
          </div>
          {children ? <div className="mt-6">{children}</div> : null}
          <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button type="button" variant="ghost" onClick={() => dialogRef.current?.close()}>Cancelar</Button>
            <Button type="submit">{confirmLabel}</Button>
          </div>
        </form>
      </dialog>
    </>
  );
}

export { PersistentActionDialog };
