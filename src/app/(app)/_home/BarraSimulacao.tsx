import Link from "next/link";
import { ddmm, diaSemanaCurto, horaCurta, somarDias } from "@/lib/format";
import type { Relogio } from "@/lib/viagem";

// Prévia do admin: a home como ela vai estar num dia e hora da viagem
// (?simular=AAAA-MM-DDTHH:MM). Só aparece durante a simulação.

const HORAS = ["07:30", "10:30", "13:00", "15:10", "18:30", "21:30"];

export default function BarraSimulacao({ relogio }: { relogio: Relogio }) {
  const href = (data: string, hora: string) => `/?simular=${data}T${hora}`;
  const link = "rounded-full border border-stroke bg-white/[0.06] px-2.5 py-[5px] text-[11px] font-extrabold text-ink-soft";
  return (
    <div className="flex flex-col gap-2.5 rounded-card border border-dashed border-lavanda/50 bg-lavanda/[0.07] px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[10px] font-extrabold uppercase tracking-[2.5px] text-lavanda">
          Simulação · {diaSemanaCurto(relogio.data)} {ddmm(relogio.data)} às {horaCurta(relogio.hora)}
        </span>
        <Link href="/" className="text-[11.5px] font-extrabold text-gold-light underline underline-offset-2">
          sair
        </Link>
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Link href={href(somarDias(relogio.data, -1), relogio.hora)} className={link}>
          ‹ dia
        </Link>
        {HORAS.map((h) => (
          <Link
            key={h}
            href={href(relogio.data, h)}
            className={h === relogio.hora ? `${link} border-gold/45 bg-gold/[0.14] text-gold-light` : link}
          >
            {horaCurta(h)}
          </Link>
        ))}
        <Link href={href(somarDias(relogio.data, 1), relogio.hora)} className={link}>
          dia ›
        </Link>
      </div>
      <span className="text-[11.5px] leading-snug text-ink-muted">
        Só você vê isto. A home está como ficaria nesse dia e hora de Orlando.
      </span>
    </div>
  );
}
