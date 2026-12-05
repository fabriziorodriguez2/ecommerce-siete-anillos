import * as React from "react";
import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

type CategoryChipProps = React.ComponentProps<"button"> & {
  selected?: boolean;
};

function CategoryChip({ className, selected = false, children, ...props }: CategoryChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "inline-flex min-h-11 items-center gap-2 rounded-control border px-4 text-sm font-semibold transition-[background-color,border-color,color,box-shadow] duration-200",
        selected
          ? "border-dark bg-dark text-dark-foreground"
          : "border-input bg-surface text-foreground hover:border-dark",
        className,
      )}
      {...props}
    >
      {selected ? <Check className="size-4" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}

export { CategoryChip };
