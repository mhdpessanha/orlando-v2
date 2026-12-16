import Link from "next/link";
import Countdown from "@/components/Countdown";
import {
  ChevronRightIcon,
  HouseIcon,
  PlaneIcon,
  SparkleIcon,
  StarIcon,
  TicketIcon,
  UsersIcon,
} from "@/components/icons";
import Avatar from "@/components/Avatar";
import { hrefClassificar } from "@/lib/atracoes";
import { getSession } from "@/lib/auth";
import { avatarDaPessoa } from "@/lib/caricaturas";
import { diaNumero, diaSemanaCurto, diaMes, hojeBrasilia } from "@/lib/format";
import { PARQUE_INFO } from "@/lib/parques";
import {
  getAlbumFotos,
  getAtracoesResumo,
  getProgressoCriancas,
  getComprasResumo,
  getDecisoesResumo,
  getDias,
  getHoje,
  getHomeData,
  getIdaDoGrupo,
  getPessoas,
  GRUPO_DO_NUCLEO,
  indicePorNucleo,
} from "@/lib/queries";
import { faseDaViagem, relogioDaViagem, relogioDoDia } from "@/lib/viagem";
import BarraSimulacao from "./_home/BarraSimulacao";
import { CardCompras, CardDecisoes, CardFotos, CardMagia, ListaMarcos, StarField } from "./_home/Cards";
import HomeViagem from "./_home/HomeViagem";
import ViraODia from "./_home/ViraODia";

function StatChip({ icon, label, href }: { icon: React.ReactNode; label: string; href: string }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-1.5 rounded-full border border-stroke bg-surface px-[13px] py-2 text-[12px] font-bold text-ink-soft"
    >
      {icon}
      <span>{label}</span>
    </Link>
  );
}

// Depois do último dia do roteiro, o topo deixa de contar os dias pro embarque.
function HeroDepois({ totalDias }: { totalDias: number }) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      <span className="text-[11px] font-extrabold tracking-[5px] text-lavanda">FORAM</span>
      <span className="font-display text-[108px] font-bold leading-none text-gold-light [text-shadow:0_0_38px_rgba(246,196,83,0.5)]">
        {totalDias}
      </span>
      <span className="text-[15px] font-semibold text-ink-soft">dias de Orlando</span>
      <span className="h-5 text-[13px] font-bold text-ink-muted">até a próxima</span>
    </div>
  );
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ simular?: string; dia?: string }>;
}) {
  const [{ simular, dia }, session, dias] = await Promise.all([searchParams, getSession(), getDias()]);
  // Relógio de Orlando; o admin pode simular um momento da viagem (?simular=)
  const real = relogioDaViagem(simular, session?.user.papel === "admin");
  // ?dia= é a home de um dia da viagem, salva de antemão pra abrir sem conexão
  const fixo = real.simulado ? null : relogioDoDia(dia, dias);
  const relogio = fixo ?? real;
  const diasDoRoteiro = dias.map((d) => ({ id: d.id, data: d.data }));
  const fase = faseDaViagem(relogio.data, dias);
  // Antes da viagem o "hoje" dos marcos é o de Brasília; durante ela, o de Orlando
  const base = fase === "durante" || relogio.simulado ? relogio.data : hojeBrasilia();
  const [{ chips, magia, marcos, proximosDias, totalDias }, album] = await Promise.all([
    getHomeData(
      base,
      fixo ? new Date(`${fixo.data}T15:00:00Z`) : undefined, // meio-dia de Brasília daquele dia
    ),
    getAlbumFotos(),
  ]);

  // Modo viagem: do primeiro ao último dia do roteiro a home é o dia de hoje
  if (fase === "durante" && session) {
    const [hoje, decisoes, compras] = await Promise.all([
      getHoje(session.user, relogio.data),
      getDecisoesResumo(session.userId),
      getComprasResumo(session.userId),
    ]);
    if (hoje) {
      return (
        <div className="flex flex-col gap-[26px] pt-[26px]">
          <ViraODia relogio={relogio} dias={diasDoRoteiro} diaFixo={!!fixo} />
          {relogio.simulado && <BarraSimulacao relogio={relogio} />}
          <HomeViagem hoje={hoje} relogio={relogio} />
          {album && <CardFotos album={album} />}
          {decisoes && decisoes.abertas > 0 && <CardDecisoes decisoes={decisoes} />}
          {compras && <CardCompras compras={compras} />}
          {magia && <CardMagia magia={magia} legenda="uma curiosidade por dia, agora vendo de perto" />}
          {marcos.length > 0 && <ListaMarcos marcos={marcos} hoje={relogio.data} />}
        </div>
      );
    }
  }

  const [decisoes, compras, atracoes, ida, filhos] = session
    ? await Promise.all([
        getDecisoesResumo(session.userId),
        getComprasResumo(session.userId),
        getAtracoesResumo(session.userId),
        getIdaDoGrupo(GRUPO_DO_NUCLEO[session.user.nucleo] ?? "familia"),
        getProgressoCriancas(session.user.nucleo),
      ])
    : [null, null, null, null, []];
  // card das crianças (só pros pais): continua na primeira com nota faltando
  const filhoPendente = filhos.find((f) => f.feitas < f.total && f.proximo) ?? null;
  const nomesFilhos = filhos.map((f) => f.crianca.nome).join(" e ");
  const semAltura = filhos.filter((f) => f.crianca.alturaCm === null).map((f) => f.crianca.nome);
  const atracoesFaltam = atracoes ? atracoes.total - atracoes.minhas : 0;
  const pessoas = await getPessoas();
  const indices = indicePorNucleo(pessoas);
  const turma = pessoas.map((p) => avatarDaPessoa(p, indices.get(p.id) ?? 0));

  return (
    <div className="flex flex-col gap-[26px] pt-[26px]">
      <ViraODia relogio={relogio} dias={diasDoRoteiro} diaFixo={!!fixo} />
      {relogio.simulado && <BarraSimulacao relogio={relogio} />}
      <section className="relative pb-1.5 pt-[18px] text-center">
        <div className="absolute -top-1.5 left-1/2 h-[280px] w-[280px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(143,123,255,0.32)_0%,rgba(143,123,255,0)_68%)]" />
        <StarField />
        <div className="relative flex flex-col items-center gap-1.5">
          {fase === "depois" ? (
            <HeroDepois totalDias={totalDias} />
          ) : (
            <>
              <Countdown />
              <Link
                href="/voos"
                className="mt-2.5 flex items-center gap-2 rounded-full border border-gold/40 bg-gold/[0.08] px-4 py-[9px] text-[12px] font-bold text-gold-light"
              >
                <PlaneIcon width={15} height={15} />
                <span>
                  {ida
                    ? [
                        [ida.origem, ida.destino].filter(Boolean).join(" → "),
                        diaMes(ida.data),
                        ida.saida?.replace(":", "h"),
                      ]
                        .filter(Boolean)
                        .join(" · ")
                    : "GIG → MCO · 7 de janeiro · 21h05"}
                </span>
              </Link>
            </>
          )}
        </div>
      </section>

      {album && fase === "depois" && <CardFotos album={album} />}

      <section className="flex flex-col items-center gap-3.5">
        {turma.length > 0 ? (
          <Link href="/turma" className="flex flex-col items-center gap-1.5">
            <div className="flex">
              {turma.map((a, i) => (
                <Avatar
                  key={a.nome}
                  a={a}
                  size={34}
                  className={`border-2 border-night-mid ${i > 0 ? "-ml-[9px]" : ""}`}
                />
              ))}
            </div>
            <span className="text-[11.5px] font-bold text-ink-muted">
              {chips.viajantes} viajantes · a turma toda
            </span>
          </Link>
        ) : (
          <StatChip
            href="/turma"
            icon={<UsersIcon width={14} height={14} className="text-lavanda" />}
            label={`${chips.viajantes} viajantes`}
          />
        )}
        <div className="flex justify-center gap-2">
          <StatChip
            href="/roteiro"
            icon={<TicketIcon width={14} height={14} className="text-lavanda" />}
            label={`${chips.diasParque} dias de parque`}
          />
          <StatChip
            href="/hospedagens"
            icon={<HouseIcon width={14} height={14} className="text-lavanda" />}
            label={`${chips.casas} casas`}
          />
        </div>
      </section>

      {decisoes && <CardDecisoes decisoes={decisoes} />}

      {atracoes && fase !== "depois" && (
        <Link
          href={
            atracoesFaltam > 0
              ? `/roteiro/atracoes/classificar${atracoes.proximo ? `?parque=${atracoes.proximo}` : ""}`
              : "/roteiro/atracoes?ver=familia"
          }
          className={`flex items-center gap-3.5 rounded-card border px-4 py-[15px] ${
            atracoesFaltam > 0
              ? "border-gold/40 bg-[linear-gradient(135deg,rgba(246,196,83,0.16),rgba(246,196,83,0.04))]"
              : "border-stroke bg-surface"
          }`}
        >
          <div className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[13px] bg-gold/[0.14]">
            <StarIcon width={20} height={20} className="text-gold-light" />
          </div>
          <div className="flex grow flex-col gap-0.5">
            <span className="text-[14px] font-extrabold">
              {atracoes.minhas === 0
                ? "Quais atrações são imperdíveis pra você?"
                : atracoesFaltam > 0
                  ? `Atrações: sua nota em ${atracoes.minhas} de ${atracoes.total}`
                  : "Você deu nota em todas as atrações"}
            </span>
            <span className="text-[12px] text-ink-muted">
              {atracoes.minhas === 0
                ? `${atracoes.total} atrações em ${atracoes.parques} parques — o roteiro sai daqui`
                : atracoesFaltam > 0
                  ? `${atracoes.parquesProntos} de ${atracoes.parques} parques prontos${
                      atracoes.proximo ? ` · continuar no ${PARQUE_INFO[atracoes.proximo]?.nome ?? atracoes.proximo}` : ""
                    }`
                  : "ver o ranking da família"}
            </span>
          </div>
          <ChevronRightIcon
            width={15}
            height={15}
            className={`shrink-0 ${atracoesFaltam > 0 ? "text-gold-light" : "text-ink-faint"}`}
          />
        </Link>
      )}

      {filhos.length > 0 && fase !== "depois" && (
        <Link
          href={
            filhoPendente
              ? hrefClassificar(filhoPendente.proximo!, filhoPendente.crianca.id)
              : "/roteiro/atracoes?ver=criancas"
          }
          className="flex items-center gap-3.5 rounded-card border border-stroke bg-surface px-4 py-[15px]"
        >
          <div className="flex h-[42px] w-[42px] shrink-0 items-center justify-center">
            {filhos.map((f, i) => (
              <Avatar
                key={f.crianca.id}
                a={f.crianca.a}
                size={filhos.length > 1 ? 30 : 40}
                className={`border-2 border-night-mid ${i > 0 ? "-ml-[16px] mt-3" : "-mt-2"}`}
              />
            ))}
          </div>
          <div className="flex grow flex-col gap-0.5">
            <span className="text-[14px] font-extrabold">
              {filhos.every((f) => f.feitas === 0)
                ? `Mostra os vídeos das atrações pra ${nomesFilhos}`
                : filhoPendente
                  ? filhos.map((f) => `${f.crianca.nome} ${f.feitas} de ${f.total}`).join(" · ")
                  : `${nomesFilhos} já ${filhos.length > 1 ? "deram" : "deu"} nota em tudo`}
            </span>
            <span className="text-[12px] text-ink-muted">
              {semAltura.length > 0
                ? `falta a altura de ${semAltura.join(" e ")} — dá pra colocar lá`
                : filhoPendente
                  ? `continuar com ${filhoPendente.crianca.nome} no ${PARQUE_INFO[filhoPendente.proximo!]?.nome ?? filhoPendente.proximo}`
                  : "ver o ranking das crianças"}
            </span>
          </div>
          <ChevronRightIcon width={15} height={15} className="shrink-0 text-ink-faint" />
        </Link>
      )}

      {compras && <CardCompras compras={compras} />}

      {/* depois da viagem o álbum sobe pro topo (logo abaixo do herói) */}
      {album && fase !== "depois" && <CardFotos album={album} />}

      {magia && <CardMagia magia={magia} legenda="uma curiosidade nova por dia, até a gente ver de perto" />}

      {marcos.length > 0 && <ListaMarcos marcos={marcos} hoje={base} />}

      {proximosDias.length > 0 && (
        <section className="flex flex-col gap-3">
          <span className="text-[11px] font-extrabold uppercase tracking-[2.5px] text-ink-faint">
            {fase === "depois" ? "Como foi" : "Como tudo começa"}
          </span>
          {proximosDias.map((d) => {
            const parque = d.parqueCode ? PARQUE_INFO[d.parqueCode] : null;
            return (
              <Link key={d.id} href={`/roteiro/${d.id}`} className="flex items-center gap-[13px]">
                <div className="flex h-[50px] w-[46px] shrink-0 flex-col items-center justify-center rounded-[13px] border border-stroke bg-surface">
                  <span className="font-display text-[17px] font-semibold leading-none">
                    {diaNumero(d.data)}
                  </span>
                  <span className="text-[9.5px] font-bold text-ink-faint">
                    {diaSemanaCurto(d.data)}
                  </span>
                </div>
                <div className="flex grow flex-col gap-[1px]">
                  <span className="text-[14px] font-extrabold">{d.titulo}</span>
                  <span className="text-[12px] text-ink-muted">
                    {d.destaque ?? d.hospedagemNoite ?? parque?.nome ?? ""}
                  </span>
                </div>
                <span
                  className="h-[9px] w-[9px] shrink-0 rounded-full"
                  style={{ background: parque?.cor ?? "#f6c453" }}
                />
              </Link>
            );
          })}
          <Link
            href="/roteiro"
            className="flex items-center justify-center gap-1.5 pt-3 text-[13px] font-extrabold text-gold-light"
          >
            <span>Ver os {totalDias} dias</span>
            <ChevronRightIcon width={15} height={15} strokeWidth={2} />
          </Link>
        </section>
      )}

      {!magia && marcos.length === 0 && proximosDias.length === 0 && (
        <section className="flex flex-col gap-2 rounded-card border border-[rgba(143,123,255,0.45)] bg-[linear-gradient(135deg,rgba(143,123,255,0.18),rgba(87,199,216,0.1))] p-4">
          <div className="flex items-center gap-[7px]">
            <SparkleIcon width={15} height={15} className="text-lavanda" />
            <span className="text-[10px] font-extrabold tracking-[3px] text-lavanda">
              EM CONSTRUÇÃO
            </span>
          </div>
          <span className="text-[14px] font-bold leading-[1.45]">
            O conteúdo da viagem aparece aqui assim que a primeira sincronização com a planilha
            rodar.
          </span>
        </section>
      )}
    </div>
  );
}
