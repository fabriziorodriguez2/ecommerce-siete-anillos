import { Skeleton } from "@/components/ui/skeleton";

export default function AdminLoading() {
  return (
    <div className="grid gap-6" aria-busy="true" aria-label="Cargando panel administrativo">
      <div><Skeleton className="h-4 w-28" /><Skeleton className="mt-3 h-9 w-72 max-w-full" /><Skeleton className="mt-3 h-4 w-[32rem] max-w-full" /></div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="h-36 rounded-panel" />)}</div>
      <Skeleton className="h-80 rounded-panel" />
    </div>
  );
}
