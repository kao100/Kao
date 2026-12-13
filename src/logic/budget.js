/**
 * Tempo do dia — o seletor 30 MIN / 40 MIN / 1 HORA / 1H30 / 2 HORAS.
 *
 * Ao escolher a duração, o tempo é dividido em blocos, nesta ordem de
 * prioridade:
 *
 *   1. PREPARAÇÃO — reservada primeiro e nunca encolhida para caber o resto;
 *   2. MUSCULAÇÃO — o que sobra, cortando pelo acessório, nunca pelo essencial;
 *   3. CARDIO / FINALIZAÇÃO — no dia em que há cardio programado, ou quando
 *      sobra tempo de verdade.
 *
 * Como a musculação encolhe quando falta tempo:
 *   - o descanso entre séries NÃO é encurtado (é ele que sustenta a carga);
 *   - sai primeiro o acessório de menor prioridade (core, braço, isolador);
 *   - depois, as séries dos exercícios de menor prioridade caem de 3 para 2;
 *   - o primeiro exercício do dia é protegido;
 *   - peito, costas e ombros têm prioridade nos dias de superiores (Projeto
 *     Casamento); quadríceps, posteriores e glúteos nos dias de pernas.
 *
 * Quando sobra tempo, o app NÃO inventa volume: oferece cardio leve e
 * complementos, e diz quanto tempo ficou livre.
 */

import { estimateItemSeconds } from './duration.js';
import { kneeInfo } from '../data/exercises.js';

export const DURATION_OPTIONS = [
  { min: 30, label: '30 MIN' },
  { min: 40, label: '40 MIN' },
  { min: 60, label: '1 HORA' },
  { min: 90, label: '1H30' },
  { min: 120, label: '2 HORAS' },
];

export function durationLabel(min) {
  return DURATION_OPTIONS.find((o) => o.min === Number(min))?.label || `${min} MIN`;
}

/** Folga aceitável na estimativa: a conta é aproximada, não cronometrada. */
const TOLERANCE_MIN = 1;
/** Abaixo disso, cardio não vale a troca de aparelho — vira sugestão de complemento. */
const MIN_CARDIO = 10;

const UPPER_PRIORITY = {
  Peito: 10, Costas: 10, Ombros: 8, 'Bíceps': 5, 'Tríceps': 5, Core: 4,
  'Quadríceps': 5, 'Posterior de coxa': 5, 'Glúteos': 5, Panturrilha: 4,
};
const LOWER_PRIORITY = {
  'Quadríceps': 9, 'Posterior de coxa': 8, 'Glúteos': 8, Panturrilha: 7, Core: 4,
  'Bíceps': 3, 'Tríceps': 3, Peito: 5, Costas: 5, Ombros: 5,
};
/** Ajustes finos: largura de ombro e estabilidade do joelho pesam mais. */
const EXERCISE_PRIORITY = {
  'lateral-raise': 8.5,  // deltoide lateral = largura visual
  'reverse-fly': 7.5,    // posterior de ombro
  'hip-abduction': 7,    // glúteo médio
  'front-raise': 7,      // o deltoide anterior já trabalha nos supinos
  'face-pull': 7.5,      // posterior de ombro
  'tabata-abs': 4.5,
  'hanging-knee-raise': 4,
};

const ISOLATION_IDS = new Set([
  'lateral-raise', 'reverse-fly', 'biceps-curl', 'hammer-curl', 'triceps-pushdown',
  'pec-deck', 'cable-crossover', 'leg-extension', 'leg-curl', 'calf-raise', 'hip-abduction', 'cable-crunch',
  'front-raise', 'incline-db-fly', 'concentration-curl', 'ez-bar-curl', 'face-pull', 'rope-pushdown',
  'straight-arm-pulldown', 'lying-leg-curl', 'seated-leg-curl',
]);

export function itemPriority(item, ex, region) {
  if (!ex) return 3;
  const table = region === 'lower' ? LOWER_PRIORITY : UPPER_PRIORITY;
  let p = EXERCISE_PRIORITY[ex.id] ?? table[ex.muscleGroup] ?? 4;
  const isolation = ISOLATION_IDS.has(ex.id) || ['Bíceps', 'Tríceps', 'Panturrilha', 'Core'].includes(ex.muscleGroup);
  if (!isolation) p += 1;
  // dia de pernas: o que faz parte do fortalecimento do joelho pesa um pouco mais
  if (region === 'lower' && kneeInfo(ex.id)) p += 0.5;
  return p;
}

export function estimateItemsMinutes(items) {
  return (items || []).reduce((s, it) => s + estimateItemSeconds(it), 0) / 60;
}

/**
 * Ajusta os exercícios ao tempo-alvo.
 * @returns {{items:Array, removed:Array, reduced:Array, minutes:number, full:number}}
 */
export function trimToFit(items, targetMin, { region = 'upper', exMap = new Map() } = {}) {
  const full = estimateItemsMinutes(items);
  const list = (items || []).map((it, i) => ({
    ...it,
    _i: i,
    _p: itemPriority(it, exMap.get(it.exerciseId), region),
    _protected: i === 0,
    _origSets: it.sets,
  }));
  const removed = [];
  const dropped = [];
  const nameOf = (it) => exMap.get(it.exerciseId)?.namePt || it.exerciseName || it.exerciseId;

  const pairOf = (a, b) => a.technique === 'biset' && b.technique === 'biset'
    && (a.bisetWith === b.exerciseId || b.bisetWith === a.exerciseId) && Math.abs(a._i - b._i) === 1;
  const dropPartner = (gone) => {
    const mate = list.find((x) => pairOf(x, gone));
    if (!mate) return;
    list.splice(list.indexOf(mate), 1);
    dropped.push(mate);
    removed.push({ exerciseId: mate.exerciseId, name: nameOf(mate), sets: mate._origSets, reason: 'sai junto com o par do bi-set' });
  };
  const over = () => estimateItemsMinutes(list) > targetMin + TOLERANCE_MIN;
  let guard = 200;
  while (over() && guard-- > 0) {
    const candidates = list.filter((x) => !x._protected);
    if (!candidates.length) {
      const first = list[0];
      if (first && first.sets > 2) { first.sets -= 1; continue; }
      break;
    }
    // menor prioridade; empate → o que vem depois no treino sai primeiro
    const lowest = [...candidates].sort((a, b) => a._p - b._p || b._i - a._i)[0];
    if (lowest._p < 8) {
      list.splice(list.indexOf(lowest), 1);
      dropped.push(lowest);
      dropPartner(lowest);
      removed.push({ exerciseId: lowest.exerciseId, name: nameOf(lowest), sets: lowest._origSets, reason: 'acessório — fica para um dia com mais tempo' });
      continue;
    }
    const cut = candidates.filter((x) => x.sets > 2).sort((a, b) => a._p - b._p || b._i - a._i)[0];
    if (cut) {
      cut.sets -= 1;
      // o par de um bi-set anda junto
      const mate = list.find((x) => x !== cut && pairOf(x, cut));
      if (mate && mate.sets > 2) mate.sets = cut.sets;
      continue;
    }
    list.splice(list.indexOf(lowest), 1);
    dropped.push(lowest);
    dropPartner(lowest);
    removed.push({ exerciseId: lowest.exerciseId, name: nameOf(lowest), sets: lowest._origSets, reason: 'não coube sem cortar descanso' });
  }

  // Repõe o que cabe: um acessório tirado cedo demais pode voltar se, depois
  // dos cortes, sobrou espaço — sem passar do tempo e na ordem de prioridade.
  // reposição tolera um pouco mais: o exercício volta se passar no máximo 2 min
  const fits = () => estimateItemsMinutes(list) <= targetMin + TOLERANCE_MIN + 1;
  for (const back of [...dropped].filter((x) => x.technique !== 'biset').sort((a, b) => b._p - a._p)) {
    const pos = list.findIndex((x) => x._i > back._i);
    const at = pos === -1 ? list.length : pos;
    list.splice(at, 0, back);
    if (fits()) {
      const k = removed.findIndex((r) => r.exerciseId === back.exerciseId);
      if (k >= 0) removed.splice(k, 1);
    } else {
      list.splice(at, 1);
    }
  }
  for (const it of [...list].sort((a, b) => b._p - a._p)) {
    while (it.sets < it._origSets) {
      it.sets += 1;
      if (!fits()) { it.sets -= 1; break; }
    }
  }

  const reduced = list
    .filter((x) => x.sets !== x._origSets)
    .map((x) => ({ exerciseId: x.exerciseId, name: nameOf(x), from: x._origSets, to: x.sets }));

  const clean = list.map(({ _i, _p, _protected, _origSets, ...rest }) => rest);
  return { items: clean, removed, reduced, minutes: estimateItemsMinutes(clean), full };
}

function isHard(plan) {
  const scale = String(plan?.rpe || '').split('/')[0];
  const nums = scale.match(/\d+/g);
  return nums ? Math.max(...nums.map(Number)) >= 6 : false;
}

/**
 * Divide o tempo do dia.
 * @param {object} o
 * @param {number} o.budget               minutos escolhidos
 * @param {'upper'|'lower'|'core'} o.region
 * @param {number} o.prepMin              minutos de preparação (já decididos)
 * @param {object} o.template             treino de musculação do dia
 * @param {object|null} o.cardioPlan      cardio programado junto, se houver
 * @param {boolean} [o.cardioFirst]       o cardio é o principal do dia (vem antes)
 * @param {Array} [o.cardioPlans]         todos os planos (para achar um mais curto)
 * @param {Map} o.exMap
 */
export function allocateDay({
  budget, region, prepMin = 0, template, cardioPlan = null, cardioFirst = false, cardioPlans = [], exMap = new Map(),
  boost = null,
}) {
  const notes = [];
  const segments = [];
  let items = (template?.items || []).map((x) => ({ ...x }));

  // Sessão curta (30–40 min): o descanso dos ISOLADORES encolhe um pouco e
  // isoladores vizinhos de músculos diferentes viram bi-set. O descanso dos
  // compostos e o primeiro exercício não mudam — é onde a carga mora.
  if (budget <= 40 && region !== 'core') {
    let changed = false;
    items = items.map((x, i) => {
      const ex = exMap.get(x.exerciseId);
      const iso = ISOLATION_IDS.has(x.exerciseId) || ['Bíceps', 'Tríceps', 'Panturrilha', 'Core'].includes(ex?.muscleGroup);
      if (i > 0 && iso && (x.restSec ?? 90) > 45 && !x.timeBased) { changed = true; return { ...x, restSec: Math.max(45, Math.round((x.restSec ?? 90) * 0.75)) }; }
      return x;
    });
    for (let i = 1; i < items.length - 1; i += 1) {
      const a = items[i]; const b = items[i + 1];
      const ga = exMap.get(a.exerciseId)?.muscleGroup; const gb = exMap.get(b.exerciseId)?.muscleGroup;
      const plain = (x) => (!x.technique || x.technique === 'reps') && !x.timeBased;
      const isoA = ISOLATION_IDS.has(a.exerciseId) || ['Bíceps', 'Tríceps', 'Core'].includes(ga);
      const isoB = ISOLATION_IDS.has(b.exerciseId) || ['Bíceps', 'Tríceps', 'Core'].includes(gb);
      if (plain(a) && plain(b) && isoA && isoB && ga !== gb) {
        items[i] = { ...a, technique: 'biset', bisetWith: b.exerciseId, autoBiset: true };
        items[i + 1] = { ...b, technique: 'biset', autoBiset: true };
        i += 1; changed = true;
      }
    }
    if (changed) notes.push('Sessão curta: isoladores com descanso um pouco menor e, onde dá, em bi-set (dois exercícios seguidos, um descanso). Compostos mantêm o descanso.');
  }
  let chosenCardio = cardioPlan;
  let runSkipped = false;
  let cardioMin = 0;
  let finishMin = 0;
  let strengthTarget;

  if (cardioFirst && cardioPlan) {
    // dia em que o cardio é o treino principal: ele entra inteiro primeiro
    if (cardioPlan.totalMin > budget) {
      const shorter = cardioPlans
        .filter((p) => p.totalMin <= budget && isHard(p) === isHard(cardioPlan) && !p.home)
        .sort((a, b) => b.totalMin - a.totalMin)[0];
      if (shorter) {
        chosenCardio = shorter;
        notes.push(`"${cardioPlan.name}" pede ${cardioPlan.totalMin} min. Com ${budget}, a troca equivalente é "${shorter.name}".`);
      } else {
        notes.push(`"${cardioPlan.name}" pede ${cardioPlan.totalMin} min — com ${budget}, faça só o tempo que couber, sem pular o aquecimento do plano.`);
      }
    }
    cardioMin = Math.min(chosenCardio.totalMin, budget);
    strengthTarget = budget - cardioMin - prepMin;
    if (strengthTarget < 8) {
      notes.push('Os acessórios ficam para outro dia: hoje o tempo é do cardio.');
      strengthTarget = 0;
    }
  } else if (region === 'lower') {
    const available = budget - prepMin;
    finishMin = budget >= 60 ? 5 : 0;
    strengthTarget = available - finishMin;
  } else {
    const available = budget - prepMin;
    strengthTarget = available;
    const fullStrength = estimateItemsMinutes(items);
    if (cardioPlan?.strict || (cardioPlan?.program && String(cardioPlan.id).startsWith('th-run'))) {
      // corrida da planilha: entra INTEIRA ou não entra — meio intervalado
      // não é a sessão da progressão. Com pouco tempo, a musculação manda.
      const need = cardioPlan.totalMin;
      if (available >= fullStrength + need) strengthTarget = fullStrength;
      else if (budget >= 90 && available - need >= fullStrength * 0.75) strengthTarget = available - need;
      else {
        strengthTarget = available;
        runSkipped = true;
      }
    } else if (cardioPlan) {
      // superiores + cardio no mesmo dia: ~3/4 musculação, ~1/4 cardio
      const share = Math.round(available * 0.75);
      if (available - share >= MIN_CARDIO) strengthTarget = share;
    }
  }

  const trimmed = strengthTarget > 0
    ? trimToFit(items, strengthTarget, { region, exMap })
    : { items: [], removed: items.map((it) => ({ exerciseId: it.exerciseId, name: exMap.get(it.exerciseId)?.namePt || it.exerciseId, sets: it.sets, reason: 'sem tempo hoje' })), reduced: [], minutes: 0, full: estimateItemsMinutes(items) };
  // Compensação parcial de volume: grupo que ficou para trás na semana ganha
  // +1 série em até alguns exercícios de hoje — só se couber no tempo.
  const boosted = [];
  if (boost && strengthTarget > 0) {
    for (const [group, maxExtra] of Object.entries(boost)) {
      let extra = 0;
      for (const x of trimmed.items) {
        if (extra >= maxExtra) break;
        if (exMap.get(x.exerciseId)?.muscleGroup !== group || x.timeBased || x.technique === 'biset') continue;
        x.sets += 1;
        if (estimateItemsMinutes(trimmed.items) > strengthTarget + TOLERANCE_MIN) { x.sets -= 1; break; }
        extra += 1;
        boosted.push({ exerciseId: x.exerciseId, name: exMap.get(x.exerciseId)?.namePt || x.exerciseId, group });
      }
    }
    trimmed.minutes = estimateItemsMinutes(trimmed.items);
    if (boosted.length) notes.push(`Compensação da semana: +1 série em ${boosted.map((b) => b.name).join(', ')} (${[...new Set(boosted.map((b) => b.group.toLowerCase()))].join(', ')} ficou para trás num dia mais curto). Só parte do que faltou — sem acumular.`);
  }
  const strengthMin = Math.round(trimmed.minutes);

  let free = 0;
  if (cardioFirst && cardioPlan) {
    free = Math.max(0, budget - cardioMin - prepMin - strengthMin);
  } else if (region === 'lower') {
    let left = Math.max(0, budget - prepMin - strengthMin - finishMin);
    if (cardioPlan && left + finishMin >= 15) {
      cardioMin = Math.min(cardioPlan.totalMin, left + finishMin);
      left = left + finishMin - cardioMin;
      finishMin = 0;
    } else if (cardioPlan) {
      notes.push(`Sem tempo para "${cardioPlan.name}" hoje — a volta à calma de 5 min já fecha o treino.`);
    }
    free = left;
  } else {
    const left = Math.max(0, budget - prepMin - strengthMin);
    if (cardioPlan && runSkipped) {
      notes.push(`A corrida da planilha (${cardioPlan.totalMin} min) não coube inteira em ${budget} min. A musculação vem primeiro; faça a corrida no domingo, no lugar da Zona 2, ou escolha 1H30.`);
      cardioMin = 0;
      free = left;
    } else if (cardioPlan) {
      cardioMin = Math.min(cardioPlan.totalMin, left);
      if (cardioMin < MIN_CARDIO) {
        notes.push(`Cardio de hoje não coube em ${budget} min. Se puder, faça em outro momento do dia — ou escolha mais tempo.`);
        cardioMin = 0;
      }
      free = left - cardioMin;
    } else {
      free = left;
    }
  }

  if (prepMin) segments.push({ key: 'prep', label: 'Preparação', icon: '🔥', minutes: prepMin });
  if (cardioFirst && cardioMin) segments.push({ key: 'cardio', label: 'Cardio', icon: '❤️', minutes: cardioMin, plan: chosenCardio });
  if (strengthMin) segments.push({ key: 'strength', label: 'Musculação', icon: '🏋️', minutes: strengthMin });
  if (!cardioFirst && cardioMin) segments.push({ key: 'cardio', label: region === 'lower' ? 'Cardio leve' : 'Cardio', icon: '❤️', minutes: cardioMin, plan: chosenCardio });
  if (finishMin) segments.push({ key: 'finish', label: 'Volta à calma', icon: '🚶', minutes: finishMin });

  // tempo que sobrou: cardio opcional nos dias de superiores, depois complementos
  let optionalCardio = 0;
  if (!cardioPlan && region !== 'lower' && free >= 15) {
    optionalCardio = Math.min(30, free);
    free -= optionalCardio;
    segments.push({ key: 'cardio-optional', label: 'Cardio opcional', icon: '❤️', minutes: optionalCardio, optional: true });
  }
  if (free >= 5) segments.push({ key: 'free', label: 'Livre', icon: '➕', minutes: Math.round(free), optional: true });

  if (trimmed.removed.length || trimmed.reduced.length) {
    notes.push('Para caber no tempo, o app tirou primeiro os acessórios e só depois reduziu séries. Descanso e técnica ficam como estão.');
  }
  if (strengthMin && trimmed.full > strengthMin + TOLERANCE_MIN && !trimmed.removed.length && !trimmed.reduced.length) {
    // nada foi cortado, mas a estimativa passou: só avisa
    notes.push('O treino completo passa um pouco do tempo escolhido.');
  }

  return {
    budget,
    prepMin,
    strengthMin,
    cardioMin,
    finishMin,
    optionalCardio,
    freeMin: Math.max(0, Math.round(free)),
    cardioPlan: cardioMin ? chosenCardio : null,
    items: trimmed.items,
    removed: trimmed.removed,
    reduced: trimmed.reduced,
    boosted,
    fullStrengthMin: Math.round(trimmed.full),
    segments,
    notes,
  };
}
