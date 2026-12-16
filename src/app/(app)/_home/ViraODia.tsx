"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import type { Relogio } from "@/lib/viagem";
import { useRelogio } from "./useRelogio";

// A home é montada no server com a data de Orlando. Se o app ficou aberto (ou em
// segundo plano) e o dia virou, busca a home de novo — senão ela mostraria ontem.
export default function ViraODia({ relogio }: { relogio: Relogio }) {
  const agora = useRelogio(relogio);
  const router = useRouter();
  // uma vez por data: relógio do celular errado não vira laço de refresh
  const pedido = useRef<string | null>(null);

  useEffect(() => {
    if (relogio.simulado || agora.data === relogio.data || pedido.current === agora.data) return;
    pedido.current = agora.data;
    router.refresh();
  }, [agora.data, relogio.data, relogio.simulado, router]);

  return null;
}
