import * as React from "react";

import { cn } from "@/lib/utils";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      className={cn(
        "flex h-12 w-full rounded-control border border-input bg-surface px-5 text-base text-foreground shadow-[inset_0_1px_1px_rgb(43_38_34/0.03)] transition-[border-color,box-shadow] placeholder:text-muted-foreground/80 hover:border-muted-foreground/55 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-champagne/20 disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-70 aria-invalid:border-destructive aria-invalid:ring-4 aria-invalid:ring-destructive/10 md:text-sm",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
