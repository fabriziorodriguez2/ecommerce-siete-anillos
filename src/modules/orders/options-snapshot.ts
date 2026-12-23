import { z } from "zod";

import type { SelectedOption } from "@/modules/catalog";

const optionsSnapshotSchema = z.array(z.object({ name: z.string(), value: z.string() }));

/** Los pedidos anteriores a las variantes no tienen copia de características. */
function parseOptionsSnapshot(value: unknown): SelectedOption[] {
  const parsed = optionsSnapshotSchema.safeParse(value ?? []);
  return parsed.success ? parsed.data : [];
}

export { parseOptionsSnapshot };
