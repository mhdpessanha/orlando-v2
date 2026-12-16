"use client";

import Link from "next/link";
import Avatar from "@/components/Avatar";
import { ChevronRightIcon, MapPinIcon } from "@/components/icons";
import type { AvatarInfo } from "@/lib/caricaturas";
import { horaCurta } from "@/lib/format";
import { hexRgba } from "@/lib/parques";
import { minutos, momentoDoPlano } from "@/lib/planoCriancas";
import type { Relogio } from "@/lib/viagem";
import { useRelogio } from "./useRelogio";

// "Agora" da home no modo viagem: o que o plano hora a hora diz pra este horário
// (onde estão as crianças e com quem) e o que vem logo depois. Roda no navegador
// pra acompanhar o relógio de Orlando sem recarregar a página.

export type EntradaAgora = {
  id: string;
  inicio: number | null; // minutos do dia
  fim: number;
  horaInicio: string | null;
  horaFim: string | null;
  cor: string;
  tipoLabel: string;
  titulo: string;
  selo: string | null; // "Plano A", "3 opções"
  outras: string[]; // alternativas: "B: Maharajah Jungle Trek"
  quem: string | null;
  local: string | null;
  rostos: AvatarInfo[];
};

const hm = (minuto: number) =>
  horaCurta(`${Math.floor(minuto / 60)}:${String(minuto % 60).padStart(2, "0")}`);

export default function AgoraPlano({
  entradas,
  relogio,
  href,
}: {
  entradas: EntradaAgora[];
  relogio: Relogio;
  href: string;
}) {
  const agora = useRelogio(relogio);
  // dia virou com a página aberta: quem cuida é o ViraODia (recarrega a home)
  if (agora.data !== relogio.data) return null;

  const momento = momentoDoPlano(entradas, minutos(agora.hora) ?? 0);
  if (momento.fase === "sem-hora") return null;
  const proximo = momento.depois[0]?.inicio ?? null;

  const titulo =
    momento.fase === "agora"
      ? `Agora · ${horaCurta(agora.hora)}`
      : momento.fase === "antes"
        ? `O dia começa às ${hm(proximo!)}`
        : momento.fase === "intervalo"
          ? `A seguir · ${hm(proximo!)}`
          : "Plano de hoje";

  return (
    <section className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[2.5px] text-gold-light">
          {momento.fase === "agora" && (
            <span className="h-[7px] w-[7px] animate-pulse rounded-full bg-gold shadow-[0_0_10px_rgba(246,196,83,0.8)]" />
          )}
          {titulo}
        </span>
        <Link href={href} className="flex shrink-0 items-center gap-1 text-[11.5px] font-extrabold text-gold-light">
          plano do dia
          <ChevronRightIcon width={13} height={13} strokeWidth={2.2} />
        </Link>
      </div>

      {momento.fase === "fim" && (
        <Link
          href={href}
          className="rounded-card border border-stroke bg-surface px-4 py-[15px] text-[13px] text-ink-muted"
        >
          O que tinha hora marcada hoje já passou. Bom descanso.
        </Link>
      )}

      {(momento.fase === "agora" ? momento.agora : momento.depois).map((e) => (
        <CardEntrada key={e.id} e={e} href={href} />
      ))}

      {momento.fase === "agora" && momento.depois.length > 0 && (
        <div className="flex flex-col gap-1.5 pt-1">
          <span className="text-[10px] font-extrabold uppercase tracking-[2.5px] text-ink-faint">
            Depois · {hm(proximo!)}
          </span>
          {momento.depois.map((e) => (
            <Link key={e.id} href={href} className="flex items-start gap-2.5">
              <span className="mt-[6px] h-[7px] w-[7px] shrink-0 rounded-full" style={{ background: e.cor }} />
              <span className="flex min-w-0 flex-col">
                <span className="text-[13.5px] font-extrabold leading-snug">{e.titulo}</span>
                {e.quem && <span className="text-[12px] text-ink-muted">{e.quem}</span>}
              </span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

function CardEntrada({ e, href }: { e: EntradaAgora; href: string }) {
  return (
    <Link
      href={href}
      className="flex flex-col gap-2 rounded-card border border-stroke bg-surface py-3 pl-3.5 pr-3.5 active:bg-white/[0.09]"
      style={{ borderLeftWidth: 3, borderLeftColor: e.cor }}
    >
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {e.horaInicio && (
            <span className="font-display text-[15px] font-semibold leading-none" style={{ color: e.cor }}>
              {horaCurta(e.horaInicio)}
              {e.horaFim && (
                <span className="text-[12px] font-medium text-ink-faint"> até {horaCurta(e.horaFim)}</span>
              )}
            </span>
          )}
          <span
            className="rounded-full border px-2 py-[2px] text-[9.5px] font-extrabold uppercase tracking-[1.5px]"
            style={{ color: e.cor, borderColor: hexRgba(e.cor, 0.45) }}
          >
            {e.tipoLabel}
          </span>
          {e.selo && (
            <span className="rounded-full border border-stroke px-2 py-[2px] text-[9.5px] font-extrabold uppercase tracking-[1.5px] text-ink-faint">
              {e.selo}
            </span>
          )}
        </div>
        <span className="text-[14.5px] font-extrabold leading-snug">{e.titulo}</span>
        {e.outras.length > 0 && (
          <span className="text-[12px] leading-snug text-ink-muted">ou {e.outras.join(" · ")}</span>
        )}
      </div>

      {e.quem && (
        <div className="flex items-center gap-2.5">
          {e.rostos.length > 0 && e.rostos.length <= 6 && (
            <span className="flex shrink-0">
              {e.rostos.map((a, n) => (
                <Avatar
                  key={a.nome}
                  a={a}
                  size={24}
                  className={`border-[1.5px] border-night-mid ${n > 0 ? "-ml-[7px]" : ""}`}
                />
              ))}
            </span>
          )}
          <span className="text-[12.5px] font-bold leading-snug text-ink-soft">{e.quem}</span>
        </div>
      )}

      {e.local && (
        <span className="flex items-start gap-1.5 text-[12px] font-bold text-ink-muted">
          <MapPinIcon width={13} height={13} className="mt-[2px] shrink-0 text-ink-faint" />
          {e.local}
        </span>
      )}
    </Link>
  );
}
