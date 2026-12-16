"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRightIcon } from "@/components/icons";
import { ddmm, diaSemanaCurto } from "@/lib/format";
import type { Relogio } from "@/lib/viagem";
import { useRelogio } from "./useRelogio";

const CHAVE = "orlando:virou-o-dia";

// A home é montada no server com a data de Orlando. Se o app ficou aberto (ou em
// segundo plano) e o dia virou, busca a home de novo — senão ela mostraria ontem.
// Sem conexão a busca não chega: aí fica um aviso com o atalho pro dia de hoje no
// roteiro, que está salvo no aparelho.
export default function ViraODia({
  relogio,
  dias,
  diaFixo,
}: {
  relogio: Relogio;
  dias: { id: string; data: string }[];
  diaFixo: boolean; // home de um dia específico (?dia=), servida sem conexão
}) {
  const agora = useRelogio(relogio);
  const router = useRouter();
  const pedido = useRef<string | null>(null);
  const [travada, setTravada] = useState(false);
  const outroDia = !relogio.simulado && agora.data !== relogio.data;

  useEffect(() => {
    if (!outroDia) {
      setTravada(false);
      return;
    }
    // se a home certa não chegar em 4 s, é porque não tem conexão
    const t = setTimeout(() => setTravada(true), 4000);
    // Uma vez por data, e a marca sobrevive a recarregar a página: relógio do
    // celular errado ou página salva de outro dia não viram laço.
    let jaPediu = pedido.current === agora.data;
    try {
      jaPediu ||= sessionStorage.getItem(CHAVE) === agora.data;
      sessionStorage.setItem(CHAVE, agora.data);
    } catch {
      // sem sessionStorage (modo privado antigo): vale só a marca em memória
    }
    if (!jaPediu) {
      pedido.current = agora.data;
      if (diaFixo) window.location.replace("/");
      else router.refresh();
    }
    return () => clearTimeout(t);
  }, [outroDia, agora.data, diaFixo, router]);

  const hoje = dias.find((d) => d.data === agora.data);
  if (!outroDia || !travada || !hoje) return null;
  return (
    <div className="flex flex-col gap-2 rounded-card border border-gold/45 bg-gold/[0.08] px-4 py-3.5">
      <span className="text-[13.5px] font-extrabold leading-snug text-gold-light">
        Esta página é de {diaSemanaCurto(relogio.data).toLowerCase()} {ddmm(relogio.data)}, e hoje já é outro dia.
      </span>
      <span className="text-[12.5px] leading-snug text-ink-soft">
        Sem conexão não deu pra buscar a de hoje. O dia está salvo no roteiro:
      </span>
      <Link href={`/roteiro/${hoje.id}`} className="flex items-center gap-1 text-[13px] font-extrabold text-gold-light">
        Abrir o dia de hoje
        <ChevronRightIcon width={14} height={14} strokeWidth={2.2} />
      </Link>
    </div>
  );
}
