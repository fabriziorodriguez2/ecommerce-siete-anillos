/** Medidas en centésimas de milímetro. */
type RingSizeRow = { sizeLabel: string; diameterHundredths: number; circumferenceHundredths: number };
type SizeRecommendation =
  | { kind: "match"; row: RingSizeRow; alternative?: RingSizeRow }
  | { kind: "out-of-range" };

const MIN_DIAMETER = 1000;
const MAX_DIAMETER = 3000;

function parseMillimeters(value: string) {
  const match = /^(\d{1,3})(?:[.,](\d{1,2}))?$/.exec(value.trim());
  return match ? Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0")) : null;
}

function formatMillimeters(hundredths: number) {
  return new Intl.NumberFormat("es-UY", { minimumFractionDigits: 1, maximumFractionDigits: 2 }).format(hundredths / 100);
}

/**
 * Talle más cercano según la tabla publicada por la joyería. Si la medida cae en medio de dos
 * talles, el mayor es la recomendación y el menor queda como alternativa. Fuera de la tabla no se estima.
 */
function recommendRingSize(rows: RingSizeRow[], measure: "diameter" | "circumference", hundredths: number): SizeRecommendation {
  const circumference = measure === "circumference" ? hundredths : Math.round(hundredths * Math.PI);
  const diameter = circumference / Math.PI;
  const sorted = [...rows].sort((a, b) => a.circumferenceHundredths - b.circumferenceHundredths);
  if (sorted.length < 2 || diameter < MIN_DIAMETER || diameter > MAX_DIAMETER) return { kind: "out-of-range" };

  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const lowerMargin = (sorted[1].circumferenceHundredths - first.circumferenceHundredths) / 2;
  const upperMargin = (last.circumferenceHundredths - sorted[sorted.length - 2].circumferenceHundredths) / 2;
  if (circumference < first.circumferenceHundredths - lowerMargin) return { kind: "out-of-range" };
  if (circumference > last.circumferenceHundredths + upperMargin) return { kind: "out-of-range" };

  const upperIndex = sorted.findIndex((row) => row.circumferenceHundredths >= circumference);
  if (upperIndex === -1) return { kind: "match", row: last };
  const upper = sorted[upperIndex];
  const lower = sorted[upperIndex - 1];
  if (!lower) return { kind: "match", row: upper };
  const position = (circumference - lower.circumferenceHundredths) / (upper.circumferenceHundredths - lower.circumferenceHundredths);
  if (position < 0.35) return { kind: "match", row: lower };
  if (position > 0.65) return { kind: "match", row: upper };
  return { kind: "match", row: upper, alternative: lower };
}

export { formatMillimeters, parseMillimeters, recommendRingSize, type RingSizeRow, type SizeRecommendation };
