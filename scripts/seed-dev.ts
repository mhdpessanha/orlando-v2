// Seed LOCAL de desenvolvimento: dados de exemplo com a cara da viagem real,
// aplicados pelo mesmo pipeline do sync (validação incluída). Em produção quem
// manda é a planilha — este script nunca roda lá.
// Uso: npx tsx scripts/seed-dev.ts

import { db } from "../src/lib/db";
import { runSync } from "../src/lib/sync";
import { AbaNaoEncontrada } from "../src/lib/sync/sheets";

const R = ["id", "data", "dia_semana", "titulo", "parque_code", "quem", "hospedagem_noite", "early_entry", "destaque", "notas"];

const FIXTURE: Record<string, unknown[][]> = {
  Roteiro: [
    R,
    ["r01", "2027-01-07", "qui", "Embarque no Rio", "", "todos", "", "", "GIG → MCO às 21h05", "chegar ao aeroporto 17h30"],
    ["r02", "2027-01-08", "sex", "Chegada em Orlando", "", "todos", "Kidani Village", "", "savana na janela", "compras de mercado à tarde"],
    ["r03", "2027-01-09", "sab", "Animal Kingdom", "AK", "todos", "Kidani Village", "sim", "Brunch no Tusker House", ""],
    ["r04", "2027-01-10", "dom", "Magic Kingdom", "MK", "todos", "Polynesian Villas", "sim", "primeiro dia de castelo", "troca de hotel de manhã"],
    ["r05", "2027-01-11", "seg", "EPCOT", "EP", "todos", "Polynesian Villas", "8h30", "Multi Pass ativo", ""],
    ["r06", "2027-01-12", "ter", "Dia de piscina", "", "todos", "Polynesian Villas", "", "", "descanso merecido"],
    ["r07", "2027-01-13", "qua", "Hollywood Studios", "HS", "todos", "Polynesian Villas", "sim", "", ""],
    ["r08", "2027-01-14", "qui", "Magic Kingdom II", "MK", "todos", "Polynesian Villas", "", "fogos da despedida Disney", ""],
    ["r09", "2027-01-15", "sex", "EPCOT II", "EP", "todos", "Polynesian Villas", "", "", ""],
    ["r10", "2027-01-16", "sab", "Universal Studios", "USF", "dividido", "Endless Summer", "nao", "", "troca pro lado Universal"],
    ["r11", "2027-01-17", "dom", "Islands of Adventure", "IOA", "todos", "Endless Summer", "", "Hogwarts primeira vez", ""],
    ["r12", "2027-01-18", "seg", "Epic Universe", "EPIC", "todos", "Endless Summer", "", "o parque novo", ""],
    ["r13", "2027-01-19", "ter", "Compras e descanso", "", "todos", "Endless Summer", "", "", "outlets Vineland"],
    ["r14", "2027-01-20", "qua", "Universal Studios II", "USF", "todos", "Endless Summer", "", "", ""],
    ["r15", "2027-01-21", "qui", "SeaWorld", "SW", "todos", "Casa em Kissimmee", "", "", "entrada na casa à noite"],
    ["r16", "2027-01-22", "sex", "Peppa Pig Park", "PEPPA", "Gabi, Gustavo, Lucas, Olívia, Joana", "Casa em Kissimmee", "", "dia das crianças", "adultos revezam nos outlets"],
    ["r17", "2027-01-23", "sab", "Disney Springs", "", "todos", "Casa em Kissimmee", "", "jantar de despedida", ""],
    ["r18", "2027-01-24", "dom", "Volta pro Rio", "", "todos", "", "", "MCO → GIG às 19h55", ""],
  ],
  Agenda: [
    ["id", "roteiro_id", "periodo", "ordem", "titulo", "local", "detalhe", "chip"],
    ["a11", "r01", "tarde", "1", "Sair de casa", "", "carro às 16h30 — malas no porta-malas na véspera", ""],
    ["a12", "r01", "noite", "1", "Check-in e despacho", "Galeão · Terminal 2", "balcão abre 3h antes", ""],
    ["a13", "r01", "noite", "2", "Decolagem", "", "LA8180 às 21h05", "voo noturno"],
    ["a14", "r02", "manha", "1", "Imigração e malas", "MCO · Terminal C", "app MPC aberto antes da fila", ""],
    ["a15", "r02", "manha", "2", "Retirar a van", "Alamo · Terminal C", "minivan de 8 lugares, confirmação 12345678; cadeirinhas no porta-malas", "van"],
    ["a16", "r02", "tarde", "1", "Check-in no Kidani", "Kidani Village", "quarto libera 16h; malas ficam no bell service", ""],
    ["a17", "r02", "tarde", "2", "Mercado", "Target · Vineland", "água, café da manhã e fraldas", ""],
    ["a18", "r02", "noite", "1", "Jantar: Sanaa", "Kidani Village", "pão naan olhando a savana", ""],
    ["a19", "r18", "manha", "1", "Malas e check-out", "Casa em Kissimmee", "sair até 10h", ""],
    ["a20", "r18", "tarde", "1", "Devolver a van", "MCO · Terminal C", "tanque cheio", ""],
    ["a01", "r03", "manha", "1", "Brunch: Tusker House", "Animal Kingdom", "personagens no café", "reserva abre em 09/11"],
    ["a02", "r03", "tarde", "1", "Kilimanjaro Safaris", "", "bicho de verdade, sem fila cedo", ""],
    ["a03", "r04", "manha", "1", "Portões 8h30", "Magic Kingdom", "foto no castelo antes da multidão", ""],
    ["a04", "r04", "noite", "1", "Fogos do castelo", "", "lugar bom: em frente ao Casey's", ""],
    ["a05", "r05", "manha", "1", "Café: 'Ohana", "Polynesian", "a passos do quarto", "reserva abre em 09/11"],
    ["a06", "r05", "manha", "2", "Early Entry no EPCOT", "", "portões 8h30 — sair do hotel 8h", ""],
    ["a07", "r05", "tarde", "1", "Almoço: Les Halles", "pavilhão da França", "boulangerie do World Showcase", ""],
    ["a08", "r05", "tarde", "2", "Multi Pass em ação", "", "3 seleções — escolhemos em 01/01", ""],
    ["a09", "r05", "noite", "1", "Jantar: Le Cellier", "pavilhão do Canadá", "steakhouse, jantar de aniversário", "reserva abre em 09/11"],
    ["a10", "r05", "noite", "2", "Fogos na lagoa", "", "show noturno pra fechar o aniversário", ""],
  ],
  Voos: [
    ["id", "grupo", "status", "trecho", "data", "voo", "origem", "destino", "saida", "chegada", "reserva", "notas"],
    ["v01", "familia", "emitido", "GIG → MCO", "2027-01-07", "LA8180", "GIG", "MCO", "21:05", "05:40 (+1)", "ABC123", "conexão em Lima"],
    ["v02", "familia", "emitido", "MCO → GIG", "2027-01-24", "LA8181", "MCO", "GIG", "19:55", "9:35", "ABC123", ""],
    ["v03", "gabi", "emitido", "GIG → MCO", "2027-01-07", "CM0872", "GIG", "MCO", "13:10", "23:25", "DEF456", "conexão no Panamá"],
    ["v04", "vm", "emitido", "GRU → MCO", "2027-01-08", "AD8704", "GRU", "MCO", "01:35", "08:50", "GHI789", "voo da madrugada: embarque no fim da noite do dia 7"],
    ["v05", "vm", "pendente", "MCO → GRU", "2027-01-24", "", "MCO", "GRU", "", "", "", ""],
  ],
  Hospedagens: [
    ["id", "nome", "tipo", "checkin", "checkout", "quem", "status", "confirmacao", "notas", "endereco"],
    ["h01", "Kidani Village", "resort Disney · savana", "2027-01-08", "2027-01-10", "todos", "confirmado", "KV-88291", "studio com vista pra savana", "3701 Osceola Pkwy, Lake Buena Vista, FL"],
    ["h02", "Polynesian Villas", "resort Disney · monotrilho", "2027-01-10", "2027-01-16", "todos", "confirmado", "PV-44102", "", "1600 Seven Seas Dr, Lake Buena Vista, FL"],
    ["h03", "Endless Summer", "resort Universal", "2027-01-16", "2027-01-21", "todos", "confirmado", "ES-73520", "", ""],
    ["h04", "Casa em Kissimmee", "casa com piscina", "2027-01-21", "2027-01-24", "todos", "pendente", "", "fechar até novembro", ""],
  ],
  Turma: [
    ["id", "nome", "nucleo", "tipo", "papel", "iniciais", "aniversario", "tagline"],
    ["p01", "Murilo", "pessanha", "adulto", "admin", "M", "1993-05-02", "o arquiteto do roteiro, na 7ª ida"],
    ["p02", "Joana", "pessanha", "adulto", "membro", "J", "1997-01-11", "faz 30 no meio da viagem"],
    ["p03", "Olívia", "pessanha", "crianca", "perfil", "O", "2020-03-15", "estreia nos parques, time princesas"],
    ["p04", "Bernardo", "pessanha", "crianca", "perfil", "B", "2023-08-20", "o caçula, com assento próprio no avião"],
    ["p05", "Gabi", "gabi", "adulto", "membro", "G", "", "a prima que topou tudo"],
    ["p06", "Gustavo", "gabi", "adulto", "membro", "Gu", "", "parceiro da Gabi em tudo"],
    ["p07", "Lucas", "gabi", "crianca", "perfil", "L", "2019-11-02", "dupla da Olívia nas filas"],
    ["p08", "Vitor", "vitor", "adulto", "membro", "V", "", "amigo de longa data do Murilo"],
    ["p09", "Mariana", "mariana", "adulto", "membro", "Ma", "", "a confirmação mais recente da turma"],
  ],
  Marcos: [
    ["id", "data", "hora", "titulo", "categoria", "status", "descricao"],
    ["m01", "2026-11-09", "", "Reservas de restaurantes", "reserva", "pendente", "janela das ADRs"],
    ["m02", "2027-01-01", "9:00", "Lightning Lane à venda", "compra", "pendente", "9h de Brasília"],
    ["m03", "2026-10-15", "", "Fechar casa de Kissimmee", "hospedagem", "pendente", ""],
    ["m04", "", "", "Ingressos Universal", "compra", "pendente", "esperando Black Friday"],
  ],
  Guia: [
    ["id", "secao", "ordem", "titulo", "conteudo"],
    // id reservado: vira o botão do álbum de fotos (src/lib/fotos.ts); link de exemplo
    ["fotos", "fotos", "0", "Fotos da viagem", "https://photos.app.goo.gl/exemplo"],
    ["g01", "antes de viajar", "1", "Documentos", "Passaporte válido + visto americano. Crianças: autorização de viagem se não estiverem com os dois pais."],
    ["g02", "antes de viajar", "2", "Chip de celular", "eSIM internacional resolve — contratar na semana do embarque."],
    ["g03", "no aeroporto", "1", "Imigração", "Baixar o app MPC (Mobile Passport Control) antes da fila — economiza mais de uma hora."],
    ["g04", "nos parques", "1", "Lightning Lane", "Multi Pass = 3 atrações agendadas; compramos em 01/01 às 9h de Brasília. Sem stress: o Murilo coordena."],
    ["g05", "nos parques", "2", "Calor e chuva", "Janeiro é ameno, mas capa de chuva de bolso e garrafa d'água sempre na mochila."],
  ],
  Pacote: [
    ["id", "nucleo", "descricao", "moeda", "valor_total", "notas"],
    ["pc01", "gabi", "Pacote completo: voos + ingressos + hospedagem", "BRL", "32.500,00", ""],
    ["pc02", "vitor", "Pacote completo: voos + ingressos + hospedagem", "BRL", "14.200,00", ""],
    ["pc03", "mariana", "Pacote completo: voos + ingressos + hospedagem", "BRL", "14.200,00", ""],
  ],
  Pagamentos: [
    ["id", "nucleo", "data", "moeda", "valor", "descricao"],
    ["pg01", "gabi", "2026-07-10", "BRL", "10.000,00", "1ª parcela"],
    ["pg02", "gabi", "2026-08-10", "BRL", "10.000,00", "2ª parcela"],
    ["pg03", "vitor", "2026-08-20", "BRL", "14.200,00", "à vista"],
  ],
  Gastos: [
    ["id", "item", "categoria", "moeda", "valor_previsto", "valor_pago", "prazo", "status", "notas"],
    ["g01", "Gift cards Disney", "ingressos", "USD", "4.000,00", "1.500,00", "2026-11-01", "", "comprar aos poucos"],
    ["g02", "Hotel Vitor e Mariana (Drury Plaza)", "hospedagem", "USD", "1.180,00", "", "2026-10-01", "", ""],
    ["g03", "Despacho de malas", "voos", "BRL", "900,00", "900,00", "", "pago", ""],
  ],
  Levar: [
    ["id", "nucleo", "categoria", "moeda", "valor", "base", "notas"],
    ["lv01", "todos", "Alimentação", "USD", "120,00", "por dia por adulto", "crianças metade"],
    ["lv02", "todos", "Compras e extras", "USD", "600,00", "total da viagem", ""],
    ["lv03", "gabi", "Cadeirinha do Lucas", "USD", "80,00", "aluguel no aeroporto", ""],
  ],
  Decisoes: [
    ["id", "ordem", "pergunta", "detalhe", "opcoes", "status", "encerra_em"],
    ["d01", "1", "Dia 17: Islands of Adventure ou Epic Universe?", "o dia 17/01 é Universal — falta escolher o parque", "Islands of Adventure|Epic Universe", "", "2026-12-01"],
    ["d02", "2", "Jantar da última noite (23/01)?", "", "Churrasco na casa|Disney Springs", "fechada", ""],
  ],
  Atracoes: [
    ["id", "parque_code", "ordem", "nome", "tipo", "altura_min_cm", "descricao", "video_url"],
    ["at01", "AK", "1", "Kilimanjaro Safaris", "passeio", "", "Safári de caminhão aberto pela savana, com bicho de verdade.", ""],
    ["at02", "AK", "2", "Avatar Flight of Passage", "simulador", "112", "Voo nas costas de um banshee por Pandora.", ""],
    ["at03", "AK", "3", "Expedition Everest", "montanha-russa", "112", "Montanha-russa pelo Himalaia, com um trecho de ré no escuro.", ""],
    ["at04", "AK", "4", "Na'vi River Journey", "dark ride", "", "Barquinho calmo pela floresta que brilha no escuro.", ""],
    ["at05", "EP", "1", "Frozen Ever After", "dark ride", "", "Barco por Arendelle com a Elsa cantando.", ""],
    ["at06", "EP", "2", "Guardians of the Galaxy: Cosmic Rewind", "montanha-russa", "107", "Montanha-russa no escuro que gira de lado, com trilha sonora.", ""],
    ["at07", "EP", "3", "Remy's Ratatouille Adventure", "dark ride", "", "Você do tamanho de um rato correndo pela cozinha.", ""],
  ],
  // Plano das crianças: só linhas com visivel_site = sim chegam aqui (ver CLAUDE.md)
  PlanoCriancas: [
    ["id", "roteiro_id", "ordem", "hora_inicio", "hora_fim", "bloco", "tipo", "plano", "titulo", "quem", "local", "atracao_id", "detalhe", "video_url", "visivel_site", "status"],
    ["pc001", "r03", "1", "07:15", "08:00", "Manhã", "todos", "", "Sair do Kidani", "todos", "Kidani Village", "", "van até o Animal Kingdom, 10 minutos", "", "sim", "fechado"],
    ["pc002", "r03", "2", "08:00", "09:00", "Manhã", "todos", "", "Kilimanjaro Safaris", "todos", "África", "at01", "primeira coisa do dia, com os bichos acordados", "", "sim", "fechado"],
    ["pc003", "r03", "3", "09:10", "10:20", "Manhã", "adultos", "", "Avatar Flight of Passage", "Murilo, Gabi, Vitor e Mariana", "Pandora", "at02", "Rider Switch: Joana e Gustavo vão na segunda rodada", "", "sim", "fechado"],
    ["pc004", "r03", "4", "09:10", "10:20", "Manhã", "criancas", "A", "Na'vi River Journey", "Joana e Gustavo com Olívia, Bernardo e Lucas", "Pandora", "at04", "barquinho calmo, todo mundo entra", "", "sim", "fechado"],
    ["pc005", "r03", "5", "09:10", "10:20", "Manhã", "criancas", "B", "Parquinho The Boneyard", "Joana e Gustavo com Olívia, Bernardo e Lucas", "DinoLand", "", "se a fila do barco passar de 40 minutos", "", "sim", "fechado"],
    ["pc006", "r03", "6", "10:35", "12:00", "Brunch", "todos", "", "Brunch no Tusker House", "todos", "África", "", "Mickey e Donald de safári passam na mesa", "", "sim", "fechado"],
    ["pc007", "r03", "7", "12:15", "13:30", "Tarde", "adultos", "", "Expedition Everest", "Murilo, Vitor e Mariana", "Ásia", "at03", "", "", "sim", "a confirmar"],
    ["pc008", "r03", "8", "12:15", "13:30", "Tarde", "criancas", "", "Soneca no carrinho", "Joana e Gabi com Olívia, Bernardo e Lucas", "trilha Maharajah", "", "sombra e tigres; o Bernardo dorme nesse horário", "", "sim", "fechado"],
    ["pc009", "r03", "9", "14:45", "", "Tarde", "todos", "", "Voltar pro Kidani", "todos", "", "", "piscina e descanso até o jantar", "", "sim", "fechado"],
    ["pc010", "r03", "10", "", "", "Reserva", "todos", "D", "Se o dia desandar", "todos", "Kidani Village", "", "voltar mais cedo e ver os bichos da varanda", "", "sim", "fechado"],
    ["pc011", "r05", "1", "08:00", "08:30", "Manhã", "todos", "", "Monotrilho até o EPCOT", "todos", "Polynesian", "", "", "", "sim", "fechado"],
    ["pc012", "r05", "2", "08:30", "09:30", "Manhã", "todos", "", "Frozen Ever After", "todos", "Noruega", "at05", "direto pra lá no Early Entry", "", "sim", "fechado"],
    ["pc013", "r05", "3", "09:45", "11:00", "Manhã", "adultos", "", "Cosmic Rewind", "Murilo, Joana, Vitor e Mariana", "World Discovery", "at06", "", "", "sim", "fechado"],
    ["pc014", "r05", "4", "09:45", "11:00", "Manhã", "criancas", "", "Remy's Ratatouille Adventure", "Gabi e Gustavo com Olívia, Bernardo e Lucas", "França", "at07", "", "", "sim", "fechado"],
    ["pc015", "r05", "5", "19:00", "21:00", "Noite", "todos", "", "Jantar de aniversário no Le Cellier", "todos", "Canadá", "", "", "", "sim", "fechado"],
  ],
  Magia: [
    ["id", "ordem", "tema", "texto"],
    ["mg1", "1", "castelo", "O Castelo da Cinderela tem 57 metros de altura — e nenhum tijolo: é fibra de vidro sobre uma estrutura de aço."],
    ["mg2", "2", "epcot", "A esfera do EPCOT tem 11.324 painéis de alumínio — e nenhum deles é igual ao outro."],
    ["mg3", "3", "savana", "Da janela do Kidani Village dá pra ver girafas, zebras e gnus tomando café antes de você."],
    ["mg4", "4", "monotrilho", "O monotrilho do Polynesian passa DENTRO do hotel vizinho, o Contemporary, desde 1971."],
    ["mg5", "5", "fogos", "Os fogos do Magic Kingdom acontecem todas as noites do ano — chova ou faça frio."],
    ["mg6", "6", "epic", "O Epic Universe é o primeiro parque novo de Orlando em 26 anos — e a gente vai no ano seguinte à estreia."],
  ],
};

async function main() {
  const result = await runSync("seed-dev", async (aba) => {
    const values = FIXTURE[aba];
    if (!values) throw new AbaNaoEncontrada(`fixture sem a aba ${aba}`);
    return values;
  });
  if (!result.ok) {
    console.error("seed falhou:", JSON.stringify(result.abas.filter((a) => a.status === "erro")));
    process.exitCode = 1;
  }
}

main().finally(() => db.$disconnect());
