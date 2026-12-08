import Link from "next/link";

type BreadcrumbItem = {
  label: string;
  href?: string;
};

type BreadcrumbsProps = {
  items: BreadcrumbItem[];
};

function Breadcrumbs({ items }: BreadcrumbsProps) {
  return (
    <nav aria-label="Migas de pan">
      <ol className="flex min-h-11 flex-wrap items-center gap-1 text-sm text-muted-foreground">
        {items.map((item, index) => {
          const current = index === items.length - 1;

          return (
            <li key={`${item.label}-${index}`} className="flex min-w-0 max-w-full items-center gap-2">
              {index > 0 ? <span className="text-muted-foreground/50" aria-hidden="true">/</span> : null}
              {item.href && !current ? (
                <Link className="min-w-0 break-words rounded-sm px-1 py-2 hover:text-foreground" href={item.href}>
                  {item.label}
                </Link>
              ) : (
                <span className="min-w-0 break-words px-1 py-2 text-foreground" aria-current={current ? "page" : undefined}>
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export { Breadcrumbs };
export type { BreadcrumbItem };
