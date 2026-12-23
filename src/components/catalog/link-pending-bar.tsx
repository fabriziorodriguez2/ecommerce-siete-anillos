"use client";

import { useLinkStatus } from "next/link";

/** Respuesta inmediata al toque mientras se carga la ficha. Debe estar dentro de un `<Link>`. */
function LinkPendingBar() {
  const { pending } = useLinkStatus();
  return pending ? <span role="status" className="absolute inset-x-0 top-0 z-20 h-0.5 animate-pulse bg-champagne"><span className="sr-only">Cargando</span></span> : null;
}

export { LinkPendingBar };
