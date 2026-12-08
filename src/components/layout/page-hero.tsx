import { Container } from "@/components/layout/container";
import { Breadcrumbs, type BreadcrumbItem } from "@/components/navigation/breadcrumbs";

type PageHeroProps = {
  breadcrumbs: BreadcrumbItem[];
  title: string;
  description?: string;
};

/** Encabezado de las páginas interiores de la tienda. */
function PageHero({ breadcrumbs, title, description }: PageHeroProps) {
  return (
    <Container className="pt-2">
      <Breadcrumbs items={breadcrumbs} />
      <div className="mt-6 max-w-3xl sm:mt-10">
        <h1 className="font-display text-5xl font-semibold leading-[0.95] tracking-[-0.04em] text-dark sm:text-6xl">
          {title}
        </h1>
        {description ? <p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground">{description}</p> : null}
      </div>
    </Container>
  );
}

export { PageHero };
