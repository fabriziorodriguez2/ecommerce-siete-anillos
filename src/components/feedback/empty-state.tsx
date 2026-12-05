import { cn } from "@/lib/utils";

type EmptyStateProps = {
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
};

function EmptyState({ title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn("border-t border-border py-12", className)}>
      <h3 className="font-display text-3xl font-medium leading-tight text-dark">{title}</h3>
      <p className="mt-2 max-w-md text-base leading-7 text-muted-foreground">{description}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}

export { EmptyState };
