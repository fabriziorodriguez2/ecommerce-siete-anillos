import { cn } from "@/lib/utils";

function AdminTableContainer({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("w-full min-w-0 max-w-full overflow-x-auto rounded-panel border border-border bg-surface shadow-soft", className)}
      {...props}
    />
  );
}

function AdminTable({ className, ...props }: React.ComponentProps<"table">) {
  return <table className={cn("w-full min-w-[48rem] border-collapse text-left text-sm", className)} {...props} />;
}

function AdminTableHead({ className, ...props }: React.ComponentProps<"thead">) {
  return <thead className={cn("border-b border-border bg-muted/70 text-xs text-muted-foreground", className)} {...props} />;
}

function AdminTableHeaderCell({ className, ...props }: React.ComponentProps<"th">) {
  return <th className={cn("px-4 py-3 font-bold", className)} {...props} />;
}

function AdminTableCell({ className, ...props }: React.ComponentProps<"td">) {
  return <td className={cn("border-b border-border/80 px-4 py-3.5 align-middle", className)} {...props} />;
}

export { AdminTable, AdminTableCell, AdminTableContainer, AdminTableHead, AdminTableHeaderCell };
