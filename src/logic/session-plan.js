/**
 * O treino de hoje, já ajustado: tempo escolhido, preparação e divisão.
 *
 * Junta as peças puras (logic/warmup.js e logic/budget.js) com os dados do
 * aparelho — joelho, check-in de recuperação, orientações médicas e última
 * carga de cada exercício — para que o Início e o modo treino mostrem
 * exatamente a mesma coisa.
 */

import * as store from '../core/store.js';
import { kneeStatus } from './knee.js';
import { templateFocus, prepMinutes, buildPrep } from './warmup.js';
import { allocateDay } from './budget.js';
import { weekDates, addDays } from '../core/format.js';
import { PROGRAM_ID } from '../data/hybrid.js';

const PRIORITY_GROUPS = ['Peito', 'Costas', 'Ombros'];
/** No máximo isso de séries extras por grupo num dia: compensa parte, não tudo. */
const MAX_EXTRA_PER_GROUP = 2;

/**
 * @param {object} plan  resultado de planForDate
 * @param {string} date
 * @param {object} [opts]
 * @param {number} [opts.budget]  sobrescreve o tempo salvo do dia
 * @returns {Promise<null|{
 *   budget:number, focus:object, prep:object|null, alloc:object,
 *   strength:object, cardioBlock:object|null, cardioFirst:boolean
 * }>}
 */
export async function buildDayPlan(plan, date, opts = {}) {
  const strength = plan?.blocks?.find((b) => b.type === 'strength');
  if (!strength?.template?.items?.length) return null;

  const [budgetSaved, exMap, knee, guidance, settings, recoveries] = await Promise.all([
    store.dayBudget(date),
    store.exercises.map(),
    kneeStatus(date),
    store.activeMedicalGuidance(),
    store.settings.get(),
    store.recovery.byDate(date),
  ]);
  const budget = Number(opts.budget) || budgetSaved;

  const focus = templateFocus(strength.template.items, exMap);
  const cardioBlock = plan.blocks.find((b) => (b.type === 'cardio' || b.type === 'recovery') && b.templateId === strength.templateId)
    || null;
  const cardioFirst = Boolean(cardioBlock && plan.blocks.indexOf(cardioBlock) < plan.blocks.indexOf(strength));

  const readiness = (recoveries || []).sort((a, b) => (b.ts || 0) - (a.ts || 0))[0]?.verdict || null;
  // no dia em que o cardio vem antes, o aquecimento já foi o próprio cardio
  const prepInfo = cardioFirst
    ? { minutes: 0, reasons: [] }
    : prepMinutes(focus.region, budget, { readiness, targetReps: strength.template.items[0]?.repMax });

  const boost = await weeklyCompensation(plan, date, strength, exMap);

  const alloc = allocateDay({
    boost,
    budget,
    region: focus.region,
    prepMin: prepInfo.minutes,
    template: strength.template,
    cardioPlan: cardioBlock?.plan || null,
    cardioFirst,
    cardioPlans: settings?.cardioPlans || [],
    exMap,
  });

  let prep = null;
  if (prepInfo.minutes && alloc.items.length) {
    const lastByExercise = new Map();
    await Promise.all(alloc.items.slice(0, 4).map(async (it) => {
      lastByExercise.set(it.exerciseId, await store.lastPerformance(it.exerciseId));
    }));
    prep = buildPrep({
      focus,
      minutes: prepInfo.minutes,
      items: alloc.items,
      exMap,
      lastByExercise,
      knee,
      guidance,
      location: plan.location,
      increment: settings?.weightIncrementKg ?? 2.5,
      reasons: prepInfo.reasons,
    });
  }

  return { budget, focus, prep, alloc, strength, cardioBlock, cardioFirst, knee };
}

/** Grava o tempo escolhido para a data. */
export async function setDayBudget(date, minutes) {
  return store.dayPlan.set(date, { budgetMin: Number(minutes), budgetSetAt: Date.now() });
}

/**
 * Inteligência de volume da semana.
 *
 * Se, num dia anterior DESTA semana, um treino foi feito mais curto e um
 * grupo prioritário (peito, costas, ombros) ficou com menos séries do que o
 * programa previa, o treino de hoje pode devolver parte disso (+1 série por
 * exercício, até 2 por grupo) — desde que hoje treine esse grupo, ele não
 * tenha sido treinado ontem e caiba no tempo. Dia faltado não é compensado:
 * treino perdido não se acumula.
 */
export async function weeklyCompensation(plan, date, strength, exMap) {
  if (!strength?.template?.programId || strength.template.programId !== PROGRAM_ID) return null;
  const todayGroups = new Set(strength.template.items.map((it) => exMap.get(it.exerciseId)?.muscleGroup));
  const dates = weekDates(date).filter((d) => d < date);
  if (!dates.length) return null;
  const [templates, sessions, sets] = await Promise.all([
    store.templates.all(),
    store.db.getAll('sessions'),
    store.db.getAll('sets'),
  ]);
  const deficit = {};
  for (const d of dates) {
    const done = sessions.filter((s) => s.date === d && s.status === 'done' && s.templateId?.startsWith('th-'));
    if (!done.length) continue; // dia sem treino: não compensa
    const tpl = templates.find((t) => t.id === done[0].templateId);
    if (!tpl) continue;
    const planned = {};
    for (const it of tpl.items || []) {
      const g = exMap.get(it.exerciseId)?.muscleGroup;
      if (PRIORITY_GROUPS.includes(g)) planned[g] = (planned[g] || 0) + (it.sets || 0);
    }
    const doneSets = {};
    for (const st of sets.filter((x) => x.date === d && !x.warmup)) {
      const g = exMap.get(st.exerciseId)?.muscleGroup;
      if (PRIORITY_GROUPS.includes(g)) doneSets[g] = (doneSets[g] || 0) + 1;
    }
    for (const g of Object.keys(planned)) {
      const miss = planned[g] - (doneSets[g] || 0);
      if (miss > 0) deficit[g] = (deficit[g] || 0) + miss;
    }
  }
  // não compensar um grupo treinado ontem
  const yesterday = addDays(date, -1);
  const trainedYesterday = new Set(sets.filter((x) => x.date === yesterday).map((x) => exMap.get(x.exerciseId)?.muscleGroup));
  const boost = {};
  for (const [g, miss] of Object.entries(deficit)) {
    if (miss >= 2 && todayGroups.has(g) && !trainedYesterday.has(g)) boost[g] = Math.min(MAX_EXTRA_PER_GROUP, Math.floor(miss / 2));
  }
  return Object.keys(boost).length ? boost : null;
}
