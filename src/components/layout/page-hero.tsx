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
    <Container className="pb-10 pt-3 sm:pb-14 sm:pt-5">
      <Breadcrumbs items={breadcrumbs} />
      <h1 className="text-title mt-6 max-w-4xl break-words text-[clamp(2.6rem,9vw,5rem)] sm:mt-10">{title}</h1>
      {description ? <p className="mt-4 max-w-xl whitespace-pre-line leading-7 text-muted-foreground">{description}</p> : null}
    </Container>
  );
}

export { PageHero };
