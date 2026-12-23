import { Wordmark } from "@/components/brand/wordmark";
import { NotFoundContent } from "@/components/feedback/not-found-content";

// Las URL que no coinciden con ninguna ruta no pasan por el layout de la tienda.
export default function NotFound() {
  return (
    <>
      <header className="flex justify-center border-b border-border py-3"><Wordmark /></header>
      <NotFoundContent />
    </>
  );
}
