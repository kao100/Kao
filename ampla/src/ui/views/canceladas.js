/**
 * NOTAS CANCELADAS — a tela de indicar, em um toque.
 *
 * "Seria interessante incluir alguma aba em relação às notas fiscais
 *  canceladas, onde a gente consiga tratar dentro do aplicativo essas notas, e
 *  de forma bem fácil e simples a gente consiga indicar quais foram canceladas
 *  e automaticamente seja feito o cálculo do relatório de comissão novamente
 *  correto, de acordo com as notas fiscais que estão válidas."
 *
 * A tela tem três partes, nesta ordem, porque é a ordem da conversa:
 *
 *   1. AS QUE SUMIRAM DO ÚLTIMO RELATÓRIO — a fila de decisão. É aqui que a
 *      nota cancelada no sistema dela aparece sozinha, sem ela procurar nada;
 *   2. MARCAR PELO NÚMERO — quando ela já sabe qual é. Digita o número, vê a
 *      nota com cliente e valor, confirma;
 *   3. AS CANCELADAS — o histórico, com quem cancelou e o desfazer.
 *
 * E no topo, a conta que ela foi procurar e não achou: faturamento válido do mês
 * ao lado do cancelado. O recálculo não é um botão: faturamento e comissão
 * sempre leram `valeParaFaturamento`, então a marca JÁ é o recálculo. O que
 * faltava era poder pôr a marca.
 */

import { h } from '../../core/dom.js';
import { navigate, refresh } from '../../core/router.js';
import * as canceladas from '../../logic/canceladas.js';
import * as commission from '../../logic/commission.js';
import { definirTitulo, atualizarAlertas } from '../shell.js';
import { kpi, card, secao, botao, aviso, vazio, item, selo, chips } from '../components/ui.js';
import { confirmar, abrirFolha, fechar } from '../components/sheet.js';
import { ok, erro } from '../components/toast.js';
import { money, formatDate, monthLabel } from '../../core/format.js';

/* o que ela digitou na busca sobrevive ao re-render da tela */
let BUSCA = '';

/* "1 nota(s)" é o app economizando no lugar errado: ela lê isso toda vez */
const notas = (n) => `${n} ${n === 1 ? 'nota' : 'notas'}`;

export async function telaCanceladas({ query }) {
  /* o mês vem do painel: ele escolhe o mês que tem coisa, não o de hoje */
  const p = await canceladas.painel({ mes: query.m || null });
  const com = await commission.calcular(p.mes).catch(() => null);
  definirTitulo('Notas canceladas', monthLabel(p.mes));

  return h('div.empilha', { style: { gap: '14px' } },
    seletorDeMes(p, p.mes),
    cartaoDoMes(p, com),
    filaDeSumidas(p),
    buscaPorNumero(),
    listaDeCanceladas(p, p.mes),
    comoFunciona(),
  );
}

function seletorDeMes(p, mes) {
  const meses = p.meses.slice(0, 12);
  if (meses.length < 2) return null;
  return chips(meses.map((l) => ({ id: l.mes, label: monthLabel(l.mes) })), mes,
    (id) => navigate(`/canceladas?m=${id}`));
}

/**
 * O NÚMERO QUE ELA FOI PROCURAR.
 *
 * "O faturamento saiu o mesmo. Não teve nenhuma alteração, sendo que deveria."
 *
 * Então os dois números ficam lado a lado: o que está valendo e o que saiu. E a
 * comissão do mês embaixo, dita como ela é — calculada só sobre o válido.
 */
function cartaoDoMes(p, com) {
  const l = p.doMes;
  if (!l) {
    return aviso(p.meses.length
      ? 'Nenhuma nota neste mês.'
      : 'Nenhuma nota importada ainda. Mande o relatório de notas fiscais e esta tela passa a '
        + 'avisar sozinha quando uma nota que estava na base deixar de vir no arquivo.', 'info');
  }
  return h('div.empilha', { style: { gap: '10px' } },
    h('div.grade.grade--2',
      kpi({
        label: 'Faturamento válido',
        valor: money(l.valido),
        nota: notas(l.notasValidas),
        icone: '✅',
      }),
      kpi({
        label: 'Fora por cancelamento',
        valor: money(l.cancelado),
        nota: l.notasCanceladas
          ? `${notas(l.notasCanceladas)} ${l.notasCanceladas === 1 ? 'cancelada' : 'canceladas'}`
          : 'nenhuma',
        cor: l.cancelado ? 'var(--vermelho)' : null,
        icone: '🚫',
      })),
    com && aviso(`A comissão de ${monthLabel(l.mes)} está calculada só sobre as notas válidas: `
      + `${money(com.total ?? 0)} sobre ${money(com.faturamentoAtribuido ?? 0)} `
      + 'atribuído. Marcar uma nota como cancelada aqui muda este número na hora — não precisa '
      + 'reimportar nada.', 'info',
    botao('Ver a comissão', { pequeno: true, onClick: () => navigate(`/comissoes?m=${l.mes}`) })),
  );
}

/**
 * A FILA DE DECISÃO.
 *
 * Cada linha traz o que é preciso para decidir sem abrir outra tela: número,
 * data, cliente, vendedor e valor. E o período do arquivo que não a trouxe,
 * porque "sumiu" sem "sumiu de onde" não dá para julgar.
 */
function filaDeSumidas(p) {
  if (!p.sumidas.length) return null;
  const total = p.sumidas.reduce((a, n) => a + n.valor, 0);

  return secao('Sumiram do último relatório',
    /* com uma nota só, o botão da linha já faz isso: dois botões iguais na tela
       são uma escolha a mais, não a menos */
    p.sumidas.length > 1 && botao(`Foram todas canceladas (${p.sumidas.length})`, {
      tipo: 'perigo',
      pequeno: true,
      onClick: () => cancelarTodas(p.sumidas),
    }),
    /**
     * MUITA NOTA SUMINDO DE UMA VEZ NÃO É MUITO CANCELAMENTO.
     *
     * É sinal de arquivo exportado com filtro. Oferecer "cancelar todas" sem
     * dizer isso seria o app ajudando ela a apagar meio mês de faturamento com
     * um toque — e o erro só apareceria semanas depois, num número estranho.
     */
    p.pareceArquivoFiltrado && aviso(`Atenção: são ${p.pareceArquivoFiltrado.quantidade} de `
      + `${p.pareceArquivoFiltrado.de} notas do período (${Math.round(p.pareceArquivoFiltrado.percentual)}%). `
      + 'Cancelamento em massa é raro; arquivo exportado com filtro (de vendedor, de situação) ou '
      + 'com período mais curto é comum. Confira o arquivo antes de marcar todas.', 'atencao'),

    aviso(`${notas(p.sumidas.length)} somando ${money(total)} ${p.sumidas.length === 1 ? 'estava' : 'estavam'} `
      + 'na base e não vieram no último relatório de notas. Enquanto você não disser, '
      + `${p.sumidas.length === 1 ? 'ela CONTINUA' : 'elas CONTINUAM'} contando no faturamento e na `
      + 'comissão — o app não cancela por dedução.', 'atencao'),

    ...p.sumidas.map((n) => item({
      status: 'atencao',
      titulo: `NF ${n.numero || '—'}${n.serie ? `/${n.serie}` : ''} · ${n.clienteNome || 'sem cliente'}`,
      sub: [
        h('span', `${formatDate(n.dataEmissao)}${n.vendedorNome ? ` · ${n.vendedorNome}` : ' · sem vendedor'}`),
        n.sumiuDoRelatorio?.de && h('span.mini.muted',
          ` · faltou no arquivo de ${formatDate(n.sumiuDoRelatorio.de)} a ${formatDate(n.sumiuDoRelatorio.ate)}`),
        p.varias && n.empresaNome && h('span.mini.muted', ` · ${n.empresaNome}`),
      ].filter(Boolean),
      valor: n.valor,
      acoes: h('div.linha', { style: { gap: '6px' } },
        botao('Foi cancelada', { pequeno: true, tipo: 'perigo', onClick: () => cancelarUma(n) }),
        botao('Não foi', { pequeno: true, onClick: () => descartar(n) })),
    })),
  );
}

/**
 * O CAMINHO CURTO: ela sabe o número.
 *
 * Esta é a parte que ela pediu como "bem fácil e simples". Sem filtro de
 * período, sem navegar: digita o número da nota, aparece a nota, um toque.
 */
function buscaPorNumero() {
  const entrada = h('input.campo', {
    type: 'search',
    placeholder: 'Número da nota, do pedido, ou nome do cliente',
    value: BUSCA,
    onInput: (e) => { BUSCA = e.target.value; },
    onKeyDown: (e) => { if (e.key === 'Enter') buscar(); },
  });
  const resultado = h('div.empilha', { style: { gap: '6px' } });

  async function buscar() {
    const achados = await canceladas.procurar(BUSCA);
    if (!BUSCA.trim()) { resultado.replaceChildren(); return; }
    if (!achados.length) {
      resultado.replaceChildren(h('p.mini.muted', 'Nenhuma nota com esse número ou cliente.'));
      return;
    }
    resultado.replaceChildren(...achados.map((n) => item({
      status: n.status === 'cancelada' ? 'ruim' : 'ok',
      titulo: `NF ${n.numero || '—'} · ${n.clienteNome || 'sem cliente'}`,
      sub: `${formatDate(n.dataEmissao)}${n.vendedorNome ? ` · ${n.vendedorNome}` : ''}`
        + (n.status === 'cancelada' ? ` · cancelada (${n.quem.texto})` : ''),
      valor: n.valor,
      acoes: n.status === 'cancelada'
        ? (n.quem.quem === 'manual'
          ? botao('Não estava cancelada', { pequeno: true, onClick: () => reativar(n) })
          : selo('do arquivo', 'neutro'))
        : botao('Marcar cancelada', { pequeno: true, tipo: 'perigo', onClick: () => cancelarUma(n) }),
    })));
  }

  if (BUSCA.trim()) buscar();

  return card('Marcar uma nota pelo número',
    botao('Buscar', { pequeno: true, tipo: 'primario', onClick: buscar }),
    h('p.pequeno.muted', { style: { marginBottom: '8px' } },
      'Cancelou uma nota no seu sistema e já sabe o número? Digite aqui — não precisa esperar o '
      + 'próximo relatório.'),
    entrada,
    resultado);
}

function listaDeCanceladas(p, mes) {
  const doMes = p.canceladas.filter((n) => n.mes === mes);
  if (!p.canceladas.length) {
    return secao('Canceladas', null,
      vazio('🚫', 'Nenhuma nota cancelada',
        'Quando você marcar uma nota aqui — ou quando o relatório vier com situação cancelada — '
        + 'ela aparece nesta lista com o valor, e dá para desfazer.'));
  }
  return secao(`Canceladas em ${monthLabel(mes)}`,
    p.canceladas.length > doMes.length
      ? h('span.mini.muted', `${p.canceladas.length} no total`)
      : null,
    !doMes.length && h('p.mini.muted', 'Nenhuma neste mês.'),
    ...doMes.map((n) => item({
      status: 'ruim',
      titulo: `NF ${n.numero || '—'} · ${n.clienteNome || 'sem cliente'}`,
      sub: [
        h('span', `${formatDate(n.dataEmissao)}${n.vendedorNome ? ` · ${n.vendedorNome}` : ''}`),
        h('span.mini.muted', ` · ${n.quem.texto}`),
        n.canceladaMotivo && h('span.mini.muted', ` · ${n.canceladaMotivo}`),
      ].filter(Boolean),
      valor: n.valor,
      /**
       * Só desfaz o que ela marcou. O que o arquivo cancelou volta na próxima
       * importação de qualquer jeito — deixar ela desfazer para ver voltar
       * sozinho seria um botão que mente.
       */
      acoes: n.quem.quem === 'manual'
        ? botao('Não estava cancelada', { pequeno: true, onClick: () => reativar(n) })
        : selo(n.quem.quem === 'sefaz' ? 'evento NF-e' : 'do arquivo', 'neutro'),
    })),
  );
}

function comoFunciona() {
  return card('Por que uma nota cancelada não saía sozinha',
    null,
    h('p.pequeno.muted',
      'Quando você reenvia o relatório de notas, cada linha do arquivo atualiza a nota de mesmo '
      + 'número. A nota que o arquivo NÃO traz não era tocada: ficava na base, autorizada, '
      + 'somando. Era por isso que reenviar o relatório depois de cancelar não mudava o '
      + 'faturamento.'),
    h('p.pequeno.muted', { style: { marginTop: '8px' } },
      'Agora toda importação de notas compara: o que estava na base dentro do período do arquivo '
      + 'e não veio nele aparece aqui, para você dizer. O app não cancela por dedução, porque '
      + 'uma nota também pode faltar num arquivo por filtro de exportação — e apagar faturamento '
      + 'por engano é pior do que perguntar.'),
    h('p.pequeno.muted', { style: { marginTop: '8px' } },
      'Nota cancelada não é apagada: ela continua aqui com o valor, fora do faturamento e fora '
      + 'da comissão, e dá para desfazer.'));
}

/* ------------------------------------------------------------------- ações */

async function cancelarUma(n) {
  const certo = await confirmar({
    titulo: `Cancelar a NF ${n.numero}?`,
    texto: `${money(n.valor)} de ${n.clienteNome || 'cliente não informado'}, de `
      + `${formatDate(n.dataEmissao)}${n.vendedorNome ? `, vendida por ${n.vendedorNome}` : ''}. `
      + 'Ela sai do faturamento, do ranking do vendedor e da comissão do mês na hora. '
      + 'Continua visível na lista de canceladas, e dá para desfazer.',
    confirmar: 'Sim, foi cancelada',
    perigo: true,
  });
  if (!certo) return;
  try {
    const r = await canceladas.cancelarMuitas([n.id], 'marcada na tela de notas canceladas');
    ok(`NF ${n.numero} cancelada — ${money(r.valor)} fora do faturamento e da comissão.`);
    await atualizarAlertas();
    refresh();
  } catch (e) { erro(e.message); }
}

async function cancelarTodas(lista) {
  const total = lista.reduce((a, n) => a + n.valor, 0);
  const certo = await confirmar({
    titulo: lista.length === 1 ? `Cancelar a NF ${lista[0].numero}?` : `Cancelar ${lista.length} notas?`,
    texto: `${lista.length === 1 ? 'Sai' : 'Somam'} ${money(total)} e ${lista.length === 1 ? 'sai' : 'saem'} do faturamento e da comissão na hora. Faça isso só se o `
      + 'arquivo que você acabou de mandar cobria o período inteiro e sem filtro — se ele vinha '
      + 'filtrado, estas notas são boas. Dá para desfazer uma por uma depois.',
    confirmar: lista.length === 1 ? 'Sim, foi cancelada' : `Sim, cancelar as ${lista.length}`,
    perigo: true,
  });
  if (!certo) return;
  try {
    const r = await canceladas.cancelarMuitas(lista.map((n) => n.id),
      'marcadas em lote na tela de notas canceladas');
    ok(`${notas(r.quantidade)} ${r.quantidade === 1 ? 'cancelada' : 'canceladas'} — ${money(r.valor)} fora do faturamento.`);
    await atualizarAlertas();
    refresh();
  } catch (e) { erro(e.message); }
}

async function descartar(n) {
  try {
    await canceladas.naoFoiCancelada([n.id], 'ela disse que não foi cancelamento');
    ok(`NF ${n.numero} continua valendo.`);
    refresh();
  } catch (e) { erro(e.message); }
}

async function reativar(n) {
  const certo = await confirmar({
    titulo: `A NF ${n.numero} não estava cancelada?`,
    texto: `Ela volta a contar ${money(n.valor)} no faturamento, no ranking e na comissão de `
      + `${monthLabel(n.mes)}.`,
    confirmar: 'Sim, volta a valer',
  });
  if (!certo) return;
  try {
    await canceladas.reativar(n.id);
    ok(`NF ${n.numero} voltou a valer.`);
    await atualizarAlertas();
    refresh();
  } catch (e) { erro(e.message); }
}
