/**
 * PREPARAÇÃO PARA O TREINO — monta o aquecimento do dia.
 *
 * Funções puras (sem banco e sem DOM): recebem o treino, o tempo disponível e
 * a condição do dia, e devolvem as etapas com tempo, exercícios e as séries
 * preparatórias já calculadas a partir da sua última carga.
 *
 * Regras:
 *  - superiores: ~5–8 min; pernas: ~8–12 min (referências iniciais);
 *  - o tempo da preparação NÃO encolhe para caber o treino: com pouco tempo,
 *    quem perde espaço é o acessório, não o aquecimento;
 *  - joelho em atenção/cautela ou recuperação ruim → preparação mais longa e
 *    mais gradual, nunca mais curta;
 *  - sem alongamento estático longo antes de força: tudo é dinâmico.
 */

import {
  DRILLS, UPPER_ACTIVATION, UPPER_MOBILITY, HOME_UPPER_ACTIVATION, GUIDED_ISOMETRIC_IDS,
} from '../data/warmup.js';

export const LOWER_GROUPS = ['Quadríceps', 'Posterior de coxa', 'Glúteos', 'Panturrilha'];

const UPPER_EMPHASIS = {
  Peito: 'chest',
  Costas: 'back',
  Ombros: 'shoulders',
  'Bíceps': 'arms',
  'Tríceps': 'arms',
};

export const FOCUS_LABEL = {
  chest: 'peito',
  back: 'costas',
  shoulders: 'ombros',
  arms: 'braços',
  legs: 'pernas',
  core: 'core',
};

/** Tempo de preparação de referência por duração escolhida. */
const UPPER_MINUTES = { 30: 5, 40: 6, 60: 7, 90: 8, 120: 8 };
const LOWER_MINUTES = { 30: 8, 40: 9, 60: 10, 90: 12, 120: 12 };

/** Encaixa qualquer duração numa das cinco faixas. */
export function budgetBand(budget) {
  const b = Number(budget) || 60;
  if (b < 35) return 30;
  if (b < 50) return 40;
  if (b < 75) return 60;
  if (b < 105) return 90;
  return 120;
}

/**
 * Do que é o treino: pernas ou superiores — e, nos superiores, qual a ênfase
 * (peito, costas, ombros ou braços), lida do primeiro exercício de tronco.
 */
export function templateFocus(items, exMap) {
  let lower = 0;
  let upper = 0;
  for (const it of items || []) {
    const ex = exMap.get(it.exerciseId);
    if (!ex) continue;
    const sets = Number(it.sets) || 0;
    if (LOWER_GROUPS.includes(ex.muscleGroup)) lower += sets;
    else if (UPPER_EMPHASIS[ex.muscleGroup]) upper += sets;
  }
  if (!lower && !upper) return { region: 'core', emphasis: 'core', secondary: null };
  if (lower >= upper) return { region: 'lower', emphasis: 'legs', secondary: null };

  const upperEx = (items || [])
    .map((it) => exMap.get(it.exerciseId))
    .filter((ex) => ex && UPPER_EMPHASIS[ex.muscleGroup]);
  const emphasis = UPPER_EMPHASIS[upperEx[0].muscleGroup];
  // segunda ênfase: o primeiro exercício de outro padrão entre os três primeiros
  const second = upperEx.slice(0, 3).find((ex) => UPPER_EMPHASIS[ex.muscleGroup] !== emphasis);
  return { region: 'upper', emphasis, secondary: second ? UPPER_EMPHASIS[second.muscleGroup] : null };
}

/**
 * Quantos minutos de preparação hoje.
 * Só aumenta com joelho sensível ou recuperação ruim — nunca diminui para
 * caber o treino.
 */
export function prepMinutes(region, budget, { readiness = null, targetReps = null } = {}) {
  const band = budgetBand(budget);
  const reasons = [];
  if (region === 'core') return { minutes: 4, base: 4, reasons };

  const base = region === 'lower' ? LOWER_MINUTES[band] : UPPER_MINUTES[band];
  let extra = 0;
  // semana de repetições baixas (6–8) = cargas mais altas = mais séries preparatórias
  if (targetReps && targetReps <= 8) {
    extra += 1;
    reasons.push(`semana pesada (${targetReps} repetições): uma série preparatória a mais`);
  }
  if (readiness === 'red') {
    extra += 2;
    reasons.push('recuperação baixa hoje: corpo precisa de mais tempo para esquentar');
  } else if (readiness === 'yellow') {
    extra += 1;
    reasons.push('recuperação parcial hoje');
  }
  return { minutes: base + Math.min(3, extra), base, reasons };
}

const drill = (id) => ({ id, ...DRILLS[id] });

function roundTo(value, increment) {
  const inc = increment > 0 ? increment : 1;
  return Math.max(0, Math.round(value / inc) * inc);
}

/**
 * Séries preparatórias de um exercício, calculadas da carga de trabalho.
 * Sem histórico, o app mostra a porcentagem — não inventa número.
 */
export function rampSets(item, exercise, last, { kneeDemanding = false, increment = 2.5, feeler = false } = {}) {
  const name = exercise?.namePt || item.exerciseName || item.exerciseId;
  const bodyweight = item.timeBased || exercise?.type === 'bodyweight';
  if (bodyweight) {
    const reps = Math.max(3, Math.ceil((item.repMin || item.repMax || 8) / 2));
    return {
      exerciseId: item.exerciseId,
      exerciseName: name,
      workWeight: null,
      sets: [{ label: 'Série fácil', reps: item.timeBased ? null : reps, seconds: item.timeBased ? Math.round((item.durationSec || 30) / 2) : null, weight: null, pct: null }],
      note: 'Uma série fácil, bem longe da falha, só para ensaiar o movimento.',
    };
  }

  // quanto mais pesada a série de trabalho, mais degraus até ela
  const reps = item.technique === 'pyramid' ? 15 : (item.repMax || 12);
  let scheme;
  if (feeler) scheme = [[0.6, 6]];
  else if (item.technique === 'pyramid') scheme = [[0.5, 10]]; // a 1ª série da pirâmide (15) já é leve
  else if (reps <= 8) scheme = [[0.4, 8], [0.6, 5], [0.8, 3]];
  else if (reps <= 12 || kneeDemanding) scheme = [[0.5, 8], [0.75, 4]];
  else scheme = [[0.5, 10]];

  const work = Number(last?.topWeight) || null;
  const sets = scheme.map(([pct, reps]) => ({
    label: `${Math.round(pct * 100)}%`,
    pct,
    reps,
    weight: work ? roundTo(work * pct, increment) : null,
    seconds: null,
  }));

  let note = work
    ? `Calculado sobre a sua última carga de trabalho (${work} kg). Descanse só o necessário para trocar a carga.`
    : 'Ainda não há carga registrada neste exercício: use as porcentagens sobre a carga que você pretende usar hoje.';
  if (kneeDemanding) {
    note += ' Comece com amplitude menor e aumente série a série até a amplitude de trabalho — nunca além dela.';
  }
  if (feeler) note = 'Uma série leve para o segundo padrão do dia chegar preparado.';

  return { exerciseId: item.exerciseId, exerciseName: name, workWeight: work, sets, note };
}

/**
 * Monta a preparação completa.
 * @param {object} o
 * @param {{region:string, emphasis:string, secondary:string|null}} o.focus
 * @param {number} o.minutes                minutos de preparação
 * @param {Array} o.items                   itens do treino (já ajustados ao tempo)
 * @param {Map} o.exMap                     exercícios por id
 * @param {Map} [o.lastByExercise]          última performance por exercício
 * @param {{level:string}} [o.knee]
 * @param {object|null} [o.guidance]        orientação médica ativa
 * @param {'gym'|'home'} [o.location]
 * @param {number} [o.increment]            incremento de carga (kg)
 */
export function buildPrep({
  focus, minutes, items, exMap, lastByExercise = new Map(),
  guidance = null, location = 'gym', increment = 2.5, reasons = [],
}) {
  if (!minutes || !items?.length) return null;
  const home = location === 'home';
  const notes = [...reasons];
  const steps = focus.region === 'lower'
    ? lowerSteps({ minutes, items, exMap, lastByExercise, guidance, home, increment })
    : upperSteps({ focus, minutes, items, exMap, lastByExercise, home, increment });

  return {
    minutes: steps.reduce((s, st) => s + st.minutes, 0),
    focus,
    steps: steps.map((st, i) => ({ ...st, index: i, seconds: Math.round(st.minutes * 60) })),
    notes,
  };
}

function upperSteps({ focus, minutes, items, exMap, lastByExercise, home, increment }) {
  const mobility = 2;
  const activation = minutes >= 6 ? 2 : 1;
  const ramp = Math.max(2, minutes - mobility - activation);
  const first = items[0];
  const firstEx = exMap.get(first.exerciseId);
  const label = FOCUS_LABEL[focus.emphasis] || 'tronco';

  const mobilityDrills = home
    ? ['th-upper-mobility', 'arm-circles', 'scap-pushup']
    : ['th-upper-mobility', ...UPPER_MOBILITY.slice(0, minutes >= 8 ? 2 : 1)];

  const actIds = home
    ? HOME_UPPER_ACTIVATION
    : [...(UPPER_ACTIVATION[focus.emphasis] || UPPER_ACTIVATION.chest).slice(0, 2)];
  if (!home && focus.secondary && minutes >= 7) {
    const extra = (UPPER_ACTIVATION[focus.secondary] || []).find((id) => !actIds.includes(id));
    if (extra) actIds.push(extra);
  }

  const ramps = [rampSets(first, firstEx, lastByExercise.get(first.exerciseId), { increment })];
  if (focus.secondary && !home) {
    const secondItem = items.slice(1, 4).find((it) => {
      const ex = exMap.get(it.exerciseId);
      return ex && ex.muscleGroup !== firstEx?.muscleGroup && ['Peito', 'Costas', 'Ombros'].includes(ex.muscleGroup);
    });
    if (secondItem) {
      ramps.push(rampSets(secondItem, exMap.get(secondItem.exerciseId), lastByExercise.get(secondItem.exerciseId), { increment, feeler: true }));
    }
  }

  return [
    {
      kind: 'mobility',
      title: 'Aquecimento e mobilidade de superiores',
      short: 'Mobilidade (planilha)',
      minutes: mobility,
      goal: 'Soltar as articulações que o treino vai usar, com movimentos leves e amplitude crescente.',
      drills: mobilityDrills.map(drill),
    },
    {
      kind: 'activation',
      title: `Ativação para ${firstEx?.namePt || 'o primeiro exercício'}`,
      short: `Ativação (${label})`,
      minutes: activation,
      goal: `Acordar os músculos que estabilizam o treino de ${label} — carga quase nenhuma, sem cansar.`,
      drills: actIds.map(drill),
    },
    {
      kind: 'ramp',
      title: 'Séries preparatórias',
      short: 'Séries preparatórias',
      minutes: ramp,
      goal: 'Ensaiar o primeiro exercício com carga menor que a de trabalho. Não contam como série do treino.',
      drills: [],
      ramps,
    },
  ];
}

function lowerSteps({ minutes, items, exMap, lastByExercise, guidance, home, increment }) {
  // planilha: mobilidade de inferiores + 4×15 agachamento com peso do corpo.
  // Bicicleta leve antes é adaptação, só quando há tempo.
  const bike = minutes >= 10 ? (minutes >= 12 ? 3 : 2) : 0;
  const mobility = 3;
  const squat = 3;
  const ramp = Math.max(2, minutes - bike - mobility - squat);

  const isLoaded = (ex) => ex && ex.type !== 'bodyweight';
  const first = items[0];
  const firstEx = exMap.get(first.exerciseId);
  const ramps = [rampSets(first, firstEx, lastByExercise.get(first.exerciseId), { increment })];
  const second = items.slice(1, 3).find((it) => isLoaded(exMap.get(it.exerciseId)) && exMap.get(it.exerciseId)?.muscleGroup !== firstEx?.muscleGroup);
  if (second) ramps.push(rampSets(second, exMap.get(second.exerciseId), lastByExercise.get(second.exerciseId), { increment, feeler: true }));

  const steps = [];
  if (bike) {
    steps.push({
      kind: 'cardio',
      title: home ? 'Aquecimento leve' : 'Bicicleta leve',
      short: home ? 'Marcha leve' : 'Bicicleta leve',
      minutes: bike,
      adapted: true,
      goal: 'Adaptação: subir a temperatura antes da mobilidade da planilha.',
      drills: [drill(home ? 'march-home' : 'bike-easy')],
    });
  }
  steps.push({
    kind: 'mobility',
    title: 'Flexibilidade e mobilidade de inferiores',
    short: 'Mobilidade (planilha)',
    minutes: mobility,
    goal: 'Bloco 01 da planilha: quadril, tornozelo e posterior em movimento.',
    drills: [drill('th-lower-mobility'), drill('leg-swing-front'), drill('ankle-rock')],
  });
  steps.push({
    kind: 'activation',
    title: 'Agachamento com peso do corpo — 4 × 15',
    short: 'Agachamento livre 4×15',
    minutes: squat,
    goal: 'Bloco 01 da planilha: ensaia o padrão do agachamento antes da carga.',
    drills: [drill('th-bodyweight-squat'), ...((guidance?.allowedExerciseIds || []).some((id) => GUIDED_ISOMETRIC_IDS.includes(id)) ? [drill('iso-guided')] : [])],
  });
  steps.push({
    kind: 'ramp',
    title: 'Séries preparatórias',
    short: 'Séries preparatórias',
    minutes: ramp,
    goal: 'Carga crescente até a de trabalho. Não contam como série do treino.',
    drills: [],
    ramps,
  });
  return steps;
}

/** Texto curto de uma etapa: "Bicicleta leve — 4 min". */
export function stepLine(step) {
  return `${step.short || step.title} — ${formatStepMinutes(step.minutes)}`;
}

function formatStepMinutes(m) {
  return `${Number.isInteger(m) ? m : m.toFixed(1).replace('.', ',')} min`;
}
