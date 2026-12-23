import { Plus } from "lucide-react";

/** `<details>` nativo: funciona sin JavaScript y con teclado. */
function Accordion({ title, defaultOpen = false, children }: { title: string; defaultOpen?: boolean; children: React.ReactNode }) {
  return (
    <details open={defaultOpen} className="accordion group border-b border-border">
      <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-4 text-sm">
        {title}
        <Plus className="size-4 shrink-0 stroke-[1.4] transition-transform duration-300 group-open:rotate-45" aria-hidden="true" />
      </summary>
      <div className="pb-6 text-sm leading-6 text-muted-foreground">{children}</div>
    </details>
  );
}

export { Accordion };
