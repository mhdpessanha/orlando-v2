// Fotos da viagem: ficam num álbum compartilhado fora do site (Google Fotos — tem
// Android na turma e ele guarda o original). O site só leva até lá. O link vem da
// planilha: linha da aba Guia com o id reservado abaixo, título = texto do botão,
// conteudo = o link do álbum (pode ter texto em volta; vale o primeiro https://).

export const ID_FOTOS = "fotos";

export function linkDoAlbum(conteudo: string | null | undefined): string | null {
  const m = conteudo?.match(/https:\/\/[^\s<>"']+/);
  // ponto ou vírgula colados no fim são da frase, não do link
  return m ? m[0].replace(/[.,;:!?)\]]+$/, "") : null;
}

// "no Google Fotos" quando o link é de lá; outro serviço fica sem nome
export function ondeFicaOAlbum(url: string): string | null {
  try {
    const host = new URL(url).hostname;
    return /(^|\.)photos\.(app\.goo\.gl|google\.com)$/.test(host) ? "Google Fotos" : null;
  } catch {
    return null;
  }
}
