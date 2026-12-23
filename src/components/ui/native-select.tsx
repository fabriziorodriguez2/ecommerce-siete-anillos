import { cn } from "@/lib/utils";

function NativeSelect({ className, ...props }: React.ComponentProps<"select">) {
  return (
    <select
      className={cn(
        "h-12 w-full rounded-control border border-input bg-surface px-3 text-base transition-[border-color,box-shadow] hover:border-muted-foreground/55 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-champagne/20 aria-invalid:border-destructive md:text-sm",
        className,
      )}
      {...props}
    />
  );
}

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(
        "w-full rounded-control border border-input bg-surface px-4 py-3 text-base leading-6 transition-[border-color,box-shadow] placeholder:text-muted-foreground/80 hover:border-muted-foreground/55 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-champagne/20 aria-invalid:border-destructive md:text-sm",
        className,
      )}
      {...props}
    />
  );
}

export { NativeSelect, Textarea };
