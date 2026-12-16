"use client";

// Algo falhou ao abrir a tela ou ao salvar (voto, nota, compra) — sem conexão é o
// caso mais comum na viagem. Em vez da tela de erro do navegador, um aviso com
// como seguir; o cabeçalho e a navegação continuam no lugar.
export default function Erro({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 pt-[70px] text-center">
      <h1 className="font-display text-[24px] font-semibold text-gold-light">Não deu certo agora</h1>
      <p className="max-w-[290px] text-[13.5px] leading-relaxed text-ink-soft">
        Se você está sem conexão, dá pra continuar vendo as páginas salvas — mas votos, notas e compras só
        salvam quando a internet voltar.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-2 rounded-xl bg-gradient-to-br from-gold to-gold-deep px-6 py-3 text-[14px] font-extrabold text-[#2a1c05]"
      >
        Tentar de novo
      </button>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="text-[12.5px] font-extrabold text-ink-muted underline underline-offset-2"
      >
        recarregar a página
      </button>
    </div>
  );
}
