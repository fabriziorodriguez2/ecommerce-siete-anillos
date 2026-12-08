import type { LucideIcon } from "lucide-react";
import { Gem } from "lucide-react";

import { cn } from "@/lib/utils";

type EmptyStateProps = {
  title: string;
  description: string;
  action?: React.ReactNode;
  icon?: LucideIcon;
  className?: string;
};

function EmptyState({ title, description, action, icon: Icon = Gem, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex min-h-72 flex-col items-center justify-center border border-dashed border-border bg-surface/60 px-6 py-12 text-center",
        className,
      )}
    >
      <div className="grid size-14 place-items-center rounded-full bg-champagne-soft text-dark">
        <Icon className="size-6" aria-hidden="true" />
      </div>
      <h3 className="mt-5 font-display text-3xl font-semibold leading-tight tracking-[-0.025em]">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">{description}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}

export { EmptyState };
