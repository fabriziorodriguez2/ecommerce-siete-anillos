import "server-only";

const SERIALIZABLE_RETRIES = 3;

function isSerializableConflict(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2034";
}

async function withSerializableRetry<T>(operation: () => Promise<T>): Promise<T> {
  for (let attempt = 1; attempt <= SERIALIZABLE_RETRIES; attempt += 1) {
    try {
      return await operation();
    } catch (error: unknown) {
      if (!isSerializableConflict(error) || attempt === SERIALIZABLE_RETRIES) throw error;
    }
  }

  throw new Error("No se pudo completar la transacción serializable");
}

export { withSerializableRetry };
