import { agoraOrlando, parseISO, somarDias } from "./format";

// Modo viagem: durante os dias do roteiro a home vira "hoje". Tudo aqui gira em
// torno do relógio de Orlando (data + hora), que é onde a família está.
// Lógica pura — serve pro server, pro client e pros testes.

export type Relogio = { data: string; hora: string; simulado: boolean };

// Hora usada quando a simulação só traz a data (?simular=2027-01-09)
const HORA_PADRAO_SIMULACAO = "10:00";

// Relógio da home. O admin pode simular um momento da viagem pra conferir a home
// antes do embarque: ?simular=AAAA-MM-DD ou ?simular=AAAA-MM-DDTHH:MM.
// Pra quem não é admin o parâmetro é ignorado.
export function relogioDaViagem(simular: string | undefined, admin: boolean, agora = new Date()): Relogio {
  const m = admin ? simular?.match(/^(\d{4}-\d{2}-\d{2})(?:T(\d{2}):(\d{2}))?$/) : null;
  if (m && !Number.isNaN(parseISO(m[1]).getTime())) {
    const hora = m[2] !== undefined && Number(m[2]) < 24 && Number(m[3]) < 60 ? `${m[2]}:${m[3]}` : HORA_PADRAO_SIMULACAO;
    return { data: m[1], hora, simulado: true };
  }
  return { ...agoraOrlando(agora), simulado: false };
}

// Home de um dia específico da viagem (?dia=AAAA-MM-DD), com a hora de verdade.
// É o que o service worker salva de antemão pra abrir sem conexão — a home de "/"
// é sempre a do dia em que foi pedida. Vale pra qualquer logado, só em dia do roteiro.
export function relogioDoDia(dia: string | undefined, dias: { data: string }[], agora = new Date()): Relogio | null {
  if (!dia || !dias.some((d) => d.data === dia)) return null;
  return { data: dia, hora: agoraOrlando(agora).hora, simulado: false };
}

export type FaseViagem = "antes" | "durante" | "depois";

// Do primeiro ao último dia do Roteiro (datas de Orlando) é "durante".
export function faseDaViagem(hoje: string, dias: { data: string }[]): FaseViagem {
  if (dias.length === 0) return "antes";
  const datas = dias.map((d) => d.data).sort();
  if (hoje < datas[0]) return "antes";
  return hoje > datas[datas.length - 1] ? "depois" : "durante";
}

// Instante (epoch ms) de uma data e hora de Orlando. A viagem é em janeiro, então
// vale o horário padrão do leste dos EUA (UTC-5, sem horário de verão).
export function instanteOrlando(data: string, hora: string): number {
  const [h, min] = hora.split(":").map(Number);
  return parseISO(data).getTime() + (h + 5) * 3_600_000 + min * 60_000;
}

export type QuandoVoo = "hoje" | "chegando" | "madrugada";

// O voo importa hoje? Os de hoje, os que saíram ontem e chegam hoje ("09:37 (+1)")
// e os da madrugada de amanhã (o embarque ainda é nesta noite).
export function quandoVoo(
  v: { data: string | null; saida: string | null; chegada: string | null },
  hoje: string,
): QuandoVoo | null {
  if (v.data === hoje) return "hoje";
  if (v.data === somarDias(hoje, -1) && /\(\+1\)/.test(v.chegada ?? "")) return "chegando";
  if (v.data === somarDias(hoje, 1) && v.saida && v.saida.padStart(5, "0") < "06:00") return "madrugada";
  return null;
}
