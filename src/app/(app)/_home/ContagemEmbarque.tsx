"use client";

import { useEffect, useState } from "react";
import { PlaneIcon } from "@/components/icons";
import { EMBARQUE_MS } from "@/components/Countdown";

const pad = (n: number) => String(n).padStart(2, "0");

// No dia do embarque a home já é "hoje", mas a contagem continua até o avião sair.
// `fixoMs` = instante simulado (prévia do admin): mostra o que faltaria ali, parado.
export default function ContagemEmbarque({ fixoMs }: { fixoMs?: number }) {
  const [agora, setAgora] = useState<number | null>(fixoMs ?? null);

  useEffect(() => {
    if (fixoMs !== undefined) {
      setAgora(fixoMs);
      return;
    }
    setAgora(Date.now());
    const t = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(t);
  }, [fixoMs]);

  if (agora === null) return null;
  const falta = EMBARQUE_MS - agora;
  if (falta <= 0) return null;
  const h = Math.floor(falta / 3_600_000);
  const min = Math.floor((falta % 3_600_000) / 60_000);
  const s = Math.floor((falta % 60_000) / 1000);

  return (
    <span className="flex items-center gap-2 rounded-full border border-gold/40 bg-gold/[0.08] px-4 py-[9px] text-[12.5px] font-bold tabular-nums text-gold-light">
      <PlaneIcon width={15} height={15} />
      embarque em {h > 0 ? `${h}h ` : ""}
      {pad(min)}min {pad(s)}s
    </span>
  );
}
