// Datas da planilha são strings AAAA-MM-DD; tudo aqui trabalha sobre elas
// sem criar Date com timezone local (parse sempre como UTC).

const DIAS_SEMANA = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const DIAS_CURTOS = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SÁB"];
const MESES = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

export function parseISO(data: string): Date {
  return new Date(`${data}T00:00:00Z`);
}

// "2027-01-11" → "Segunda, 11 de janeiro"
export function tituloDia(data: string): string {
  const d = parseISO(data);
  return `${DIAS_SEMANA[d.getUTCDay()]}, ${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}`;
}

// "2027-01-11" → "11 de janeiro"
export function diaMes(data: string): string {
  const d = parseISO(data);
  return `${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}`;
}

export function diaNumero(data: string): string {
  return String(parseISO(data).getUTCDate()).padStart(2, "0");
}

export function diaSemanaCurto(data: string): string {
  return DIAS_CURTOS[parseISO(data).getUTCDay()];
}

// "2027-01-11" → "11/01"
export function ddmm(data: string): string {
  const d = parseISO(data);
  return `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

// Data-base "hoje" no fuso de Brasília (UTC-3, sem horário de verão), como AAAA-MM-DD.
export function hojeBrasilia(agora = new Date()): string {
  const brt = new Date(agora.getTime() - 3 * 3_600_000);
  return brt.toISOString().slice(0, 10);
}

// Data e hora de agora em Orlando (America/New_York), pro plano hora a hora da viagem.
export function agoraOrlando(agora = new Date()): { data: string; hora: string } {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/New_York",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(agora)
      .map((x) => [x.type, x.value]),
  );
  return { data: `${p.year}-${p.month}-${p.day}`, hora: `${p.hour}:${p.minute}` };
}

// Dias corridos entre duas datas AAAA-MM-DD. 0 = mesmo dia; negativo = `ate` já passou.
export function diasEntre(de: string, ate: string): number {
  return Math.round((parseISO(ate).getTime() - parseISO(de).getTime()) / 86_400_000);
}

// Dias corridos de hoje (Brasília) até a data. 0 = hoje; negativo = passou.
export function diasAte(data: string, agora = new Date()): number {
  return diasEntre(hojeBrasilia(agora), data);
}

// `hoje` = data-base (Brasília por padrão; na viagem, a home passa a data de Orlando)
export function chipPrazo(data: string, hoje = hojeBrasilia()): string {
  const d = diasEntre(hoje, data);
  if (d === 0) return "é hoje";
  if (d === 1) return "amanhã";
  if (d < 0) return "feito?";
  return `em ${d} dias`;
}

// "2027-01-09", 1 → "2027-01-10"
export function somarDias(data: string, n: number): string {
  return new Date(parseISO(data).getTime() + n * 86_400_000).toISOString().slice(0, 10);
}

// Período da Agenda pela hora ("HH:MM"): manhã até 12h, tarde até 18h, depois noite.
export function periodoDaHora(hora: string): "manha" | "tarde" | "noite" {
  const h = Number(hora.slice(0, 2));
  return h < 12 ? "manha" : h < 18 ? "tarde" : "noite";
}

// "09:05" → "9h05"; "10:00" → "10h"; "09:37 (+1)" → "9h37 (+1)"
export function horaCurta(hora: string): string {
  const m = hora.match(/^(\d{1,2}):(\d{2})(.*)$/);
  if (!m) return hora;
  return `${Number(m[1])}h${m[2] === "00" ? "" : m[2]}${m[3]}`;
}

// Aniversário na planilha pode ser "AAAA-MM-DD" ou "DD/MM" (sem ano).
// Normaliza pra "MM-DD" pra comparar com datas do roteiro.
export function aniversarioMD(aniv: string): string | null {
  if (/^\d{4}-\d{2}-\d{2}$/.test(aniv)) return aniv.slice(5);
  const m = aniv.match(/^(\d{2})\/(\d{2})$/);
  return m ? `${m[2]}-${m[1]}` : null;
}

export function aniversarioAno(aniv: string): number | null {
  return /^\d{4}-/.test(aniv) ? Number(aniv.slice(0, 4)) : null;
}

export function aniversarioDdmm(aniv: string): string {
  return /^\d{2}\/\d{2}$/.test(aniv) ? aniv : ddmm(aniv);
}

// aniversário cai no mesmo dia/mês da data do roteiro?
export function mesmoDiaMes(aniv: string, data: string): boolean {
  return aniversarioMD(aniv) === data.slice(5);
}

// "2027-01-10", "2027-01-16" → "de 10 a 16 de janeiro"
export function periodoEstadia(checkin: string | null, checkout: string | null): string | null {
  if (!checkin || !checkout) return null;
  const a = parseISO(checkin);
  const b = parseISO(checkout);
  if (a.getUTCMonth() === b.getUTCMonth()) {
    return `de ${a.getUTCDate()} a ${b.getUTCDate()} de ${MESES[b.getUTCMonth()]}`;
  }
  return `de ${diaMes(checkin)} a ${diaMes(checkout)}`;
}

export function moeda(valor: number, moedaCode: string | null): string {
  const symbol = moedaCode === "USD" ? "US$" : "R$";
  return `${symbol} ${valor.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// Preço digitado pelo usuário ("R$ 1.234,56", "1234.56", "120") → número.
// Vazio → null; texto sem número → NaN (quem chama decide a mensagem).
export function parsePreco(texto: string | null | undefined): number | null {
  const s = (texto ?? "").replace(/[R$\s]/g, "").trim();
  if (!s) return null;
  const normalizado = s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s;
  const n = Number(normalizado);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : NaN;
}
