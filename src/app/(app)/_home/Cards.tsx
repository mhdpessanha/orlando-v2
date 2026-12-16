import Link from "next/link";
import {
  BagIcon,
  BallotIcon,
  CalendarIcon,
  CameraIcon,
  ChevronRightIcon,
  ExternalIcon,
  SparkleIcon,
} from "@/components/icons";
import { chipPrazo, diaMes } from "@/lib/format";
import type { AlbumFotos, getComprasResumo, getDecisoesResumo, getHomeData } from "@/lib/queries";

// Peças da home que aparecem antes e durante a viagem. Server-safe.

type HomeData = Awaited<ReturnType<typeof getHomeData>>;

export function StarField() {
  return (
    <svg
      className="absolute left-0 top-0 h-[260px] w-full"
      viewBox="0 0 390 260"
      fill="none"
      aria-hidden
    >
      <g fill="#ffffff" className="animate-twinkle">
        <circle cx="28" cy="34" r="1.4" />
        <circle cx="352" cy="52" r="1.2" />
        <circle cx="70" cy="120" r="1" />
        <circle cx="330" cy="150" r="1.3" />
        <circle cx="45" cy="210" r="1.1" />
        <circle cx="300" cy="228" r="1" />
        <circle cx="196" cy="16" r="1.2" />
      </g>
      <g fill="#ffffff" opacity="0.55" className="animate-twinkle-slow">
        <circle cx="110" cy="48" r="0.9" />
        <circle cx="260" cy="30" r="1" />
        <circle cx="20" cy="150" r="0.8" />
        <circle cx="372" cy="110" r="0.9" />
        <circle cx="150" cy="236" r="0.8" />
        <circle cx="245" cy="205" r="0.9" />
        <circle cx="90" cy="176" r="0.7" />
        <circle cx="310" cy="90" r="0.8" />
      </g>
      <path d="M60 70l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4-1.6-4.4-4.4-1.6 4.4-1.6z" fill="#f6c453" opacity="0.8" />
      <path d="M328 190l1.3 3.6 3.6 1.3-3.6 1.3-1.3 3.6-1.3-3.6-3.6-1.3 3.6-1.3z" fill="#f6c453" opacity="0.6" />
    </svg>
  );
}


function marcoEstilo(categoria: string | null) {
  if (categoria && /adr|reserva|restaurante/i.test(categoria)) {
    return { Icon: CalendarIcon, cor: "#57c7d8", bg: "rgba(87,199,216,0.14)" };
  }
  return { Icon: SparkleIcon, cor: "#8f7bff", bg: "rgba(143,123,255,0.14)" };
}

export function CardDecisoes({ decisoes }: { decisoes: NonNullable<Awaited<ReturnType<typeof getDecisoesResumo>>> }) {
  return (
    <Link
      href="/decisoes"
      className="flex items-center gap-3.5 rounded-card border border-gold/40 bg-[linear-gradient(135deg,rgba(246,196,83,0.16),rgba(246,196,83,0.04))] px-4 py-[15px]"
    >
      <div className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[13px] bg-gold/[0.14]">
        <BallotIcon width={20} height={20} className="text-gold-light" />
      </div>
      <div className="flex grow flex-col gap-0.5">
        <span className="text-[14px] font-extrabold">
          {decisoes.pendentes > 0
            ? `${decisoes.pendentes} ${decisoes.pendentes === 1 ? "decisão esperando" : "decisões esperando"} seu voto`
            : "Decisões da viagem"}
        </span>
        <span className="text-[12px] text-ink-muted">
          {decisoes.pendentes > 0
            ? "vota aí que o plano anda"
            : decisoes.abertas > 0
              ? "você já votou em tudo — ver o parcial"
              : "ver como ficou cada escolha"}
        </span>
      </div>
      <ChevronRightIcon width={15} height={15} className="shrink-0 text-gold-light" />
    </Link>
  );
}

export function CardCompras({ compras }: { compras: NonNullable<Awaited<ReturnType<typeof getComprasResumo>>> }) {
  return (
    <Link
      href="/compras"
      className="flex items-center gap-3.5 rounded-card border border-stroke bg-surface px-4 py-[15px]"
    >
      <div className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[13px] bg-[rgba(95,208,197,0.14)]">
        <BagIcon width={20} height={20} className="text-nucleo-vm" />
      </div>
      <div className="flex min-w-0 grow flex-col gap-0.5">
        <span className="text-[14px] font-extrabold">
          {compras.meus + compras.deOutros === 0
            ? "Lista de compras"
            : `${compras.meus} na sua lista · ${compras.deOutros} na da família`}
        </span>
        <span className="truncate text-[12px] text-ink-muted">
          {compras.ultimo
            ? `último da família: ${compras.ultimo.nome}, por ${compras.ultimo.por}`
            : compras.meus > 0
              ? "ninguém mais publicou ainda — mostra a sua"
              : "o que você quer trazer de Orlando?"}
        </span>
      </div>
      <ChevronRightIcon width={15} height={15} className="shrink-0 text-ink-faint" />
    </Link>
  );
}

// Álbum compartilhado das fotos: abre fora do site (app do Google Fotos, se instalado)
export function CardFotos({ album }: { album: AlbumFotos }) {
  return (
    <a
      href={album.url}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-3.5 rounded-card border border-[rgba(255,143,102,0.4)] bg-[linear-gradient(135deg,rgba(255,143,102,0.14),rgba(246,196,83,0.05))] px-4 py-[15px]"
    >
      <div className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[13px] bg-[rgba(255,143,102,0.16)]">
        <CameraIcon width={20} height={20} className="text-[#ff8f66]" />
      </div>
      <div className="flex min-w-0 grow flex-col gap-0.5">
        <span className="text-[14px] font-extrabold">{album.titulo}</span>
        <span className="text-[12px] leading-snug text-ink-muted">
          o álbum de todo mundo{album.onde ? ` no ${album.onde}` : ""} · envie as suas em qualidade original
        </span>
      </div>
      <ExternalIcon width={15} height={15} className="shrink-0 text-ink-faint" />
    </a>
  );
}

export function CardMagia({ magia, legenda }: { magia: NonNullable<HomeData["magia"]>; legenda: string }) {
  return (
    <section className="flex flex-col gap-2 rounded-card border border-[rgba(143,123,255,0.45)] bg-[linear-gradient(135deg,rgba(143,123,255,0.18),rgba(87,199,216,0.1))] p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-[7px]">
          <SparkleIcon width={15} height={15} className="text-lavanda" />
          <span className="text-[10px] font-extrabold tracking-[3px] text-lavanda">
            MAGIA DO DIA
          </span>
        </div>
        <span className="text-[10px] font-extrabold text-ink-faint">
          #{magia.ordem} de {magia.total}
        </span>
      </div>
      <span className="text-[14px] font-bold leading-[1.45]">{magia.texto}</span>
      <span className="text-[11.5px] text-ink-muted">
        {legenda}
      </span>
    </section>
  );
}

// `hoje` = data-base do chip de prazo (na viagem, a data de Orlando)
export function ListaMarcos({ marcos, hoje }: { marcos: HomeData["marcos"]; hoje?: string }) {
  return (
    <section className="flex flex-col gap-3">
      <span className="text-[11px] font-extrabold uppercase tracking-[2.5px] text-ink-faint">
        Próximos marcos
      </span>
      {marcos.map((m, i) => {
        const { Icon, cor, bg } = marcoEstilo(m.categoria);
        const destaque = i === 0 && m.data;
        return (
          <div
            key={m.id}
            className="flex items-center gap-3.5 rounded-card border border-stroke bg-surface px-4 py-[15px]"
          >
            <div
              className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[13px]"
              style={{ background: bg }}
            >
              <Icon width={20} height={20} style={{ color: cor }} />
            </div>
            <div className="flex grow flex-col gap-0.5">
              <span className="text-[14px] font-extrabold">{m.titulo}</span>
              <span className="text-[12px] text-ink-muted">
                {m.data ? diaMes(m.data) : "data a definir"}
                {m.hora ? ` · ${m.hora.replace(":", "h")}` : ""}
                {m.descricao ? ` · ${m.descricao}` : ""}
              </span>
            </div>
            <span
              className={`shrink-0 rounded-full border px-2.5 py-[5px] text-[11px] font-extrabold ${
                destaque
                  ? "border-gold/40 bg-gold/[0.14] text-gold-light"
                  : "border-[rgba(255,255,255,0.15)] bg-white/[0.07] text-[#b7b5d6]"
              }`}
            >
              {m.data ? chipPrazo(m.data, hoje) : "sem data"}
            </span>
          </div>
        );
      })}
    </section>
  );
}
