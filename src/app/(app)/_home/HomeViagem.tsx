import Link from "next/link";
import type { AgendaItem } from "@prisma/client";
import BannerAniversario from "@/components/BannerAniversario";
import { Campo, Codigo, Texto } from "@/components/Campo";
import CopyButton from "@/components/CopyButton";
import { CardExpansivel, ItemExpansivel } from "@/components/Detalhe";
import { BedIcon, ChevronRightIcon, StarIcon, UsersIcon } from "@/components/icons";
import { avatarDaPessoa } from "@/lib/caricaturas";
import { diaNumero, diaSemanaCurto, tituloDia } from "@/lib/format";
import { earlyEntryLabel, hexRgba, PARQUE_INFO, PERIODO_INFO } from "@/lib/parques";
import { janelaDaEntrada, montarPlano, pessoasCitadas, tipoInfo, type Entrada } from "@/lib/planoCriancas";
import { indicePorNucleo, type Hoje } from "@/lib/queries";
import { instanteOrlando, type QuandoVoo, type Relogio } from "@/lib/viagem";
import { DetalheEstadia } from "../hospedagens/CardEstadia";
import { DetalheVoo, ResumoVoo, tituloVoo } from "../voos/CardVoo";
import AgoraPlano, { type EntradaAgora } from "./AgoraPlano";
import { StarField } from "./Cards";
import ContagemEmbarque from "./ContagemEmbarque";
import SeloPeriodo from "./SeloPeriodo";

// Home do modo viagem: o dia de hoje em Orlando. Parque e destaques no topo, o que
// está rolando agora (plano hora a hora), a agenda com as reservas, a casa da noite
// e uma olhada em amanhã.

const COR_PADRAO = "#8f7bff";

const QUANDO_VOO: Record<QuandoVoo, string> = {
  hoje: "hoje",
  chegando: "chegando hoje",
  madrugada: "nesta madrugada",
};

const Rotulo = ({ children }: { children: React.ReactNode }) => (
  <span className="text-[11px] font-extrabold uppercase tracking-[2.5px] text-ink-faint">{children}</span>
);

const ChipDourado = ({ children }: { children: React.ReactNode }) => (
  <span className="rounded-full border border-gold/45 bg-gold/[0.14] px-3 py-[7px] text-[12px] font-extrabold text-gold-light">
    {children}
  </span>
);

const ChipNeutro = ({ children }: { children: React.ReactNode }) => (
  <span className="rounded-full border border-[rgba(255,255,255,0.15)] bg-white/[0.07] px-3 py-[7px] text-[12px] font-bold text-ink-soft">
    {children}
  </span>
);

// destaque da planilha pode trazer mais de uma linha ("DL60 às 21h05\nCM872 às 01h35")
const linhas = (texto: string | null) =>
  (texto ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

export default function HomeViagem({ hoje, relogio }: { hoje: Hoje; relogio: Relogio }) {
  const { dia, agenda, plano, pessoas, amanha } = hoje;
  const parque = dia.parqueCode ? PARQUE_INFO[dia.parqueCode] : null;
  const cor = parque?.cor ?? COR_PADRAO;
  const earlyEntry = earlyEntryLabel(dia.earlyEntry);
  const indices = indicePorNucleo(pessoas);
  const dividido = dia.quem && !/todo/i.test(dia.quem) ? dia.quem : null;

  const entradas = montarPlano(plano).blocos.flatMap((b) => b.entradas.map((e) => entradaAgora(e, hoje)));
  const hrefPlano = `/roteiro/${dia.id}/criancas`;

  const periodos = Object.keys(PERIODO_INFO)
    .map((p) => ({ periodo: p, itens: agenda.filter((a) => a.periodo === p) }))
    .filter((p) => p.itens.length > 0);

  return (
    <>
      <section className="relative pb-1 pt-[14px] text-center">
        <div
          className="absolute -top-1.5 left-1/2 h-[280px] w-[280px] -translate-x-1/2 rounded-full"
          style={{ background: `radial-gradient(circle, ${hexRgba(cor, 0.34)} 0%, ${hexRgba(cor, 0)} 68%)` }}
        />
        <StarField />
        <div className="relative flex flex-col items-center gap-2">
          <span className="text-[11px] font-extrabold tracking-[4px] text-lavanda">
            HOJE · DIA {hoje.numeroDoDia} DE {hoje.totalDias}
          </span>
          <h1 className="text-balance font-display text-[36px] font-bold leading-[1.06] text-gold-light [text-shadow:0_0_38px_rgba(246,196,83,0.45)]">
            {dia.titulo}
          </h1>
          <span className="text-[15px] font-semibold text-ink-soft">{tituloDia(dia.data)}</span>

          {(parque || earlyEntry || dia.destaque || dividido) && (
            <div className="mt-1.5 flex flex-wrap justify-center gap-2">
              {parque && !dia.titulo.toLowerCase().startsWith(parque.nome.toLowerCase()) && (
                <span
                  className="flex items-center gap-1.5 rounded-full border px-3 py-[7px] text-[12px] font-extrabold"
                  style={{ color: cor, borderColor: hexRgba(cor, 0.45), background: hexRgba(cor, 0.13) }}
                >
                  {parque.nome}
                </span>
              )}
              {earlyEntry && <ChipNeutro>{earlyEntry}</ChipNeutro>}
              {linhas(dia.destaque).map((l) => (
                <ChipDourado key={l}>{l}</ChipDourado>
              ))}
              {dividido && <ChipNeutro>{/^dividido$/i.test(dividido) ? "grupo dividido hoje" : dividido}</ChipNeutro>}
            </div>
          )}

          {/* a contagem é a do voo da família (GIG, 21h05); os outros grupos embarcam em outro horário */}
          {hoje.numeroDoDia === 1 && hoje.grupo === "familia" && (
            <div className="mt-1.5">
              <ContagemEmbarque fixoMs={relogio.simulado ? instanteOrlando(relogio.data, relogio.hora) : undefined} />
            </div>
          )}

          <Link
            href={`/roteiro/${dia.id}`}
            className="mt-1 flex items-center gap-1 text-[12px] font-extrabold text-gold-light"
          >
            o dia completo
            <ChevronRightIcon width={13} height={13} strokeWidth={2.2} />
          </Link>
        </div>
      </section>

      {hoje.aniversariantes.map((p) => (
        <BannerAniversario
          key={p.id}
          pessoa={p}
          a={avatarDaPessoa(p, indices.get(p.id) ?? 0)}
          data={dia.data}
          lugar={parque ? `no ${parque.nome}` : "em Orlando"}
        />
      ))}

      {hoje.voos.length > 0 && (
        <section className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-3">
            <Rotulo>{hoje.voos.length === 1 ? "Seu voo" : "Seus voos"}</Rotulo>
            <Link href="/voos" className="flex items-center gap-1 text-[11.5px] font-extrabold text-gold-light">
              todos os voos
              <ChevronRightIcon width={13} height={13} strokeWidth={2.2} />
            </Link>
          </div>
          {hoje.voos.map(({ voo, quando }) => (
            <CardExpansivel
              key={voo.id}
              titulo={tituloVoo(voo)}
              rotulo="Voo"
              className="flex flex-col gap-3 rounded-card border border-gold/40 bg-[linear-gradient(135deg,rgba(246,196,83,0.13),rgba(246,196,83,0.03))] p-4"
              detalhe={<DetalheVoo v={voo} />}
            >
              <ResumoVoo
                v={voo}
                selo={
                  <span className="shrink-0 rounded-full border border-gold/45 bg-gold/[0.14] px-2.5 py-[5px] text-[10.5px] font-extrabold uppercase text-gold-light">
                    {QUANDO_VOO[quando]}
                  </span>
                }
              />
            </CardExpansivel>
          ))}
        </section>
      )}

      {entradas.length > 0 && <AgoraPlano entradas={entradas} relogio={relogio} href={hrefPlano} />}

      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-3">
          <Rotulo>O dia</Rotulo>
          <Link
            href={`/roteiro/${dia.id}`}
            className="flex items-center gap-1 text-[11.5px] font-extrabold text-gold-light"
          >
            ver no roteiro
            <ChevronRightIcon width={13} height={13} strokeWidth={2.2} />
          </Link>
        </div>
        {periodos.length === 0 ? (
          <div className="rounded-card border border-stroke bg-surface px-4 py-[15px] text-[13px] text-ink-muted">
            Sem agenda detalhada pra hoje.
          </div>
        ) : (
          <div className="ml-1.5 flex flex-col gap-4 border-l-2 border-[rgba(255,255,255,0.13)] pl-5">
            {periodos.map(({ periodo, itens }) => {
              const p = PERIODO_INFO[periodo];
              return (
                <div key={periodo} className="relative flex flex-col gap-2">
                  <span
                    className="absolute -left-[26px] top-[4px] h-2.5 w-2.5 rounded-full"
                    style={{ background: p.cor, boxShadow: `0 0 10px ${hexRgba(p.cor, 0.7)}` }}
                  />
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-extrabold tracking-[2px]" style={{ color: p.cor }}>
                      {p.label}
                    </span>
                    {/* no dia 1 a família ainda está no Brasil, 2 h na frente do relógio de Orlando */}
                    {hoje.numeroDoDia > 1 && <SeloPeriodo periodo={periodo} relogio={relogio} />}
                  </div>
                  {itens.map((item) => (
                    <ItemAgenda key={item.id} item={item} periodo={p.label} />
                  ))}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {(hoje.estadias.length > 0 || dia.hospedagemNoite) && (
        <section className="flex flex-col gap-2.5">
          <Rotulo>Casa de hoje</Rotulo>
          {hoje.estadias.length === 0 && (
            <div className="flex items-center gap-3.5 rounded-card border border-stroke bg-surface px-4 py-[15px]">
              <div className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[13px] bg-gold/[0.12]">
                <BedIcon width={20} height={20} className="text-gold" />
              </div>
              <span className="text-[14px] font-extrabold">Esta noite: {dia.hospedagemNoite}</span>
            </div>
          )}
          {hoje.estadias.map(({ estadia: e, noite, checkin, checkout }) => (
            <CardExpansivel
              key={e.id}
              titulo={e.nome}
              rotulo="Hospedagem"
              className="flex flex-col gap-2.5 rounded-card border border-stroke bg-surface p-4"
              detalhe={<DetalheEstadia e={e} />}
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[13px] bg-gold/[0.12]">
                  <BedIcon width={20} height={20} className="text-gold" />
                </div>
                <div className="flex min-w-0 grow flex-col gap-0.5">
                  <span className="text-[14px] font-extrabold leading-snug">{e.nome}</span>
                  <span className="text-[12px] text-ink-muted">
                    {[noite ? "dormimos aqui" : null, e.quem].filter(Boolean).join(" · ")}
                  </span>
                </div>
              </div>
              {(checkin || checkout) && (
                <div className="flex flex-wrap gap-2">
                  {checkout && <ChipNeutro>check-out hoje</ChipNeutro>}
                  {checkin && <ChipDourado>check-in hoje</ChipDourado>}
                </div>
              )}
              {checkin && e.confirmacao && (
                <Codigo
                  label="CONFIRMAÇÃO"
                  valor={e.confirmacao}
                  acao={<CopyButton texto={e.confirmacao} label={`Copiar confirmação ${e.confirmacao}`} />}
                />
              )}
            </CardExpansivel>
          ))}
        </section>
      )}

      {plano.length > 0 && (
        <Link
          href={hrefPlano}
          className="flex items-center gap-3.5 rounded-card border border-nucleo-vm/40 bg-nucleo-vm/[0.08] px-4 py-[15px]"
        >
          <div className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[13px] bg-nucleo-vm/[0.14]">
            <UsersIcon width={20} height={20} className="text-nucleo-vm" />
          </div>
          <div className="flex grow flex-col gap-0.5">
            <span className="text-[14px] font-extrabold">Plano das crianças de hoje</span>
            <span className="text-[12px] text-ink-muted">
              Hora a hora: onde elas estão e com quem, com planos A, B e C
            </span>
          </div>
          <ChevronRightIcon width={15} height={15} className="shrink-0 text-ink-faint" />
        </Link>
      )}

      {parque && hoje.imperdiveis.length > 0 && (
        <Link
          href={`/roteiro/atracoes?parque=${dia.parqueCode}&ver=familia`}
          className="flex items-center gap-3.5 rounded-card border border-stroke bg-surface px-4 py-[15px]"
        >
          <div className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[13px] bg-gold/[0.14]">
            <StarIcon width={20} height={20} className="text-gold-light" />
          </div>
          <div className="flex min-w-0 grow flex-col gap-0.5">
            <span className="text-[14px] font-extrabold">Imperdíveis da família no {parque.nome}</span>
            <span className="text-[12px] text-ink-muted">{hoje.imperdiveis.join(" · ")}</span>
          </div>
          <ChevronRightIcon width={15} height={15} className="shrink-0 text-ink-faint" />
        </Link>
      )}

      {amanha && <Amanha amanha={amanha} totalDias={hoje.totalDias} />}
    </>
  );
}

// Entrada do plano (item ou grupo de alternativas) no formato enxuto do "Agora".
function entradaAgora(e: Entrada, hoje: Hoje): EntradaAgora {
  const { inicio, fim } = janelaDaEntrada(e);
  const indices = indicePorNucleo(hoje.pessoas);
  const principal = e.tipo === "item" ? e.item : e.opcoes[0].itens[0];
  const tipo = tipoInfo(principal.tipo);
  const rostos = pessoasCitadas(principal.quem, hoje.pessoas).map((p) => avatarDaPessoa(p, indices.get(p.id) ?? 0));
  const base = {
    inicio,
    fim,
    cor: tipo.cor,
    tipoLabel: tipo.label,
    quem: principal.quem,
    local: principal.local,
    rostos,
  };
  if (e.tipo === "item") {
    return {
      ...base,
      id: e.item.id,
      horaInicio: e.item.horaInicio,
      horaFim: e.item.horaFim,
      titulo: e.item.titulo,
      selo: e.item.plano ? `Plano ${e.item.plano}` : null,
      outras: [],
    };
  }
  const [primeira, ...outras] = e.opcoes;
  const nome = (itens: typeof primeira.itens) => itens.map((i) => i.titulo).join(" + ");
  return {
    ...base,
    id: e.id,
    horaInicio: primeira.itens[0].horaInicio,
    horaFim: primeira.itens[primeira.itens.length - 1].horaFim,
    titulo: nome(primeira.itens),
    selo: `Plano ${primeira.letra} · ${e.opcoes.length} opções`,
    outras: outras.map((o) => `${o.letra}: ${nome(o.itens)}`),
  };
}

// Números de confirmação citados no texto da reserva ("confirmação 356308252118")
function confirmacoes(texto: string | null): string[] {
  return [...(texto ?? "").matchAll(/confirma[çc][ãa]o\s+(\d{6,})/gi)].map((m) => m[1]);
}

// Linha da agenda: título + chip; o toque abre a folha com local, detalhe e reserva.
function ItemAgenda({ item, periodo }: { item: AgendaItem; periodo: string }) {
  const resumo = (
    <div className="flex items-start justify-between gap-2.5">
      <div className="flex min-w-0 flex-col gap-[1px]">
        <span className="text-[14px] font-extrabold leading-snug">{item.titulo}</span>
        {item.local && <span className="text-[12px] text-ink-muted">{item.local}</span>}
        {item.detalhe && (
          <span className="mt-[2px] flex items-center gap-1 text-[12px] text-ink-faint">
            <span className="line-clamp-1">{item.detalhe}</span>
            <ChevronRightIcon width={12} height={12} className="shrink-0" />
          </span>
        )}
      </div>
      {item.chip && (
        <span className="mt-[1px] shrink-0 rounded-full border border-[rgba(255,255,255,0.14)] bg-white/[0.06] px-[9px] py-1 text-[10.5px] font-extrabold text-[#b7b5d6]">
          {item.chip}
        </span>
      )}
    </div>
  );
  if (!item.detalhe) return resumo;
  const codigos = confirmacoes(item.detalhe);
  return (
    <ItemExpansivel
      titulo={item.titulo}
      rotulo={periodo}
      className="-mx-2 rounded-[12px] px-2 py-1"
      detalhe={
        <>
          {item.local && <Campo label="Onde">{item.local}</Campo>}
          {codigos.map((c) => (
            <Codigo
              key={c}
              label="CONFIRMAÇÃO"
              valor={c}
              acao={<CopyButton texto={c} label={`Copiar confirmação ${c}`} />}
            />
          ))}
          <Texto label="Detalhes">{item.detalhe}</Texto>
        </>
      }
    >
      {resumo}
    </ItemExpansivel>
  );
}

function Amanha({ amanha, totalDias }: { amanha: NonNullable<Hoje["amanha"]>; totalDias: number }) {
  const { dia, comecaCom } = amanha;
  const parque = dia.parqueCode ? PARQUE_INFO[dia.parqueCode] : null;
  const earlyEntry = earlyEntryLabel(dia.earlyEntry);
  return (
    <section className="flex flex-col gap-3">
      <Rotulo>Amanhã</Rotulo>
      <Link href={`/roteiro/${dia.id}`} className="flex items-start gap-[13px]">
        <div className="flex h-[50px] w-[46px] shrink-0 flex-col items-center justify-center rounded-[13px] border border-stroke bg-surface">
          <span className="font-display text-[17px] font-semibold leading-none">{diaNumero(dia.data)}</span>
          <span className="text-[9.5px] font-bold text-ink-faint">{diaSemanaCurto(dia.data)}</span>
        </div>
        <div className="flex min-w-0 grow flex-col gap-[2px]">
          <span className="text-[14px] font-extrabold leading-snug">{dia.titulo}</span>
          {(earlyEntry || dia.destaque) && (
            <span className="text-[12px] text-ink-muted">
              {[earlyEntry, ...linhas(dia.destaque)].filter(Boolean).join(" · ")}
            </span>
          )}
          {comecaCom && (
            <span className="text-[12px] font-bold text-ink-soft">
              começa com: {comecaCom.titulo}
            </span>
          )}
        </div>
        <span
          className="mt-[20px] h-[9px] w-[9px] shrink-0 rounded-full"
          style={{ background: parque?.cor ?? "#f6c453" }}
        />
      </Link>
      <Link
        href="/roteiro"
        className="flex items-center justify-center gap-1.5 pt-1 text-[13px] font-extrabold text-gold-light"
      >
        <span>Ver os {totalDias} dias</span>
        <ChevronRightIcon width={15} height={15} strokeWidth={2} />
      </Link>
    </section>
  );
}
