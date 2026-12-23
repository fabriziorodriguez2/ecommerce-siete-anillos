type JewelryKind = "ring" | "chain" | "earrings" | "pendant" | "bracelet";

const kindPatterns: [RegExp, JewelryKind][] = [
  [/caravana|aro|arito|pendiente|zarcillo/, "earrings"],
  [/anillo|alianza|sortija|cintillo/, "ring"],
  [/dije|colgante|medalla|cruz/, "pendant"],
  [/pulsera|tobillera|brazalete|esclava/, "bracelet"],
  [/cadena|collar|gargantilla/, "chain"],
];

function jewelryKind(text: string): JewelryKind {
  const normalized = text.toLowerCase();
  return kindPatterns.find(([pattern]) => pattern.test(normalized))?.[1] ?? "ring";
}

const drawings: Record<JewelryKind, React.ReactNode> = {
  ring: (
    <>
      <ellipse cx="60" cy="72" rx="27" ry="28" />
      <ellipse cx="60" cy="72" rx="23" ry="24.4" />
      <path d="M49 38h22l6 7-17 15-17-15zM43 45h34M53 38l-3 7 10 15 10-15-3-7" />
    </>
  ),
  chain: (
    <>
      <path d="M24 18c2 42 14 74 36 74s34-32 36-74" strokeDasharray="5.5 2.6" strokeWidth="3" strokeLinecap="round" />
      <path d="M24 18c2 42 14 74 36 74s34-32 36-74" strokeWidth="0.6" />
    </>
  ),
  earrings: (
    <>
      <path d="M42 26c0-6-8-6-8 0v10M86 26c0-6-8-6-8 0v10" />
      <circle cx="34" cy="38" r="2.4" />
      <circle cx="78" cy="38" r="2.4" />
      <path d="M34 41c-11 15-14 23-14 30a14 14 0 0 0 28 0c0-7-3-15-14-30zM78 41c-11 15-14 23-14 30a14 14 0 0 0 28 0c0-7-3-15-14-30z" />
      <path d="M34 52c-6 9-7 14-7 18a7 7 0 0 0 14 0c0-4-1-9-7-18zM78 52c-6 9-7 14-7 18a7 7 0 0 0 14 0c0-4-1-9-7-18z" />
    </>
  ),
  pendant: (
    <>
      <path d="M26 14c6 26 18 38 34 42 16-4 28-16 34-42" />
      <circle cx="60" cy="59.5" r="3.5" />
      <circle cx="60" cy="81" r="18" />
      <circle cx="60" cy="81" r="14.5" />
      <path d="m60 71 2.6 7.4L70 81l-7.4 2.6L60 91l-2.6-7.4L50 81l7.4-2.6z" />
    </>
  ),
  bracelet: (
    <>
      <ellipse cx="60" cy="60" rx="38" ry="25" strokeDasharray="7 3" strokeWidth="3.4" strokeLinecap="round" />
      <ellipse cx="60" cy="60" rx="38" ry="25" strokeWidth="0.6" />
      <path d="M57 84.6v7M57 92.4a2.8 2.8 0 1 0 .1 0" />
    </>
  ),
};

/** Dibujo de línea para categorías y piezas que todavía no tienen fotografía. */
function JewelryArt({ kind, className }: { kind: JewelryKind; className?: string }) {
  return (
    <svg viewBox="0 0 120 112" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" className={className} aria-hidden="true">
      {drawings[kind]}
    </svg>
  );
}

export { JewelryArt, jewelryKind, type JewelryKind };
