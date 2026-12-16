import type { Accommodation } from "@prisma/client";
import { Campo, Campos, Codigo, Texto } from "@/components/Campo";
import CopyButton from "@/components/CopyButton";
import { MapPinIcon } from "@/components/icons";
import { diaMes, diaSemanaCurto, parseISO } from "@/lib/format";

// Folha de detalhe de uma estadia (Hospedagens e home do modo viagem). Server-safe.

type Estadia = Accommodation;

function noites(checkin: string | null, checkout: string | null): number | null {
  if (!checkin || !checkout) return null;
  return Math.round((parseISO(checkout).getTime() - parseISO(checkin).getTime()) / 86_400_000);
}

export function StatusChip({ status }: { status: string | null }) {
  if (!status) return null;
  const confirmada = /confirmad|pago|feito/i.test(status);
  return (
    <span
      className={`shrink-0 rounded-full border px-2.5 py-[5px] text-[10.5px] font-extrabold uppercase ${
        confirmada
          ? "border-gold/45 bg-gold/[0.14] text-gold-light"
          : "border-[rgba(255,255,255,0.15)] bg-white/[0.07] text-[#b7b5d6]"
      }`}
    >
      {status}
    </span>
  );
}

export function DetalheEstadia({ e }: { e: Estadia }) {
  const n = noites(e.checkin, e.checkout);
  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12.5px] font-bold text-ink-muted">
          {[e.tipo, n && `${n} ${n === 1 ? "noite" : "noites"}`].filter(Boolean).join(" · ")}
        </span>
        <StatusChip status={e.status} />
      </div>

      {(e.checkin || e.checkout) && (
        <div className="grid grid-cols-2 gap-3">
          {[
            { label: "Check-in", data: e.checkin },
            { label: "Check-out", data: e.checkout },
          ].map(({ label, data }) => (
            <div
              key={label}
              className="flex flex-col gap-0.5 rounded-[14px] border border-stroke bg-white/[0.04] p-3.5"
            >
              <span className="text-[9.5px] font-extrabold uppercase tracking-[2.5px] text-ink-faint">
                {label}
              </span>
              <span className="font-display text-[18px] font-semibold leading-tight">
                {data ? diaMes(data) : "—"}
              </span>
              {data && (
                <span className="text-[11px] font-bold text-ink-muted">{diaSemanaCurto(data)}</span>
              )}
            </div>
          ))}
        </div>
      )}

      <Campos>{e.quem && <Campo label="Quem fica">{e.quem}</Campo>}</Campos>

      {e.confirmacao && (
        <Codigo
          label="CONFIRMAÇÃO"
          valor={e.confirmacao}
          acao={<CopyButton texto={e.confirmacao} label={`Copiar confirmação ${e.confirmacao}`} />}
        />
      )}

      {e.endereco && (
        <div className="flex items-start gap-3 rounded-[14px] border border-stroke bg-white/[0.04] p-3.5">
          <MapPinIcon width={18} height={18} className="mt-0.5 shrink-0 text-lavanda" />
          <div className="flex min-w-0 grow flex-col gap-1.5">
            <span className="text-[9.5px] font-extrabold uppercase tracking-[2.5px] text-ink-faint">
              Endereço
            </span>
            <span className="text-[13px] leading-relaxed text-ink-soft">{e.endereco}</span>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.endereco)}`}
              target="_blank"
              rel="noreferrer"
              className="text-[11.5px] font-extrabold text-gold-light underline underline-offset-2"
            >
              abrir no mapa
            </a>
          </div>
          <CopyButton texto={e.endereco} label="Copiar endereço" />
        </div>
      )}

      {e.notas && <Texto label="Notas">{e.notas}</Texto>}
      {e.detalhes && <Texto label="Detalhes">{e.detalhes}</Texto>}
    </>
  );
}
