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
