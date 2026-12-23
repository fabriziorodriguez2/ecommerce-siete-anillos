import type { AdminProductStatus, OrderStatus } from "@/modules/admin";
import { cn } from "@/lib/utils";

type Status = AdminProductStatus | OrderStatus | "OUT_OF_STOCK" | "LOW_STOCK" | "IN_STOCK";

const labels: Record<Status, string> = {
  ACTIVE: "Publicado",
  DRAFT: "Borrador",
  ARCHIVED: "Archivado",
  AWAITING_CONTACT: "Contacto no verificado",
  CONFIRMED: "Confirmada",
  COMPLETED: "Completada",
  CANCELLED: "Cancelada",
  OUT_OF_STOCK: "Agotado",
  LOW_STOCK: "Stock bajo",
  IN_STOCK: "Disponible",
};

const styles: Record<Status, string> = {
  ACTIVE: "bg-success-soft text-success",
  DRAFT: "bg-champagne-soft text-dark",
  ARCHIVED: "bg-muted text-muted-foreground",
  AWAITING_CONTACT: "bg-champagne-soft text-dark",
  CONFIRMED: "bg-success-soft text-success",
  COMPLETED: "bg-dark text-dark-foreground",
  CANCELLED: "bg-destructive/10 text-destructive",
  OUT_OF_STOCK: "bg-destructive/10 text-destructive",
  LOW_STOCK: "bg-champagne-soft text-dark",
  IN_STOCK: "bg-success-soft text-success",
};

function StatusBadge({ status, className }: { status: Status; className?: string }) {
  return (
    <span className={cn("inline-flex rounded-control px-2.5 py-1 text-xs font-bold", styles[status], className)}>
      {labels[status]}
    </span>
  );
}

export { StatusBadge };
