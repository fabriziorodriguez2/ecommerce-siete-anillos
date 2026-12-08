"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function ProductSearch() {
  const [query, setQuery] = useState("");
  const router = useRouter();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = query.trim();
    router.push(normalized ? `/catalogo?q=${encodeURIComponent(normalized)}` : "/catalogo");
  }

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className="flex items-center gap-2 rounded-control border border-border bg-surface p-1.5 shadow-card"
    >
      <Search className="ml-3 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
      <Input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        className="h-11 border-0 bg-transparent px-1 shadow-none focus-visible:ring-0"
        placeholder="¿Qué estás buscando?"
        aria-label="Buscar productos"
      />
      <Button size="icon" type="submit" aria-label="Buscar">
        <ArrowRight aria-hidden="true" />
      </Button>
    </form>
  );
}

export { ProductSearch };
