import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/layout/section-heading";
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
      <SectionHeading as="h1" size="page" title={title} description={description} className="mt-6 sm:mt-10" />
    </Container>
  );
}

export { PageHero };
