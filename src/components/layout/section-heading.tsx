import { cn } from "@/lib/utils";

type SectionHeadingProps = {
  title: string;
  description?: string;
  className?: string;
  id?: string;
  as?: "h1" | "h2";
  size?: "page" | "section";
};

function SectionHeading({ title, description, className, id, as: Heading = "h2", size = "section" }: SectionHeadingProps) {
  return (
    <div className={cn("max-w-2xl", className)}>
      <Heading
        id={id}
        className={cn(
          "text-balance font-display font-medium tracking-[-0.015em] text-dark",
          size === "page" ? "text-[clamp(2.75rem,6vw,4.5rem)] leading-[0.98]" : "text-[clamp(2rem,4vw,3rem)] leading-[1.05]",
        )}
      >
        {title}
      </Heading>
      {description ? <p className="mt-4 max-w-xl text-base leading-7 text-muted-foreground">{description}</p> : null}
    </div>
  );
}

export { SectionHeading };
