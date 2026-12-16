// Testes da lógica pura do modo viagem (relógio de Orlando, fase da viagem,
// "agora" do plano das crianças, voos do dia). Sem banco: npx tsx scripts/test-viagem.ts

import assert from "node:assert/strict";
import type { KidsPlanItem } from "@prisma/client";
import { diasEntre, horaCurta, periodoDaHora, somarDias } from "../src/lib/format";
import { linkDoAlbum, ondeFicaOAlbum } from "../src/lib/fotos";
import { earlyEntryLabel } from "../src/lib/parques";
import { janelaDaEntrada, momentoDoPlano, montarPlano } from "../src/lib/planoCriancas";
import { paginasOffline, quandoSalvou } from "../src/lib/offline";
import { faseDaViagem, instanteOrlando, quandoVoo, relogioDaViagem, relogioDoDia } from "../src/lib/viagem";

// ── relógio ──
// 03:30 UTC de 09/01 ainda é 22h30 do dia 8 em Orlando (e 0h30 do dia 9 em Brasília)
const virada = new Date(Date.UTC(2027, 0, 9, 3, 30));
assert.deepEqual(relogioDaViagem(undefined, false, virada), { data: "2027-01-08", hora: "22:30", simulado: false });
assert.deepEqual(relogioDaViagem("2027-01-11T15:10", true, virada), { data: "2027-01-11", hora: "15:10", simulado: true });
assert.deepEqual(relogioDaViagem("2027-01-11", true, virada), { data: "2027-01-11", hora: "10:00", simulado: true });
// só o admin simula; parâmetro torto é ignorado
assert.equal(relogioDaViagem("2027-01-11T15:10", false, virada).simulado, false);
assert.equal(relogioDaViagem("amanha", true, virada).simulado, false);
assert.equal(relogioDaViagem("2027-13-45", true, virada).simulado, false);
assert.equal(relogioDaViagem("2027-01-11T29:99", true, virada).hora, "10:00");
assert.equal(instanteOrlando("2027-01-07", "19:05"), Date.UTC(2027, 0, 8, 0, 5));

// ── fase ──
const dias = [{ data: "2027-01-24" }, { data: "2027-01-07" }, { data: "2027-01-15" }];
assert.equal(faseDaViagem("2027-01-06", dias), "antes");
assert.equal(faseDaViagem("2027-01-07", dias), "durante");
assert.equal(faseDaViagem("2027-01-24", dias), "durante");
assert.equal(faseDaViagem("2027-01-25", dias), "depois");
assert.equal(faseDaViagem("2027-01-10", []), "antes");

// ── datas e horas ──
assert.equal(somarDias("2027-01-31", 1), "2027-02-01");
assert.equal(somarDias("2027-01-01", -1), "2026-12-31");
assert.equal(diasEntre("2027-01-07", "2027-01-24"), 17);
assert.equal(periodoDaHora("11:59"), "manha");
assert.equal(periodoDaHora("12:00"), "tarde");
assert.equal(periodoDaHora("18:00"), "noite");
assert.equal(horaCurta("09:05"), "9h05");
assert.equal(horaCurta("10:00"), "10h");
assert.equal(horaCurta("09:37 (+1)"), "9h37 (+1)");
assert.equal(earlyEntryLabel("sim"), "Early Entry");
assert.equal(earlyEntryLabel("nao"), null);
assert.equal(earlyEntryLabel("Não"), null);
assert.equal(earlyEntryLabel(""), null);
assert.equal(earlyEntryLabel(null), null);
assert.equal(earlyEntryLabel("8h30"), "Early Entry 8h30");

// ── voos do dia ──
const ida = { data: "2027-01-07", saida: "21:05", chegada: "05:40 (+1)" };
assert.equal(quandoVoo(ida, "2027-01-07"), "hoje");
assert.equal(quandoVoo(ida, "2027-01-08"), "chegando");
assert.equal(quandoVoo(ida, "2027-01-09"), null);
assert.equal(quandoVoo({ ...ida, chegada: "23:25" }, "2027-01-08"), null);
const madrugada = { data: "2027-01-08", saida: "1:35", chegada: "08:50" };
assert.equal(quandoVoo(madrugada, "2027-01-07"), "madrugada");
assert.equal(quandoVoo(madrugada, "2027-01-08"), "hoje");
assert.equal(quandoVoo({ ...madrugada, saida: "13:10" }, "2027-01-07"), null);
assert.equal(quandoVoo({ data: null, saida: null, chegada: null }, "2027-01-07"), null);

// ── "agora" do plano das crianças ──
let n = 0;
function item(p: Partial<KidsPlanItem>): KidsPlanItem {
  n += 1;
  return {
    id: `pc${n}`,
    roteiroId: "r09",
    ordem: n,
    horaInicio: null,
    horaFim: null,
    bloco: "Manhã",
    tipo: "todos",
    plano: null,
    titulo: `item ${n}`,
    quem: null,
    local: null,
    atracaoIds: null,
    detalhe: null,
    videoUrl: null,
    status: "fechado",
    ...p,
  } as KidsPlanItem;
}
const plano = montarPlano([
  item({ horaInicio: "08:00", horaFim: "09:00" }),
  item({ horaInicio: "09:10", horaFim: "10:20", tipo: "adultos" }),
  item({ horaInicio: "09:10", horaFim: "10:00", tipo: "criancas", plano: "A" }),
  item({ horaInicio: "09:30", horaFim: "10:20", tipo: "criancas", plano: "B" }),
  item({ horaInicio: "14:45", bloco: "Tarde" }),
  item({ plano: "D", bloco: "Reserva" }),
]);
const entradas = plano.blocos.flatMap((b) => b.entradas);
assert.equal(plano.reserva.length, 1, "plano D fica fora da linha do tempo");
const janelas = entradas.map(janelaDaEntrada);
assert.deepEqual(janelas, [
  { inicio: 480, fim: 540 },
  { inicio: 550, fim: 620 },
  { inicio: 550, fim: 620 }, // A e B juntos: do primeiro início ao último fim
  { inicio: 885, fim: 1440 }, // sem hora de fim vai até o fim do dia
]);
const m = (hora: string) => {
  const [h, min] = hora.split(":").map(Number);
  const r = momentoDoPlano(janelas, h * 60 + min);
  return [r.fase, r.agora.length, r.depois.length];
};
assert.deepEqual(m("07:00"), ["antes", 0, 1]);
assert.deepEqual(m("08:30"), ["agora", 1, 2]);
assert.deepEqual(m("09:00"), ["intervalo", 0, 2]); // o fim não conta; 9h10 ainda não começou
assert.deepEqual(m("09:40"), ["agora", 2, 1]);
assert.deepEqual(m("12:00"), ["intervalo", 0, 1]);
assert.deepEqual(m("23:00"), ["agora", 1, 0]);
assert.deepEqual(momentoDoPlano(janelas.slice(0, 3), 13 * 60), { fase: "fim", agora: [], depois: [] });
assert.equal(momentoDoPlano([{ inicio: null, fim: 1440 }], 600).fase, "sem-hora");

// ── rede de segurança: o que fica salvo no aparelho ──
// home de um dia fixo (?dia=): só dia do roteiro, com a hora de verdade
assert.deepEqual(relogioDoDia("2027-01-15", dias, virada), { data: "2027-01-15", hora: "22:30", simulado: false });
assert.equal(relogioDoDia("2027-01-16", dias, virada), null);
assert.equal(relogioDoDia(undefined, dias, virada), null);
assert.equal(relogioDoDia("x", dias, virada), null);

const roteiro = [
  { id: "r07", data: "2027-01-07" },
  { id: "r08", data: "2027-01-08" },
  { id: "r09", data: "2027-01-09" },
  { id: "r10", data: "2027-01-10" },
];
const urls = (hoje: string) => paginasOffline(roteiro, ["r09"], hoje).map((p) => p.url);
// antes da viagem não tem home de dia; dois dias antes já entra a do primeiro dia
assert.equal(urls("2026-12-16").some((u) => u.startsWith("/?dia=")), false);
assert.deepEqual(urls("2027-01-05").filter((u) => u.startsWith("/?dia=")), ["/?dia=2027-01-07"]);
// durante: hoje, amanhã e depois — sem passar do último dia
assert.deepEqual(urls("2027-01-09").filter((u) => u.startsWith("/?dia=")), ["/?dia=2027-01-09", "/?dia=2027-01-10"]);
assert.equal(urls("2027-01-11").some((u) => u.startsWith("/?dia=")), false);
// "/" vem primeiro; os dias que ainda vêm antes dos que passaram; plano só onde existe
const u = urls("2027-01-09");
assert.equal(u[0], "/");
assert.ok(u.indexOf("/roteiro/r09") < u.indexOf("/roteiro/r10") && u.indexOf("/roteiro/r10") < u.indexOf("/roteiro/r07"));
assert.ok(u.includes("/roteiro/r09/criancas") && !u.includes("/roteiro/r10/criancas"));
assert.equal(new Set(u).size, u.length, "sem página repetida");
for (const fixa of ["/voos", "/hospedagens", "/roteiro", "/roteiro/criancas", "/guia", "/financeiro", "/compras"]) {
  assert.ok(u.includes(fixa), fixa);
}
// as listas de atrações entram sem as centenas de fotos
assert.deepEqual(
  paginasOffline(roteiro, [], "2027-01-09").filter((p) => p.imagens === false).map((p) => p.url),
  ["/roteiro/atracoes", "/roteiro/atracoes?ver=criancas"],
);

const as14h32 = new Date(2027, 0, 9, 14, 32).getTime();
assert.equal(quandoSalvou(as14h32, new Date(2027, 0, 9, 18, 0).getTime()), "hoje às 14h32");
assert.equal(quandoSalvou(as14h32, new Date(2027, 0, 10, 0, 5).getTime()), "ontem às 14h32");
assert.equal(quandoSalvou(as14h32, new Date(2027, 0, 12, 9, 0).getTime()), "em 09/01 às 14h32");
assert.equal(quandoSalvou(new Date(2027, 0, 9, 9, 5).getTime(), as14h32), "hoje às 9h05");

// ── álbum de fotos: o link vem do conteudo da linha "fotos" do Guia ──
assert.equal(linkDoAlbum("https://photos.app.goo.gl/AbC123"), "https://photos.app.goo.gl/AbC123");
assert.equal(linkDoAlbum("Álbum da viagem: https://photos.app.goo.gl/AbC123. Mandem tudo!"), "https://photos.app.goo.gl/AbC123");
assert.equal(linkDoAlbum("link\nhttps://photos.google.com/share/x?key=y\n(original)"), "https://photos.google.com/share/x?key=y");
assert.equal(linkDoAlbum("http://sem-https.example/album"), null);
assert.equal(linkDoAlbum("ainda vou criar"), null);
assert.equal(linkDoAlbum(null), null);
assert.equal(ondeFicaOAlbum("https://photos.app.goo.gl/AbC123"), "Google Fotos");
assert.equal(ondeFicaOAlbum("https://photos.google.com/share/x"), "Google Fotos");
assert.equal(ondeFicaOAlbum("https://www.icloud.com/sharedalbum/#B0x"), null);
assert.equal(ondeFicaOAlbum("https://photos.google.com.exemplo.net/x"), null);

console.log("ok: modo viagem, rede de segurança e álbum de fotos");
