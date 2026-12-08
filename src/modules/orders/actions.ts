"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";

import type { OrderRequestActionState } from "@/modules/orders/types";
import { getServerEnv } from "@/lib/env/server";
import { logger } from "@/lib/logger";
import { createOrderRequest, OrderRequestError } from "@/modules/persistence/order-request-service";
import { consumePublicOrderRateLimit, PublicRateLimitError } from "@/modules/security/public-rate-limit";
import { clientIpFromHeaders, securityKey } from "@/modules/security/request-security";

async function createOrderRequestAction(
  _state: OrderRequestActionState,
  formData: FormData,
): Promise<OrderRequestActionState> {
  try {
    const requestHeaders = await headers();
    const ip = clientIpFromHeaders(requestHeaders);
    await consumePublicOrderRateLimit(securityKey("public-order", ip, getServerEnv().AUTH_SECRET));
  } catch (error: unknown) {
    if (error instanceof PublicRateLimitError) return { error: error.message };
    logger.error("public_order_rate_limit_failed", { outcome: "unexpected_error" });
    return { error: "No pudimos validar la solicitud. Intentá nuevamente." };
  }

  let items: unknown;
  try {
    const rawItems = formData.get("items");
    items = JSON.parse(typeof rawItems === "string" ? rawItems : "null") as unknown;
  } catch {
    return { error: "El carrito no tiene un formato válido." };
  }

  try {
    const result = await createOrderRequest({
      customerName: formData.get("customerName"),
      customerPhone: formData.get("customerPhone"),
      customerAddress: formData.get("customerAddress"),
      idempotencyKey: formData.get("idempotencyKey"),
      items,
    });
    revalidatePath("/admin");
    revalidatePath("/admin/pedidos");
    return { result };
  } catch (error: unknown) {
    if (error instanceof z.ZodError) {
      const fieldErrors: NonNullable<OrderRequestActionState["fieldErrors"]> = {};
      for (const issue of error.issues) {
        const field = issue.path[0];
        if (field === "customerName" || field === "customerPhone" || field === "customerAddress" || field === "items") {
          fieldErrors[field] = [...(fieldErrors[field] ?? []), issue.message];
        }
      }
      return {
        error: "Revisá los datos y el contenido del carrito.",
        fieldErrors,
      };
    }
    if (error instanceof OrderRequestError) return { error: error.message };
    logger.error("public_order_request_failed", { outcome: "unexpected_error" });
    return { error: "No pudimos registrar la solicitud. Intentá nuevamente." };
  }
}

export { createOrderRequestAction };
