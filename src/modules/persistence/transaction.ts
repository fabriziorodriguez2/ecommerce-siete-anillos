import "server-only";

const SERIALIZABLE_ATTEMPTS = 10;

function isSerializableConflict(error: unknown) {
  if (!(error instanceof Error)) return false;
  // Durante una consulta el conflicto llega como P2034; al cerrar la transacción, como error del adaptador.
  if ("code" in error && error.code === "P2034") return true;
  const cause = error.cause;
  return error.name === "DriverAdapterError" && typeof cause === "object" && cause !== null && "kind" in cause && cause.kind === "TransactionWriteConflict";
}

/** Reintenta conflictos de concurrencia. La espera aleatoria evita que los mismos pedidos vuelvan a chocar. */
async function withSerializableRetry<T>(operation: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await operation();
    } catch (error: unknown) {
      if (!isSerializableConflict(error) || attempt === SERIALIZABLE_ATTEMPTS) throw error;
      const ceiling = Math.min(500, 20 * 2 ** attempt);
      await new Promise((resolve) => setTimeout(resolve, Math.random() * ceiling));
    }
  }
}

export { withSerializableRetry };
