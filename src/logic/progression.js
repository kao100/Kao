/**
 * Progressão dupla (double progression).
 *
 * A lógica: mantenha a mesma carga até completar o topo da faixa de repetições
 * em TODAS as séries com técnica adequada e RIR apropriado. Só então o app
 * sugere o menor aumento de carga disponível — e a decisão final é sempre sua.
 * O app nunca aumenta carga sozinho.
 */

import { sum } from '../core/util.js';

export const PROGRESSION_STATUS = {
  first: 'first',
  ready: 'ready',
  building: 'building',
  rebuilding: 'rebuilding',
  caution: 'caution',
};

/**
 * @param {object} params
 * @param {object} params.item          item do template (sets, repMin, repMax, rir)
 * @param {object|null} params.last     última performance (store.lastPerformance)
 * @param {object} params.settings      configurações (incrementos)
 * @param {boolean} [params.isolation]  exercício isolador (incremento menor)
 * @param {object|null} [params.kneeFlag] alerta do joelho, se houver
 */
export function analyzeProgression({ item, last, settings, isolation = false, kneeFlag = null }) {
  const increment = isolation
    ? (settings?.smallIncrementKg ?? 1)
    : (settings?.weightIncrementKg ?? 2.5);

  if (item.timeBased) {
    return {
      status: PROGRESSION_STATUS.building,
      title: 'Exercício por tempo',
      message: last
        ? `Última vez: ${item.durationSec}s por série. Mantenha a qualidade da posição antes de aumentar o tempo.`
        : `Meta: ${item.durationSec}s por série com boa postura.`,
      suggestedWeight: null,
      increment: 0,
    };
  }

  if (!last || !last.sets?.length) {
    return {
      status: PROGRESSION_STATUS.first,
      title: 'Primeira vez neste exercício',
      message: `Escolha uma carga que permita ficar na faixa de ${item.repMin}–${item.repMax} repetições terminando com RIR ${item.rir ?? 2} (ou seja, ainda daria para fazer mais ${item.rir ?? 2}).`,
      suggestedWeight: null,
      increment,
    };
  }

  const working = last.sets.filter((s) => !s.warmup);
  const topWeight = Math.max(...working.map((s) => Number(s.weight) || 0));
  const setsAtTopWeight = working.filter((s) => (Number(s.weight) || 0) === topWeight);
  const allAtTop = setsAtTopWeight.length >= (item.sets || working.length)
    && setsAtTopWeight.every((s) => (Number(s.reps) || 0) >= item.repMax);
  const rirOk = setsAtTopWeight.every((s) => s.rir == null || Number(s.rir) >= 0);
  const totalReps = sum(working, (s) => s.reps);

  if (kneeFlag?.avoidLoadIncrease) {
    return {
      status: PROGRESSION_STATUS.caution,
      title: 'Cautela hoje',
      message: `${kneeFlag.reason} Mantenha a carga de ${fmt(topWeight)} kg (ou menos) e priorize execução sem dor.`,
      suggestedWeight: topWeight,
      increment: 0,
      lastTopWeight: topWeight,
      lastTotalReps: totalReps,
    };
  }

  if (allAtTop && rirOk) {
    return {
      status: PROGRESSION_STATUS.ready,
      title: '🎯 Possível progressão',
      message: `Você atingiu o topo da faixa (${item.repMax} repetições) em todas as séries. Considere o menor aumento disponível de carga no próximo treino — de ${fmt(topWeight)} kg para ${fmt(topWeight + increment)} kg. É normal voltar para o começo da faixa depois do aumento.`,
      suggestedWeight: topWeight + increment,
      increment,
      lastTopWeight: topWeight,
      lastTotalReps: totalReps,
    };
  }

  const reachedMin = setsAtTopWeight.every((s) => (Number(s.reps) || 0) >= item.repMin);
  return {
    status: reachedMin ? PROGRESSION_STATUS.building : PROGRESSION_STATUS.rebuilding,
    title: reachedMin ? 'Construindo repetições' : 'Reconstruindo a faixa',
    message: reachedMin
      ? `Mantenha ${fmt(topWeight)} kg e tente somar repetições até chegar a ${item.repMax} em todas as séries. Meta de hoje: superar ${totalReps} repetições totais com boa execução.`
      : `Mantenha ${fmt(topWeight)} kg até voltar a ${item.repMin} repetições em todas as séries. Depois do aumento de carga é normal cair para o começo da faixa.`,
    suggestedWeight: topWeight,
    increment,
    lastTopWeight: topWeight,
    lastTotalReps: totalReps,
  };
}

/** Texto curto "45 kg × 10 / 9 / 8". */
export function formatLastSets(last) {
  if (!last?.sets?.length) return 'Sem registro anterior';
  const working = last.sets.filter((s) => !s.warmup);
  const weights = [...new Set(working.map((s) => Number(s.weight) || 0))];
  const reps = working.map((s) => s.reps ?? '—').join(' / ');
  if (weights.length === 1) return `${fmt(weights[0])} kg × ${reps}`;
  return working.map((s) => `${fmt(s.weight)}×${s.reps}`).join('  ');
}

function fmt(v) {
  return String(parseFloat(Number(v || 0).toFixed(2))).replace('.', ',');
}

/** Detecta se o exercício é isolador (incremento menor de carga). */
export function isIsolation(exercise) {
  if (!exercise) return false;
  const isolationIds = new Set([
    'lateral-raise', 'reverse-fly', 'biceps-curl', 'hammer-curl', 'triceps-pushdown',
    'pec-deck', 'cable-crossover', 'leg-extension', 'leg-curl', 'calf-raise',
    'hip-abduction', 'cable-crunch',
  ]);
  return isolationIds.has(exercise.id) || ['Bíceps', 'Tríceps', 'Panturrilha', 'Core'].includes(exercise.muscleGroup);
}

/** Volume (carga × repetições) de uma lista de séries. */
export function setsVolume(sets) {
  return sum(sets.filter((s) => !s.warmup), (s) => (Number(s.weight) || 0) * (Number(s.reps) || 0));
}

/* ------------------------------------------------------------------ */
/* Progressão adaptativa (programa híbrido)                             */
/* ------------------------------------------------------------------ */

/** 1RM estimado (Epley), limitado a 15 repetições para não distorcer. */
export function e1rm(weight, reps) {
  const w = Number(weight) || 0;
  const r = Number(reps) || 0;
  return w && r ? w * (1 + Math.min(r, 15) / 30) : 0;
}

function roundDown(value, increment) {
  const inc = increment > 0 ? increment : 1;
  return Math.max(0, Math.floor(value / inc) * inc);
}

/**
 * Sugestão baseada no que você FEZ, não no calendário.
 *
 * Ordem de decisão:
 *  1. sem histórico → orientação para escolher a carga;
 *  2. queda de desempenho (1RM estimado caiu > 7% em duas sessões) → reduzir
 *     ~10% hoje e reconstruir;
 *  3. a meta da semana mudou (ex.: de 15 para 12 repetições) → carga calculada
 *     do seu último 1RM estimado para a nova meta, com RIR 2. Não é aumento
 *     porque a semana mudou: é a mesma força, numa faixa de repetições nova;
 *  4. carga travada há 3+ sessões sem evolução → manter, buscar +1 repetição e,
 *     se continuar, trocar a variação (Alternativas);
 *  5. caso geral → progressão dupla (analyzeProgression).
 *
 * @param {object} p
 * @param {object} p.item       item da sessão (repMin, repMax, weekTarget, technique)
 * @param {object|null} p.last  última sessão do exercício
 * @param {Array} p.history     exerciseHistory (mais antigo → mais novo)
 */
export function smartProgression({ item, last, history = [], settings, isolation = false }) {
  const base = analyzeProgression({ item, last, settings, isolation });
  if (item.timeBased || !last?.sets?.length) return base;

  const increment = isolation ? (settings?.smallIncrementKg ?? 1) : (settings?.weightIncrementKg ?? 2.5);
  const sessions = history.filter((h) => h.sessionId !== last.sessionId).concat([last]).slice(-4);
  const best = (s) => Math.max(0, ...(s.sets || []).filter((x) => !x.warmup).map((x) => e1rm(x.weight, x.reps)));
  const bests = sessions.map(best).filter((v) => v > 0);
  const lastBest = best(last);

  // 2) queda de desempenho
  if (bests.length >= 3) {
    const prevMax = Math.max(...bests.slice(0, -1));
    const prev = bests.at(-2);
    if (lastBest < prevMax * 0.93 && prev < prevMax * 0.97) {
      const w = roundDown((last.topWeight || 0) * 0.9, increment);
      return {
        ...base,
        status: PROGRESSION_STATUS.caution,
        title: '↘ Redução temporária',
        message: `Seu desempenho caiu nas duas últimas sessões (1RM estimado de ${Math.round(prevMax)} para ${Math.round(lastBest)} kg). Isso costuma ser recuperação, sono ou acúmulo de fadiga. Hoje use ~${fmt(w)} kg, com técnica limpa, e reconstrua a partir daí.`,
        suggestedWeight: w,
        reason: 'regression',
      };
    }
  }

  // 3) meta de repetições da semana diferente da última sessão
  const target = item.weekTarget || (item.technique === 'heavy-light' ? 6 : null);
  const lastReps = (last.sets || []).filter((x) => !x.warmup).map((x) => Number(x.reps) || 0);
  const lastAvg = lastReps.length ? lastReps.reduce((a, b) => a + b, 0) / lastReps.length : 0;
  if (target && Math.abs(lastAvg - target) >= 2 && lastBest > 0) {
    const rir = item.rir ?? 2;
    const w = roundDown(lastBest / (1 + (target + rir) / 30), increment);
    return {
      ...base,
      status: w > (last.topWeight || 0) ? PROGRESSION_STATUS.ready : PROGRESSION_STATUS.building,
      title: `🎯 Meta da semana: ${target} repetições`,
      message: `Na última sessão você fez ~${Math.round(lastAvg)} repetições com ${fmt(last.topWeight)} kg. Para ${target} repetições com ${rir} sobrando, a carga equivalente é ~${fmt(w)} kg — calculada do seu desempenho, não aumento automático.`,
      suggestedWeight: w,
      reason: 'week-target',
    };
  }

  // 4) estagnação
  if (bests.length >= 4) {
    const recent = bests.slice(-3);
    const before = bests[0];
    if (Math.max(...recent) <= before * 1.01 && base.status !== PROGRESSION_STATUS.ready) {
      return {
        ...base,
        title: '⏸ Carga travada há 3 treinos',
        message: `${base.message} Sem evolução nas últimas 3 sessões: mantenha a carga e busque +1 repetição em uma série. Se continuar travado, troque a variação em "Trocar máquina" (alternativas equivalentes) ou reduza 1 série por uma semana.`,
        reason: 'plateau',
      };
    }
  }

  return base;
}
