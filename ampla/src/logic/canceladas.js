/**
 * NOTAS CANCELADAS — indicar, e o resto se arruma.
 *
 * "Teve uma nota fiscal que foi cancelada nesse mês, e eu precisava gerar o
 *  relatório de comissões. Reenviei os relatórios pro aplicativo e o
 *  faturamento saiu o mesmo. Não teve nenhuma alteração, sendo que deveria,
 *  porque em um relatório tinha aquela nota fiscal e no outro não teria, porque
 *  ela foi cancelada."
 *
 * ESTA É A FALHA, e ela é do app, não do arquivo dela.
 *
 * A importação de notas é um UPSERT: cada linha do arquivo novo sobrescreve a
 * nota de mesmo número. Nota que o arquivo novo NÃO traz não é tocada — fica
 * exatamente como estava, autorizada, somando. Ou seja: cancelar no GestãoClick
 * e reenviar o relatório não tinha como mudar nada aqui. O número continuava
 * errado e ela não tinha como saber por quê.
 *
 * O relatório de comissão POR PRODUTO já era substituído de verdade (o mês
 * inteiro sai e entra). O de notas não, e por um motivo bom: nota não se apaga.
 * Nota cancelada tem que continuar visível, com o valor dela, para ela poder
 * conferir — e porque uma nota pode sumir de um arquivo por motivo que não é
 * cancelamento (filtro de vendedor, filtro de situação, período mais curto do
 * que ela pensou).
 *
 * ENTÃO O APP NÃO ADIVINHA E NÃO APAGA. Ele compara, e PERGUNTA:
 *
 *   1. toda importação do relatório de notas marca as notas que estavam na base
 *      dentro do período do arquivo e não vieram nele — "sumiu do relatório";
 *   2. esta tela mostra essas notas com número, data, cliente, valor e vendedor;
 *   3. um toque diz "foi cancelada" (ou "não foi"), e aí o faturamento e a
 *      comissão daquele mês já saem sem ela, porque os dois sempre leram
 *      `valeParaFaturamento` — o que faltava era a marca, não o cálculo.
 *
 * A nota marcada continua na base, aparece na lista de canceladas com o valor e
 * dá para desmarcar. Nada se perde.
 */

import * as store from '../core/store.js';
import { cents, sum } from '../core/util.js';
import { monthKey, today } from '../core/format.js';
import { valeParaFaturamento, valorFaturado, empresaDaNota } from './revenue.js';
import { todasAsEmpresas } from './vendas.js';
import { recalcular } from './link.js';

/**
 * Quando a nota sumiu de um arquivo, o app guarda o PERÍODO do arquivo junto.
 * Sem isso a tela só poderia dizer "sumiu", e "sumiu de onde?" é a primeira
 * pergunta de quem vai decidir.
 */
export function sumiu(nf) {
  return !!nf?.sumiuDoRelatorio && nf.status === 'autorizada';
}

function linha(nf, vendedorPorId, empresaPorId) {
  return {
    id: nf.id,
    numero: nf.numero || null,
    serie: nf.serie || null,
    dataEmissao: nf.dataEmissao || null,
    mes: nf.mes || (nf.dataEmissao ? monthKey(nf.dataEmissao) : null),
    clienteNome: nf.clienteNome || null,
    valor: cents(Math.abs(nf.valorTotal ?? nf.valorProdutos ?? 0)),
    vendedorId: nf.vendedorId || null,
    vendedorNome: nf.vendedorId
      ? (vendedorPorId.get(nf.vendedorId) || nf.vendedorNome || null)
      : (nf.vendedorNome || null),
    empresaNome: empresaPorId.get(empresaDaNota(nf)) || null,
    pedidoNumero: nf.pedidoNumero || null,
    origem: nf.origem || null,
    sumiuDoRelatorio: nf.sumiuDoRelatorio || null,
    canceladaPor: nf.canceladaPor || null,
    canceladaEm: nf.canceladaEm || null,
    canceladaMotivo: nf.canceladaMotivo || null,
    justificativaCancelamento: nf.justificativaCancelamento || null,
  };
}

async function contexto() {
  const [nfs, vendedores, empresas] = await Promise.all([
    store.nfs.listar(), store.vendedores.listar(), todasAsEmpresas(),
  ]);
  return {
    nfs,
    vendedorPorId: new Map(vendedores.map((v) => [v.id, v.nome])),
    empresaPorId: new Map(empresas.map((e) => [e.id, e.nome])),
    varias: empresas.length > 1,
  };
}

/**
 * QUEM CANCELOU A NOTA, em palavras dela.
 *
 * Importa porque muda o que ela pode fazer: o que ela marcou, ela desmarca; o
 * que veio do arquivo ou do evento da SEFAZ, só o arquivo desfaz.
 */
export function quemCancelou(nf) {
  if (nf.justificativaCancelamento) return { quem: 'sefaz', texto: 'evento de cancelamento da NF-e' };
  if (nf.canceladaPor === 'manual') return { quem: 'manual', texto: 'você marcou aqui' };
  return { quem: 'arquivo', texto: 'o relatório veio com situação cancelada' };
}

/**
 * O painel da tela.
 *
 * `sumidas` é a fila de decisão; `canceladas` é o histórico do mês; `meses` é a
 * conta que responde "mudou alguma coisa?" — faturamento válido ao lado do
 * cancelado, que é o número que ela foi procurar e não achou.
 */
export async function painel({ mes: pedido = null } = {}) {
  const { nfs, vendedorPorId, empresaPorId, varias } = await contexto();

  const sumidas = nfs.filter(sumiu)
    .map((nf) => linha(nf, vendedorPorId, empresaPorId))
    .sort((a, b) => String(b.dataEmissao).localeCompare(String(a.dataEmissao)));

  const canceladas = nfs.filter((nf) => nf.status === 'cancelada')
    .map((nf) => ({ ...linha(nf, vendedorPorId, empresaPorId), quem: quemCancelou(nf) }))
    .sort((a, b) => String(b.dataEmissao).localeCompare(String(a.dataEmissao)));

  const meses = [...new Set(nfs.map((nf) => nf.mes).filter(Boolean))].sort().reverse()
    .map((m) => {
      const doMes = nfs.filter((nf) => nf.mes === m);
      const validas = doMes.filter(valeParaFaturamento);
      const cans = doMes.filter((nf) => nf.status === 'cancelada');
      return {
        mes: m,
        valido: cents(sum(validas, valorFaturado)),
        notasValidas: validas.length,
        cancelado: cents(sum(cans, (nf) => Math.abs(nf.valorTotal ?? nf.valorProdutos ?? 0))),
        notasCanceladas: cans.length,
        sumidas: doMes.filter(sumiu).length,
      };
    });

  /**
   * O MÊS DA TELA É O MÊS ONDE TEM COISA, não o de hoje.
   *
   * Dia 1º de dezembro, o mês de hoje está vazio: ela abriria a tela, veria
   * "ainda não há nota neste mês" e a nota de novembro que acabou de marcar não
   * apareceria em lugar nenhum. O padrão é o mês da nota mais recente da fila
   * e, sem fila, o último mês com nota.
   */
  const comNota = new Set(meses.map((l) => l.mes));
  const mes = (pedido && comNota.has(pedido) ? pedido : null)
    || sumidas.find((n) => n.mes)?.mes
    || meses[0]?.mes
    || pedido
    || monthKey(today());

  return {
    mes,
    varias,
    sumidas,
    canceladas,
    meses,
    doMes: meses.find((l) => l.mes === mes) || null,
    /**
     * Muita nota sumindo de uma vez não é notícia de muito cancelamento: é
     * sinal de arquivo filtrado. Dizer isso é mais útil do que oferecer um
     * botão que cancelaria quarenta notas boas de uma vez.
     */
    pareceArquivoFiltrado: avaliarFila(sumidas, nfs),
  };
}

function avaliarFila(sumidas, nfs) {
  if (sumidas.length < 5) return null;
  const janela = sumidas[0]?.sumiuDoRelatorio;
  if (!janela?.de) return null;
  const naJanela = nfs.filter((nf) => nf.dataEmissao >= janela.de && nf.dataEmissao <= janela.ate
    && nf.origem === 'relatorio');
  if (!naJanela.length) return null;
  const fatia = sumidas.length / naJanela.length;
  if (fatia < 0.25) return null;
  return {
    quantidade: sumidas.length,
    de: naJanela.length,
    percentual: fatia * 100,
  };
}

/** A nota some do arquivo e ela diz que não foi cancelamento: a marca sai. */
export async function naoFoiCancelada(ids, motivo = null) {
  const alvo = Array.isArray(ids) ? ids : [ids];
  const notas = (await Promise.all(alvo.map((id) => store.nfs.obter(id)))).filter(Boolean);
  if (!notas.length) return 0;
  await store.nfs.salvarMuitos(notas.map((nf) => ({ ...nf, sumiuDoRelatorio: null })));
  for (const nf of notas) {
    await store.registrar('nf_sumida_descartada', { alvoId: nf.id, alvo: `NF ${nf.numero}`, motivo });
  }
  return notas.length;
}

/**
 * Cancelar várias de uma vez, com UM recálculo no fim.
 *
 * Ela não vai marcar uma por uma: foi exatamente essa a reclamação das 341
 * pendências. E chamar `cancelarNota` em laço recalcularia a base inteira a
 * cada nota.
 */
export async function cancelarMuitas(ids, motivo = null) {
  const alvo = [...new Set(Array.isArray(ids) ? ids : [ids])];
  const notas = (await Promise.all(alvo.map((id) => store.nfs.obter(id)))).filter(Boolean);
  const mexer = notas.filter((nf) => nf.status !== 'cancelada');
  if (!mexer.length) return { quantidade: 0, valor: 0 };

  const em = today();
  await store.nfs.salvarMuitos(mexer.map((nf) => ({
    ...nf,
    status: 'cancelada',
    canceladaPor: 'manual',
    canceladaEm: em,
    canceladaMotivo: motivo || null,
    sumiuDoRelatorio: null,
  })));
  for (const nf of mexer) {
    await store.registrar('nf_cancelada', { alvoId: nf.id, alvo: `NF ${nf.numero}`, motivo });
  }
  await recalcular();
  return {
    quantidade: mexer.length,
    valor: cents(sum(mexer, (nf) => Math.abs(nf.valorTotal ?? nf.valorProdutos ?? 0))),
  };
}

/**
 * O caminho mais curto de todos: ela sabe o número da nota que cancelou.
 *
 * Busca por número, por série+número e pelo número do pedido — porque é por um
 * desses três que ela chega com a informação na mão.
 */
export async function procurar(texto) {
  const t = String(texto ?? '').trim().toLowerCase();
  if (t.length < 1) return [];
  const { nfs, vendedorPorId, empresaPorId } = await contexto();
  const so = t.replace(/^0+/, '');
  return nfs
    .filter((nf) => {
      const num = String(nf.numero ?? '').toLowerCase();
      return num === t || num.replace(/^0+/, '') === so
        || `${nf.serie ?? ''}/${nf.numero ?? ''}`.toLowerCase() === t
        || String(nf.pedidoNumero ?? '').toLowerCase() === t
        || (t.length >= 3 && (num.includes(t) || String(nf.clienteNome ?? '').toLowerCase().includes(t)));
    })
    .map((nf) => ({ ...linha(nf, vendedorPorId, empresaPorId), status: nf.status, quem: nf.status === 'cancelada' ? quemCancelou(nf) : null }))
    .sort((a, b) => String(b.dataEmissao).localeCompare(String(a.dataEmissao)))
    .slice(0, 25);
}

/**
 * Desmarcar. Só vale o que ela marcou — o que o arquivo cancelou, o arquivo
 * desfaz, e dizer isso é melhor do que deixar ela desfazer e ver voltar na
 * próxima importação.
 */
export async function reativar(nfId) {
  const nf = await store.nfs.obter(nfId);
  if (!nf) throw new Error('Nota não encontrada.');
  if (nf.canceladaPor !== 'manual') {
    throw new Error('Esta nota foi cancelada pelo arquivo (ou por evento da NF-e), não por você. '
      + 'Para reativá-la, o relatório precisa voltar a trazê-la como autorizada.');
  }
  await store.nfs.salvar({
    ...nf, status: 'autorizada', canceladaPor: null, canceladaEm: null, canceladaMotivo: null,
  });
  await store.registrar('nf_reativada', { alvoId: nfId, alvo: `NF ${nf.numero}` });
  await recalcular();
  return nf;
}
