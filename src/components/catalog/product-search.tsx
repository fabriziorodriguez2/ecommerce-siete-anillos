"use client";

import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";

function ProductSearch({ onSearch }: { onSearch?: () => void }) {
  const router = useRouter();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = String(new FormData(event.currentTarget).get("q") ?? "").trim();
    onSearch?.();
    router.push(query ? `/catalogo?q=${encodeURIComponent(query)}` : "/catalogo");
  }

  return (
    <form role="search" action="/catalogo" onSubmit={handleSubmit} className="relative">
      <Input name="q" type="search" enterKeyHint="search" autoComplete="off" className="pr-14" placeholder="Anillo, cadena, dije…" aria-label="Buscar productos" />
      <button className="absolute right-0 top-0 grid size-12 place-items-center" aria-label="Buscar">
        <Search className="size-5 stroke-[1.4]" aria-hidden="true" />
      </button>
    </form>
  );
}

export { ProductSearch };
