"use client";

import { periodoDaHora } from "@/lib/format";
import type { Relogio } from "@/lib/viagem";
import { useRelogio } from "./useRelogio";

// Marca o período da Agenda (manhã, tarde, noite) que está rolando agora.
export default function SeloPeriodo({ periodo, relogio }: { periodo: string; relogio: Relogio }) {
  const agora = useRelogio(relogio);
  if (agora.data !== relogio.data || periodoDaHora(agora.hora) !== periodo) return null;
  return (
    <span className="flex items-center gap-1 rounded-full bg-gold px-2 py-[3px] text-[9.5px] font-extrabold uppercase tracking-[1.5px] text-night-deep">
      <span className="h-[5px] w-[5px] animate-pulse rounded-full bg-night-deep" />
      agora
    </span>
  );
}
