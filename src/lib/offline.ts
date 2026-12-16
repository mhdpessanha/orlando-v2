import { somarDias } from "./format";

// Rede de segurança (public/sw.js): as páginas que o service worker salva de
// antemão no aparelho pra abrirem sem conexão. Lógica pura — a lista é montada no
// server (layout) e mandada pro worker pelo componente <Offline>.

export type PaginaOffline = { url: string; imagens?: false };

// Quantos dias de home ficam salvos à frente (hoje, amanhã e depois): cobre um
// dia e meio sem abrir o app com conexão.
const DIAS_DE_HOME = 3;

// `hoje` = data de Orlando. A ordem é a de prioridade: se a conexão cair no meio,
// o que mais importa já ficou salvo.
export function paginasOffline(
  dias: { id: string; data: string }[],
  idsComPlano: string[],
  hoje: string,
): PaginaOffline[] {
  const datas = new Set(dias.map((d) => d.data));
  const homes = Array.from({ length: DIAS_DE_HOME }, (_, i) => somarDias(hoje, i))
    .filter((d) => datas.has(d))
    .map((d) => `/?dia=${d}`);
  // os dias que ainda vêm primeiro; os que já passaram, por último
  const emOrdem = [...dias.filter((d) => d.data >= hoje), ...dias.filter((d) => d.data < hoje)];
  const comPlano = new Set(idsComPlano);
  const doDia = emOrdem.flatMap((d) => [
    `/roteiro/${d.id}`,
    ...(comPlano.has(d.id) ? [`/roteiro/${d.id}/criancas`] : []),
  ]);
  const paginas: PaginaOffline[] = [
    "/",
    ...homes,
    "/voos",
    "/hospedagens",
    "/roteiro",
    "/roteiro/criancas", // só redireciona pro dia de hoje; o worker guarda o destino
    ...doDia,
    "/guia",
    "/compras",
    "/financeiro",
    "/decisoes",
    "/turma",
  ].map((url) => ({ url }));
  // as listas de atrações têm centenas de fotos: salva a página, não as imagens
  // (as que a pessoa já viu, e as dos dias e do plano, ficam salvas de todo jeito)
  paginas.push({ url: "/roteiro/atracoes", imagens: false }, { url: "/roteiro/atracoes?ver=criancas", imagens: false });
  return paginas;
}

// "hoje às 14h32" · "ontem às 21h10" · "em 09/01 às 21h10" — no relógio do aparelho
export function quandoSalvou(salvoEm: number, agora = Date.now()): string {
  const d = new Date(salvoEm);
  const dia = (x: Date) => `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`;
  const min = String(d.getMinutes()).padStart(2, "0");
  const hora = `${d.getHours()}h${min}`;
  if (dia(d) === dia(new Date(agora))) return `hoje às ${hora}`;
  if (dia(d) === dia(new Date(agora - 86_400_000))) return `ontem às ${hora}`;
  return `em ${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")} às ${hora}`;
}
