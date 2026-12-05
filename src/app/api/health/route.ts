import { NextResponse } from "next/server";

import { getPrisma } from "@/lib/db/prisma";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

async function GET() {
  const startedAt = Date.now();
  try {
    await getPrisma().$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    logger.error("healthcheck_failed", { dependency: "postgresql", durationMs: Date.now() - startedAt });
    return NextResponse.json(
      { status: "unavailable" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}

export { GET };
