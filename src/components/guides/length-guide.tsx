type LengthGuideProps = { lengths: string[]; selected?: string };

/** Escala del dibujo: 6 unidades por centímetro. Cada centímetro extra de cadena baja medio centímetro. */
const UNITS_PER_EXTRA_CM = 3;
const NECK_BASE = 40;

function centimeters(label: string) {
  const match = /(\d{2,3})(?:[.,]\d+)?/.exec(label);
  return match ? Number(match[1]) : null;
}

/** Por debajo de 35 cm son pulseras o tobilleras: el dibujo del cuello no corresponde. */
function isNecklaceLength(label: string) {
  const value = centimeters(label);
  return value !== null && value >= 35 && value <= 90;
}

function necklacePath(length: number) {
  const bottom = 103 + (length - NECK_BASE) * UNITS_PER_EXTRA_CM;
  const shoulder = 66 + (bottom - 66) * 0.55;
  return { bottom, d: `M127 66C122 ${shoulder} 142 ${bottom} 160 ${bottom}S198 ${shoulder} 193 66` };
}

function LengthGuide({ lengths, selected }: LengthGuideProps) {
  const drawn = lengths
    .filter(isNecklaceLength)
    .map((label) => ({ label, active: label === selected, ...necklacePath(centimeters(label) ?? NECK_BASE) }))
    .sort((a, b) => a.bottom - b.bottom);

  return (
    <div className="grid items-center gap-8 md:grid-cols-[1.25fr_1fr] md:gap-12">
      <svg viewBox="0 0 320 262" className="w-full bg-muted" role="img" aria-label={`Largos sobre el cuello y el torso, de más corto a más largo: ${drawn.map((item) => item.label).join(", ")}`}>
        <g fill="none" stroke="var(--foreground)" strokeOpacity="0.45" strokeWidth="1.1" strokeLinecap="round">
          <path d="M116 0c2 14 8 24 16 30M204 0c-2 14-8 24-16 30" />
          <path d="M132 22c0 22 0 34-4 44-6 14-40 19-68 31-22 10-34 34-38 72-3 28-5 60-6 93M188 22c0 22 0 34 4 44 6 14 40 19 68 31 22 10 34 34 38 72 3 28 5 60 6 93" />
          <path d="M152 101c-20-6-46-7-74 1M168 101c20-6 46-7 74 1" />
          <path d="M140 40c4 26 10 48 16 60M180 40c-4 26-10 48-16 60" strokeOpacity="0.2" />
          <path d="M70 262c4-34 4-60-2-86M250 262c-4-34-4-60 2-86" strokeOpacity="0.3" />
        </g>
        {drawn.map((item) => (
          <g key={item.label}>
            <path d={item.d} fill="none" stroke={item.active ? "var(--foreground)" : "var(--champagne)"} strokeWidth={item.active ? 2 : 1.1} />
            <circle cx="160" cy={item.bottom} r={item.active ? 2.8 : 1.8} fill={item.active ? "var(--foreground)" : "var(--champagne)"} />
            <path d={`M165 ${item.bottom}H262`} stroke="var(--foreground)" strokeOpacity="0.25" strokeWidth="0.6" strokeDasharray="1.5 2.5" />
            <text x="266" y={item.bottom + 3.4} fontSize="9.5" fontWeight={item.active ? 700 : 500} fill="var(--foreground)">{item.label}</text>
          </g>
        ))}
      </svg>
      <div className="text-sm leading-6 text-muted-foreground">
        <p className="text-title text-2xl text-foreground">La misma cadena cae distinto en cada persona</p>
        <p className="mt-4">La ilustración es orientativa: la altura y el contorno del cuello, el grosor de la cadena y el dije cambian la caída.</p>
        <p className="mt-4">Para comparar, medí una cadena que ya uses: abrila, estirala sobre una mesa y tomá el largo de punta a punta, incluyendo el cierre.</p>
      </div>
    </div>
  );
}

export { isNecklaceLength, LengthGuide };
