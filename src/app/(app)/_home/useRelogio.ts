"use client";

import { useEffect, useState } from "react";
import { agoraOrlando } from "@/lib/format";
import type { Relogio } from "@/lib/viagem";

// Relógio de Orlando no navegador: começa no que o server renderizou (sem pulo na
// hidratação) e acompanha a hora de verdade. Na simulação do admin fica parado.
export function useRelogio(inicial: Relogio): Relogio {
  const [relogio, setRelogio] = useState(inicial);
  const { data, hora, simulado } = inicial;

  useEffect(() => {
    if (simulado) {
      setRelogio({ data, hora, simulado });
      return;
    }
    const conferir = () =>
      setRelogio((antes) => {
        const o = agoraOrlando();
        return o.data === antes.data && o.hora === antes.hora && !antes.simulado ? antes : { ...o, simulado: false };
      });
    conferir();
    const t = setInterval(conferir, 20_000);
    // o app volta do segundo plano com o relógio parado: confere na hora
    document.addEventListener("visibilitychange", conferir);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", conferir);
    };
  }, [data, hora, simulado]);

  return relogio;
}
