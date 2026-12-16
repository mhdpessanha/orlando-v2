"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { quandoSalvou, type PaginaOffline } from "@/lib/offline";

// Rede de segurança (ver public/sw.js): registra o service worker, manda a lista
// de páginas pra ele salvar no aparelho e avisa quando a tela é uma cópia salva.

const ativo = () => process.env.NODE_ENV === "production" && "serviceWorker" in navigator;

function WifiOffIcon() {
  return (
    <svg
      width={17}
      height={17}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="mt-[1px] shrink-0"
      aria-hidden
    >
      <path d="M3 3l18 18" />
      <path d="M8.5 16.4a5 5 0 0 1 7 0" />
      <path d="M5 12.9a10 10 0 0 1 5.2-2.7" />
      <path d="M13.9 10.2A10 10 0 0 1 19 12.9" />
      <path d="M1.5 9.3a15 15 0 0 1 4.6-3" />
      <path d="M10 5.1a15 15 0 0 1 12.5 4.2" />
      <path d="M12 20h.01" />
    </svg>
  );
}

// Aviso no topo: sem conexão, ou vendo uma cópia salva (o worker marca o <html>).
export function AvisoOffline({ paginas }: { paginas: PaginaOffline[] }) {
  const pathname = usePathname();
  const [semRede, setSemRede] = useState(false);
  const [salvoEm, setSalvoEm] = useState<number | null>(null);

  // Cópia salva? Vale pro documento que carregou: se depois uma navegação interna
  // funcionar (o pathname muda sem recarregar), a tela já é a de verdade.
  const chegada = useRef(pathname);
  const navegou = useRef(false);
  useEffect(() => {
    if (pathname !== chegada.current) navegou.current = true;
    const marca = navegou.current ? 0 : Number(document.documentElement.dataset.salvoEm);
    setSalvoEm(marca > 0 ? marca : null);
  }, [pathname]);

  useEffect(() => {
    const conferir = () => setSemRede(!navigator.onLine);
    conferir();
    window.addEventListener("online", conferir);
    window.addEventListener("offline", conferir);
    return () => {
      window.removeEventListener("online", conferir);
      window.removeEventListener("offline", conferir);
    };
  }, []);

  // registra o worker e pede pra ele salvar as páginas (ele mesmo decide se já
  // está em dia); de novo quando o app volta pro primeiro plano ou a rede volta
  const lista = JSON.stringify(paginas);
  useEffect(() => {
    if (!ativo()) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
    const aquecer = () => {
      if (document.visibilityState !== "visible" || !navigator.onLine) return;
      navigator.serviceWorker.ready
        .then((reg) => reg.active?.postMessage({ tipo: "aquecer", paginas: JSON.parse(lista) }))
        .catch(() => {});
    };
    aquecer();
    document.addEventListener("visibilitychange", aquecer);
    window.addEventListener("online", aquecer);
    return () => {
      document.removeEventListener("visibilitychange", aquecer);
      window.removeEventListener("online", aquecer);
    };
  }, [lista]);

  if (!semRede && salvoEm === null) return null;
  return (
    <div
      role="status"
      className="mx-[22px] mt-4 flex items-start gap-2.5 rounded-card border border-nucleo-gabi/45 bg-nucleo-gabi/[0.09] px-4 py-3 text-nucleo-gabi"
    >
      <WifiOffIcon />
      <div className="flex min-w-0 flex-col gap-1">
        <span className="text-[13px] font-extrabold leading-snug">
          {/* com rede no aparelho e cópia na tela, quem não respondeu foi o site (Mini fora do ar ou sinal ruim) */}
          {salvoEm === null
            ? "Sem conexão"
            : `${semRede ? "Sem conexão" : "O site não respondeu"}: página salva ${quandoSalvou(salvoEm)}`}
        </span>
        <span className="text-[12px] leading-snug text-ink-soft">
          {salvoEm !== null
            ? "Pode ter mudado desde então. Votos, notas e compras só salvam com internet."
            : "As páginas salvas continuam abrindo. Votos, notas e compras só salvam com internet."}
        </span>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="self-start text-[12px] font-extrabold text-gold-light underline underline-offset-2"
        >
          tentar de novo
        </button>
      </div>
    </div>
  );
}

// Linha discreta no rodapé: quanto está salvo neste aparelho. Tocar salva tudo de
// novo na hora (bom antes de sair do hotel).
export function StatusOffline({ paginas }: { paginas: PaginaOffline[] }) {
  const [s, setS] = useState<{ paginas: number; salvoEm: number | null } | null>(null);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!ativo()) return;
    const sw = navigator.serviceWorker;
    const ouvir = (e: MessageEvent) => {
      if (e.data?.tipo !== "aquecido") return;
      setS({ paginas: e.data.paginas, salvoEm: e.data.salvoEm });
      setSalvando(false);
    };
    sw.addEventListener("message", ouvir);
    sw.ready
      .then((reg) => {
        const canal = new MessageChannel();
        canal.port1.onmessage = (e) => setS(e.data);
        reg.active?.postMessage({ tipo: "status" }, [canal.port2]);
      })
      .catch(() => {});
    return () => sw.removeEventListener("message", ouvir);
  }, []);

  function salvarAgora() {
    if (!navigator.onLine) return;
    setSalvando(true);
    navigator.serviceWorker.ready
      .then((reg) => reg.active?.postMessage({ tipo: "aquecer", paginas, forcar: true }))
      .catch(() => setSalvando(false));
    // se o aviso de volta não chegar (worker ocupado, conexão caiu), destrava
    setTimeout(() => setSalvando(false), 90_000);
  }

  if (!s || s.paginas === 0) return null;
  return (
    <button
      type="button"
      onClick={salvarAgora}
      disabled={salvando}
      className="mx-auto mt-2 block px-[22px] text-center text-[10.5px] font-semibold text-ink-faint"
    >
      {salvando ? (
        "salvando as páginas neste aparelho…"
      ) : (
        <>
          {s.paginas} páginas salvas pra abrir sem internet{s.salvoEm ? ` · ${quandoSalvou(s.salvoEm)}` : ""} ·{" "}
          <span className="underline underline-offset-2">salvar agora</span>
        </>
      )}
    </button>
  );
}

// Na tela de login não há sessão: apaga tudo que ficou salvo no aparelho (logout,
// sessão vencida ou outra pessoa entrando no mesmo celular).
export function LimparOffline() {
  useEffect(() => {
    if (!("caches" in window)) return;
    caches
      .keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n.startsWith("orlando-")).map((n) => caches.delete(n))))
      .catch(() => {});
  }, []);
  return null;
}
