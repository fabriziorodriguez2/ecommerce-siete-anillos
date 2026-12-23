export function formatUyu(priceMinor: string) {
  const minor = BigInt(priceMinor);

  if (minor % 100n !== 0n) {
    const whole = minor / 100n;
    const cents = (minor % 100n).toString().padStart(2, "0");
    return `$ ${new Intl.NumberFormat("es-UY").format(whole)},${cents}`;
  }

  return new Intl.NumberFormat("es-UY", {
    style: "currency",
    currency: "UYU",
    maximumFractionDigits: 0,
  }).format(minor / 100n);
}

export function minorToDecimalString(priceMinor: string) {
  const minor = BigInt(priceMinor);
  const whole = minor / 100n;
  const cents = (minor % 100n).toString().padStart(2, "0");
  return `${whole}.${cents}`;
}

export function multiplyMinor(priceMinor: string, quantity: number) {
  return (BigInt(priceMinor) * BigInt(quantity)).toString();
}

export function sumMinor(values: string[]) {
  return values.reduce((total, value) => total + BigInt(value), 0n).toString();
}

/** Convierte lo que escribe una persona ("1350", "1350,50") a unidades menores; `null` si no es válido. */
export function decimalInputToMinor(value: string) {
  const match = /^(\d{1,13})(?:[.,](\d{1,2}))?$/.exec(value.trim());
  if (!match) return null;
  return (BigInt(match[1]) * 100n + BigInt((match[2] ?? "").padEnd(2, "0") || "0")).toString();
}

export function minorToInput(priceMinor: string) {
  const minor = BigInt(priceMinor);
  return minor % 100n ? minorToDecimalString(priceMinor) : (minor / 100n).toString();
}
