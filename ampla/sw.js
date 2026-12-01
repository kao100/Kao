/**
 * Service worker: guarda o app (não os dados) para abrir offline.
 * Os dados vivem no IndexedDB do aparelho e nunca passam por aqui.
 */

const CACHE = 'ampla-v84';
const BASE = new URL('./', self.registration.scope).pathname;

const APP_SHELL = [
  '', 'index.html', 'manifest.webmanifest',
  'src/main.js',
  'src/core/dom.js', 'src/core/router.js', 'src/core/format.js', 'src/core/util.js',
  'src/core/db.js', 'src/core/store.js', 'src/core/migrar.js', 'src/core/reiniciar.js',
  'src/core/reparar.js', 'src/core/versao.js',
  'src/core/files/zip.js', 'src/core/files/xlsx.js', 'src/core/files/xlsxw.js',
  'src/core/files/csv.js', 'src/core/files/nfe.js', 'src/core/files/ofx.js', 'src/core/files/read.js',
  'src/core/files/pdf.js',
  'src/data/sources.js', 'src/data/seed.js', 'src/data/perfis.js',
  'src/core/nuvem/drive.js',
  'src/logic/dre.js', 'src/logic/dossie.js', 'src/logic/quotes.js', 'src/logic/diario.js',
  'src/logic/ingest.js', 'src/logic/link.js', 'src/logic/revenue.js', 'src/logic/commission.js',
  'src/logic/canceladas.js',
  'src/logic/abc.js', 'src/logic/routine.js',
  'src/logic/reports.js', 'src/logic/diagnostico.js', 'src/logic/suggest.js', 'src/logic/fotografia.js', 'src/logic/fluxo.js', 'src/logic/filtro.js', 'src/logic/carteira.js',
  'src/logic/margem.js', 'src/logic/comercial.js', 'src/logic/caixa.js', 'src/logic/compras.js', 'src/logic/vendas.js', 'src/logic/rt.js', 'src/logic/backup.js', 'src/logic/nuvem.js',
  'src/ui/shell.js', 'src/ui/nuvem-ui.js',
  'src/ui/components/ui.js', 'src/ui/components/sheet.js', 'src/ui/components/toast.js',
  'src/ui/components/chart.js', 'src/ui/components/table.js', 'src/ui/components/filtro.js',
  'src/ui/components/marca.js', 'src/ui/components/escada.js', 'src/ui/components/nota.js',
  'src/ui/views/comercial.js', 'src/ui/views/produtos.js', 'src/ui/views/comissoes.js',
  'src/ui/views/canceladas.js',
  'src/ui/views/conciliacao.js', 'src/ui/views/arquivos.js', 'src/ui/views/ajustes.js',
  'src/ui/views/fechamento.js', 'src/ui/views/orcamentos.js', 'src/ui/views/diario.js',
  'src/ui/views/clientes.js', 'src/ui/views/margem.js', 'src/ui/views/rt.js',
  'src/ui/views/fluxo.js', 'src/ui/views/dre.js', 'src/ui/views/caixa.js', 'src/ui/views/compras.js',
  'src/ui/views/vendas.js',
  'src/styles/theme.css', 'src/styles/base.css', 'src/styles/components.css',
  'src/styles/views.css', 'src/styles/print.css',
].map((caminho) => BASE + caminho);

/**
 * O CACHE DO NAVEGADOR SERVIA CÓDIGO VELHO POR CIMA DO SERVICE WORKER.
 *
 * Este foi o erro que fez dez rodadas de conserto não chegarem nela.
 *
 * O service worker busca a rede primeiro — mas `fetch()` passa pelo cache HTTP
 * do navegador, e o GitHub Pages manda guardar os arquivos por alguns minutos.
 * Resultado: arquivo NOVO (que nunca esteve no cache) vinha fresco; arquivo
 * ANTIGO, com entrada no cache, vinha velho. O aparelho dela rodava uma MISTURA
 * de versões — `versao.js` novo dizendo "v53" e `ingest.js` velho lendo "Em
 * aberto" como pago.
 *
 * Foi por isso que o número da versão mentiu sem querer: ele era justamente um
 * arquivo novo, e novo sempre chegava.
 *
 * `cache: 'reload'` na instalação e `cache: 'no-cache'` em cada busca obrigam o
 * navegador a conferir com o servidor em vez de servir o que tem guardado. É
 * mais uma viagem de rede por arquivo, e vale cada uma: o app inteiro passa a
 * ser de uma versão só.
 */
self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.allSettled(APP_SHELL.map(
      (url) => cache.add(new Request(url, { cache: 'reload' })),
    ));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const nomes = await caches.keys();
    await Promise.all(nomes.filter((n) => n !== CACHE).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  // rede primeiro para o código do app ficar sempre atualizado; cache é o plano B
  event.respondWith((async () => {
    try {
      // 'no-cache' = sempre conferir com o servidor, nunca aceitar o que o
      // navegador guardou sozinho. Sem isto, metade do app fica numa versão e
      // metade noutra, e nenhum conserto chega inteiro.
      const resposta = await fetch(request, { cache: 'no-cache' });
      if (resposta.ok) {
        const cache = await caches.open(CACHE);
        cache.put(request, resposta.clone());
      }
      return resposta;
    } catch {
      const guardado = await caches.match(request);
      if (guardado) return guardado;
      if (request.mode === 'navigate') {
        const inicio = await caches.match(`${BASE}index.html`);
        if (inicio) return inicio;
      }
      throw new Error('sem rede e sem cache');
    }
  })());
});
