import { MessageCircle } from "lucide-react";

import { SizeCalculator } from "@/components/guides/size-calculator";
import { Button } from "@/components/ui/button";
import { formatMillimeters, type RingSizeRow } from "@/modules/catalog";

type SizeGuideProps = {
  /** `null` hasta que la joyería confirme su sistema y publique la tabla. */
  guide: { systemName: string; notes?: string; rows: RingSizeRow[] } | null;
  whatsappUrl: string | null;
};

const line = { fill: "none", stroke: "var(--foreground)", strokeOpacity: 0.6, strokeWidth: 1.2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const mark = { ...line, stroke: "var(--ring)", strokeOpacity: 1 } as const;

function RingIllustration() {
  return (
    <svg viewBox="0 0 280 190" className="w-full bg-muted" role="img" aria-label="Anillo visto de frente con el diámetro interior marcado de borde a borde por dentro">
      <g {...line}>
        <circle cx="140" cy="88" r="58" />
        <circle cx="140" cy="88" r="49" />
        <path d="M98 47a59 59 0 0 1 24-14M103 53a50 50 0 0 1 20-11" strokeOpacity="0.25" />
      </g>
      <g {...mark}>
        <path d="M91 88h98M97 84l-6 4 6 4M183 84l6 4-6 4" />
      </g>
      <text x="140" y="80" textAnchor="middle" fontSize="11" fill="var(--foreground)">diámetro interior</text>
      <text x="140" y="172" textAnchor="middle" fontSize="11" fill="var(--muted-foreground)">Medí por dentro, sin contar el metal</text>
    </svg>
  );
}

function FingerIllustration() {
  return (
    <svg viewBox="0 0 280 190" className="w-full bg-muted" role="img" aria-label="Tira de papel alrededor de la base del dedo y, al costado, la misma tira estirada con el largo marcado">
      <g {...line}>
        <path d="M54 190v-70c0-6 1-12 2-20l2-54c1-22 42-22 43 0l2 54c1 8 2 14 2 20v70" />
        <path d="M68 40c2-9 21-9 23 0v11c-2 5-21 5-23 0z" strokeOpacity="0.4" />
        <path d="M64 88c8 3 23 3 31 0M65 93c8 3 21 3 29 0" strokeOpacity="0.35" />
      </g>
      <g {...mark}>
        <path d="M53 124c14 8 39 8 53 0v14c-14 8-39 8-53 0z" fill="var(--champagne-soft)" />
        <path d="M92 128.500v14" strokeWidth="1.8" />
      </g>
      <g {...line}>
        <rect x="140" y="84" width="116" height="14" fill="var(--champagne-soft)" />
      </g>
      <g {...mark}>
        <path d="M234 79v24" strokeWidth="1.8" />
        <path d="M140 116h94M146 112l-6 4 6 4M228 112l6 4-6 4" />
      </g>
      <text x="187" y="136" textAnchor="middle" fontSize="11" fill="var(--foreground)">circunferencia</text>
    </svg>
  );
}

function SizeGuide({ guide, whatsappUrl }: SizeGuideProps) {
  return (
    <div className="grid gap-12">
      <p className="max-w-2xl leading-7 text-muted-foreground">
        Hay dos formas de conocer tu talle en casa. Usá un calibre o una regla en milímetros y repetí la medida al menos dos veces.
      </p>
      <div className="grid gap-10 md:grid-cols-2 md:gap-8">
        <section>
          <RingIllustration />
          <h3 className="text-title mt-5 text-2xl">Con un anillo que ya uses</h3>
          <ol className="mt-3 grid list-decimal gap-2 pl-5 text-sm leading-6 text-muted-foreground marker:text-foreground">
            <li>Elegí un anillo que te quede bien en el mismo dedo.</li>
            <li>Apoyalo sobre una superficie plana.</li>
            <li>Medí el diámetro interior en el punto más ancho, de borde a borde por dentro.</li>
          </ol>
        </section>
        <section>
          <FingerIllustration />
          <h3 className="text-title mt-5 text-2xl">Midiendo tu dedo</h3>
          <ol className="mt-3 grid list-decimal gap-2 pl-5 text-sm leading-6 text-muted-foreground marker:text-foreground">
            <li>Rodeá la base del dedo con una tira fina de papel, sin apretar.</li>
            <li>Marcá el punto donde la tira se encuentra.</li>
            <li>Estirala y medí hasta la marca: esa es la circunferencia.</li>
            <li>Comprobá que la medida también pase por el nudillo.</li>
          </ol>
        </section>
      </div>

      <section className="border-y border-border py-7">
        <h3 className="text-title text-2xl">Antes de medir</h3>
        <ul className="mt-3 grid gap-2 text-sm leading-6 text-muted-foreground md:grid-cols-3 md:gap-8">
          <li>Medite con las manos a temperatura normal: el frío achica los dedos y el calor los hincha.</li>
          <li>Cada dedo es distinto, incluso el mismo en la otra mano.</li>
          <li>Los anillos anchos suelen sentirse más ajustados que los finos.</li>
        </ul>
      </section>

      {guide ? (
        <div className="grid items-start gap-10 md:grid-cols-[1fr_1.1fr] md:gap-12">
          <SizeCalculator rows={guide.rows} systemName={guide.systemName} />
          <section>
            <h3 className="text-title text-2xl">Tabla de equivalencias</h3>
            <p className="mt-2 text-sm text-muted-foreground">{guide.systemName}</p>
            <table className="mt-4 w-full text-left text-sm tabular-nums">
              <thead>
                <tr className="border-b border-foreground/40 text-xs text-muted-foreground">
                  <th scope="col" className="py-2 pr-3 font-medium">Talle</th>
                  <th scope="col" className="py-2 pr-3 font-medium">Diámetro interior</th>
                  <th scope="col" className="py-2 font-medium">Circunferencia</th>
                </tr>
              </thead>
              <tbody>
                {guide.rows.map((row) => (
                  <tr key={row.sizeLabel} className="border-b border-border">
                    <th scope="row" className="py-2.5 pr-3 font-semibold">{row.sizeLabel}</th>
                    <td className="py-2.5 pr-3">{formatMillimeters(row.diameterHundredths)} mm</td>
                    <td className="py-2.5">{formatMillimeters(row.circumferenceHundredths)} mm</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {guide.notes ? <p className="mt-4 whitespace-pre-line text-sm leading-6 text-muted-foreground">{guide.notes}</p> : null}
          </section>
        </div>
      ) : (
        <section>
          <h3 className="text-title text-2xl">Con tu medida, te confirmamos el talle</h3>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
            La numeración de los anillos cambia entre países y fabricantes. Envianos el diámetro o la circunferencia en milímetros y te decimos qué talle te corresponde.
          </p>
        </section>
      )}

      {whatsappUrl ? (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Button size="lg" asChild><a href={whatsappUrl} target="_blank" rel="noreferrer"><MessageCircle aria-hidden="true" /> Consultar mi talle por WhatsApp</a></Button>
        </div>
      ) : null}
    </div>
  );
}

export { SizeGuide };
