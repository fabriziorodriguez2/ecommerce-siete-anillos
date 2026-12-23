import { cn } from "@/lib/utils";

type EmptyStateProps = {
  title: string;
  description: string;
  action?: React.ReactNode;
  /** Ilustración decorativa opcional. */
  art?: React.ReactNode;
  className?: string;
};

function EmptyState({ title, description, action, art, className }: EmptyStateProps) {
  return (
    <div className={cn("flex min-h-72 flex-col items-center justify-center px-6 py-12 text-center", className)}>
      {art ? <div className="mb-6 text-champagne">{art}</div> : null}
      <h2 className="text-title max-w-lg text-3xl">{title}</h2>
      <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">{description}</p>
      {action ? <div className="mt-7">{action}</div> : null}
    </div>
  );
}

export { EmptyState };
