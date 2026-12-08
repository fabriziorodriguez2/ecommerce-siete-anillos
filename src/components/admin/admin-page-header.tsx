import { cn } from "@/lib/utils";

type AdminPageHeaderProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
};

function AdminPageHeader({ eyebrow, title, description, action, className }: AdminPageHeaderProps) {
  return (
    <div className={cn("flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="max-w-3xl">
        {eyebrow ? (
          <p className="text-[0.6875rem] font-bold uppercase tracking-[0.16em] text-muted-foreground">{eyebrow}</p>
        ) : null}
        <h2 className="mt-1 text-2xl font-bold tracking-[-0.035em] sm:text-3xl">{title}</h2>
        {description ? <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export { AdminPageHeader };
