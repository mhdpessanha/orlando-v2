// Rede de segurança do Orlando 2027: o site abre no celular mesmo sem sinal no
// parque (ou com o Mac Mini fora do ar). Só leitura — votos, notas e compras
// continuam precisando de conexão.
//
// - Páginas: rede primeiro; se não responder em 4 s (ou vier erro 5xx), entra a
//   última cópia salva, marcada com data-salvo-em no <html> (o aviso da tela lê).
// - "Aquecer": com conexão, o app manda a lista das páginas que importam na
//   viagem e o worker salva todas, com os arquivos e as imagens que elas usam —
//   inclusive as que a pessoa nunca abriu.
// - Home do dia: a home muda a cada dia. Sem conexão, se a cópia de "/" é de
//   outro dia, entra a de hoje salva no aquecimento ("/?dia=AAAA-MM-DD").
// - /login apaga tudo (LoginForm): sem sessão, nada fica guardado no aparelho.
//
// JS puro, sem build: este arquivo é servido como está em /sw.js.

const VERSAO = "v1";
const PAGINAS = `orlando-paginas-${VERSAO}`;
const ARQUIVOS = `orlando-arquivos-${VERSAO}`;
const META = `orlando-meta-${VERSAO}`;
const CHAVE_META = "/__offline/meta";

const PRAZO_PAGINA = 4000; // ms esperando a rede antes de usar a cópia salva
const PRAZO_RSC = 8000; // navegação interna do Next: estourou, vira navegação comum
const INTERVALO_AQUECER = 2 * 3600 * 1000; // refaz a cópia de tudo a cada 2 h de uso

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const atuais = [PAGINAS, ARQUIVOS, META];
      for (const nome of await caches.keys()) {
        if (nome.startsWith("orlando-") && !atuais.includes(nome)) await caches.delete(nome);
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    event.respondWith(navegar(event, url));
  } else if (url.pathname.startsWith("/_next/static/") || ehImagem(url)) {
    event.respondWith(arquivo(req));
  } else if (req.headers.get("RSC") === "1" || url.searchParams.has("_rsc")) {
    // Sem resposta, o Next cai sozinho pra navegação comum — que tem cópia salva.
    event.respondWith(comPrazo(fetch(req), PRAZO_RSC).catch(() => Response.error()));
  }
});

self.addEventListener("message", (event) => {
  const msg = event.data || {};
  if (msg.tipo === "aquecer") {
    event.waitUntil(aquecer(msg.paginas || [], !!msg.forcar));
  } else if (msg.tipo === "status" && event.ports[0]) {
    event.waitUntil(status().then((s) => event.ports[0].postMessage(s)));
  } else if (msg.tipo === "limpar") {
    event.waitUntil(limparTudo());
  }
});

// ── páginas ──

async function navegar(event, url) {
  const chave = url.pathname + url.search;
  const rede = fetch(event.request).then((res) => {
    if (salvavel(url, res)) event.waitUntil(salvarPagina(chave, res.clone()).catch(() => {}));
    return res;
  });
  let res = null;
  try {
    res = await comPrazo(rede, PRAZO_PAGINA);
  } catch {
    // rede lenta: se a resposta ainda chegar, fica salva pra próxima
    event.waitUntil(rede.catch(() => {}));
  }
  // 5xx = Mini ou tunnel fora do ar (a Cloudflare responde 502/530 na hora)
  if (res && res.status < 500) return res;
  const salva = await paginaSalva(chave);
  return salva || res || semCopia();
}

function salvavel(url, res) {
  return (
    res.ok &&
    res.type === "basic" &&
    !res.redirected &&
    (res.headers.get("content-type") || "").includes("text/html") &&
    url.pathname !== "/login" &&
    !url.pathname.startsWith("/api/") &&
    !url.searchParams.has("simular") // prévia do admin não é página de verdade
  );
}

async function salvarPagina(chave, res, extras) {
  const corpo = await res.blob();
  const headers = new Headers({ "content-type": res.headers.get("content-type") || "text/html; charset=utf-8" });
  headers.set("x-salvo-em", String(Date.now()));
  for (const [k, v] of Object.entries(extras || {})) headers.set(k, v);
  const cache = await caches.open(PAGINAS);
  await cache.put(chave, new Response(corpo, { status: 200, headers }));
}

async function paginaSalva(chave) {
  const cache = await caches.open(PAGINAS);
  if (chave === "/") {
    const hoje = dataOrlando(Date.now());
    const home = await cache.match("/");
    const doDia = home && dataOrlando(Number(home.headers.get("x-salvo-em"))) === hoje;
    if (!doDia && (await cache.match(`/?dia=${hoje}`))) return Response.redirect(`/?dia=${hoje}`, 302);
  }
  const res = await cache.match(chave);
  if (!res) return null;
  // endereço que só redireciona (ex.: /roteiro/criancas → o dia de hoje)
  const destino = res.headers.get("x-redireciona");
  if (destino) return Response.redirect(destino, 302);
  const html = await res.text();
  const salvoEm = res.headers.get("x-salvo-em") || "";
  return new Response(html.replace("<html", `<html data-salvo-em="${salvoEm}"`), {
    status: 200,
    headers: { "content-type": res.headers.get("content-type") || "text/html; charset=utf-8" },
  });
}

// Data de Orlando (AAAA-MM-DD) — a mesma conta do agoraOrlando() do site.
function dataOrlando(ms) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(ms));
}

function semCopia() {
  const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Orlando 2027</title>
<style>
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;
background:linear-gradient(180deg,#070b26,#101641 55%,#1d1550);color:#f3f1ff;
font-family:system-ui,-apple-system,sans-serif;text-align:center}
main{max-width:300px;padding:24px}h1{font-size:22px;margin:0 0 10px;color:#ffd97a}
p{font-size:14px;line-height:1.5;color:#a5a3c8;margin:0 0 22px}
a,button{display:block;width:100%;box-sizing:border-box;margin-top:10px;padding:13px;border-radius:14px;
font:inherit;font-size:14px;font-weight:700;text-decoration:none;cursor:pointer}
button{border:0;background:#f6c453;color:#2a1c05}
a{border:1px solid rgba(255,255,255,.13);background:rgba(255,255,255,.06);color:#f3f1ff}
</style></head><body><main>
<h1>Sem conexão</h1>
<p>Esta página ainda não foi salva neste aparelho. As outras continuam abrindo.</p>
<button onclick="location.reload()">Tentar de novo</button>
<a href="/">Início</a><a href="/roteiro">Roteiro</a>
</main></body></html>`;
  return new Response(html, { status: 503, headers: { "content-type": "text/html; charset=utf-8" } });
}

// ── arquivos e imagens ──

// Caricaturas e fotos das atrações (só logado; ficam neste aparelho)
function ehImagem(url) {
  return (
    url.pathname.startsWith("/api/avatar/") ||
    /^\/api\/atracoes\/[^/]+\/foto$/.test(url.pathname)
  );
}

// Cópia salva primeiro. /_next/static tem hash no nome e as imagens levam ?v=
// na URL, então o que está salvo não fica velho.
async function arquivo(req) {
  const cache = await caches.open(ARQUIVOS);
  const salvo = await cache.match(req.url);
  if (salvo) return salvo;
  const res = await fetch(req);
  if (res.ok && res.type === "basic" && !res.redirected) cache.put(req.url, res.clone()).catch(() => {});
  return res;
}

// ── aquecer: salvar de antemão as páginas da viagem ──

let aquecendo = false;

async function lerMeta() {
  const res = await (await caches.open(META)).match(CHAVE_META);
  return res ? res.json() : {};
}

async function gravarMeta(meta) {
  await (await caches.open(META)).put(CHAVE_META, new Response(JSON.stringify(meta)));
}

async function aquecer(paginas, forcar) {
  if (aquecendo || paginas.length === 0) return;
  const lista = paginas.map((p) => p.url).join("|");
  const meta = await lerMeta();
  // a lista muda quando vira o dia (entra a home do dia novo) ou o roteiro muda
  if (!forcar && meta.lista === lista && Date.now() - (meta.em || 0) < INTERVALO_AQUECER) return;

  aquecendo = true;
  try {
    const cache = await caches.open(PAGINAS);
    // de 3 em 3, na ordem de prioridade da lista, pra não pesar no Mini
    for (let i = 0; i < paginas.length; i += 3) {
      const sessao = await Promise.all(paginas.slice(i, i + 3).map((p) => aquecerPagina(cache, p, forcar)));
      if (sessao.includes(false)) return; // sem sessão ou site fora do ar: tenta na próxima
    }
    await limparSobras(paginas);
    await gravarMeta({ lista, em: Date.now() });
  } catch {
    // caiu a conexão no meio: o que já foi salvo fica; tenta de novo depois
  } finally {
    aquecendo = false;
    const s = await status();
    for (const c of await self.clients.matchAll()) c.postMessage({ tipo: "aquecido", ...s });
  }
}

// Salva uma página e o que ela usa. Devolve false quando não adianta continuar.
async function aquecerPagina(cache, p, forcar) {
  // Cópia ainda fresca (aquecimento anterior interrompido — o navegador pode matar
  // o worker no meio — ou página que a pessoa acabou de abrir): não busca de novo.
  const atual = await cache.match(p.url);
  if (!forcar && atual && Date.now() - Number(atual.headers.get("x-salvo-em")) < INTERVALO_AQUECER) return true;

  const res = await fetch(p.url, { credentials: "same-origin", redirect: "follow", cache: "no-store" });
  const final = new URL(res.url);
  if (final.pathname === "/login" || res.status >= 500) return false;
  if (!res.ok || !(res.headers.get("content-type") || "").includes("text/html")) return true;
  const html = await res.clone().text();
  // primeiro os arquivos, depois a página: se parar no meio, a página não fica
  // marcada como salva sem o que ela precisa pra abrir
  await baixar(referencias(html, p.imagens !== false));
  const chave = final.pathname + final.search;
  await salvarPagina(chave, res);
  if (chave !== p.url) {
    // endereço que só redireciona: guarda pra onde ele leva
    await salvarPagina(p.url, new Response("", { headers: { "content-type": "text/html" } }), {
      "x-redireciona": chave,
    });
  }
  return true;
}

// Arquivos que uma página usa: JS, CSS e fontes do build e (se pedido) as imagens.
function referencias(html, comImagens) {
  const urls = new Set();
  const texto = html.replace(/&amp;/g, "&");
  for (const m of texto.matchAll(/\/_next\/static\/[^"'\\\s<>]+/g)) urls.add(m[0]);
  // dentro do payload do Next os chunks aparecem sem o /_next/ na frente
  // (sem lookbehind na regex: o Safari de iPhone mais antigo não aceita)
  for (const m of texto.matchAll(/(^|[^\w/])(static\/(?:chunks|css|media)\/[^"'\\\s<>]+)/g)) {
    urls.add(`/_next/${m[2]}`);
  }
  if (comImagens) {
    for (const m of texto.matchAll(/\/api\/(?:avatar\/[^"'\\\s<>]+|atracoes\/[^"'\\\s<>/]+\/foto[^"'\\\s<>]*)/g)) {
      urls.add(m[0]);
    }
  }
  return urls;
}

async function baixar(urls) {
  const cache = await caches.open(ARQUIVOS);
  const fila = [];
  for (const u of urls) {
    if (!(await cache.match(u))) fila.push(u);
  }
  // de 4 em 4, pra não pesar no Mini
  for (let i = 0; i < fila.length; i += 4) {
    await Promise.all(
      fila.slice(i, i + 4).map(async (u) => {
        try {
          const res = await fetch(u, { credentials: "same-origin" });
          if (res.ok && res.type === "basic" && !res.redirected) await cache.put(u, res);
        } catch {
          // um arquivo a menos não derruba o resto
        }
      }),
    );
  }
}

// Depois de um aquecimento completo: some com a home de dias que já passaram e
// com os arquivos que nenhuma página salva usa mais (build antigo, foto trocada).
async function limparSobras(paginas) {
  const cache = await caches.open(PAGINAS);
  const naLista = new Set(paginas.map((p) => p.url));
  const usados = new Set();
  for (const req of await cache.keys()) {
    const url = new URL(req.url);
    if (url.pathname === "/" && url.searchParams.has("dia") && !naLista.has(url.pathname + url.search)) {
      await cache.delete(req);
      continue;
    }
    const res = await cache.match(req);
    if (!res) continue;
    for (const u of referencias(await res.text(), true)) usados.add(new URL(u, self.location.origin).href);
  }
  const arquivos = await caches.open(ARQUIVOS);
  for (const req of await arquivos.keys()) {
    if (!usados.has(req.url)) await arquivos.delete(req);
  }
}

async function status() {
  const [meta, chaves] = await Promise.all([lerMeta(), (await caches.open(PAGINAS)).keys()]);
  return { paginas: chaves.length, salvoEm: meta.em || null };
}

async function limparTudo() {
  for (const nome of await caches.keys()) {
    if (nome.startsWith("orlando-")) await caches.delete(nome);
  }
}

function comPrazo(promessa, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("prazo")), ms);
    promessa.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (e) => {
        clearTimeout(t);
        reject(e);
      },
    );
  });
}
