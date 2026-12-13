/**
 * Planejamento do dia — programa híbrido de 12 semanas (Time Híbrido).
 *
 * Semana: seg peito/ombros/bíceps (+ corrida) · ter pernas moderado ·
 * qua costas/tríceps · qui FUTEBOL · sex peito/costas/ombros · sáb pernas ·
 * dom braços + cardio leve (opcional).
 *
 * Regras:
 *  - quinta é futebol (só some se você marcar que não teve);
 *  - domingo NÃO tem mais futebol recorrente, e o app não pergunta;
 *  - futebol em outro dia: você registra ("⚽ Futebol hoje") e o app adapta —
 *    o futebol vira o treino de perna do dia, e o dia seguinte de pernas fica
 *    mais leve;
 *  - nunca pernas na quarta; nenhum treino perdido é acumulado no dia seguinte;
 *  - descanso completo: um toque, sem quebrar a sequência.
 */

import * as store from '../core/store.js';
import { dayKey, addDays, DAY_LABEL, today } from '../core/format.js';
import { EQUIP_LABEL } from '../data/exercises.js';
import { exercisePermission } from './knee.js';
import { PROGRAM_ID, programWeek, itemForWeek, buildProgramCardio, mondaySlot } from '../data/hybrid.js';

export const BLOCK_KIND = {
  strength: { label: 'Musculação', icon: '🏋️', accent: 'volt' },
  cardio: { label: 'Cardio', icon: '❤️', accent: 'cardio' },
  football: { label: 'Futebol', icon: '⚽', accent: 'ball' },
  recovery: { label: 'Recuperação ativa', icon: '🧘', accent: 'recover' },
  walk: { label: 'Caminhada', icon: '🚶', accent: 'cardio' },
};

const LOWER = ['Quadríceps', 'Posterior de coxa', 'Glúteos', 'Panturrilha'];

/** Plano de cardio por id: os do programa são gerados, os demais vêm dos Ajustes. */
export function resolveCardioPlan(id, settings) {
  if (!id) return null;
  if (String(id).startsWith('th-')) return buildProgramCardio(id, settings?.runSpeeds);
  return (settings?.cardioPlans || []).find((p) => p.id === id) || null;
}

/** Semana do programa para uma data (ou null se o programa não estiver ligado). */
export async function programWeekFor(date) {
  const settings = await store.settings.get();
  return programWeek(date, settings?.hybrid?.startDate);
}

/**
 * Monta o plano de um dia.
 * @returns {Promise<{
 *   date: string, dayKey: string, dayLabel: string, blocks: Array,
 *   question: null, notes: string[], footballConfirmed: boolean|null,
 *   needsKneeCheck: false, location: string, hasHomeVersion: boolean,
 *   programWeek: object|null, isRest: boolean, footballToday: boolean
 * }>}
 */
export async function planForDate(date) {
  const key = dayKey(date);
  const yesterday = addDays(date, -1);
  const [allTemplates, settings, plan, planYesterday, footballYesterdayRows] = await Promise.all([
    store.templates.byDay(key),
    store.settings.get(),
    store.dayPlan.get(date),
    store.dayPlan.get(yesterday),
    store.football.byDate(yesterday),
  ]);
  const notes = [];
  const pw = programWeek(date, settings?.hybrid?.startDate);

  /* ---------- academia ou casa ---------- */
  const location = plan?.location === 'home' ? 'home' : 'gym';
  const program = allTemplates.filter((t) => t.programId === PROGRAM_ID && (!pw || t.phase === pw.phase.n));
  const legacy = allTemplates.filter((t) => t.programId !== PROGRAM_ID);
  const homeVersions = legacy.filter((t) => t.mode === 'home' && t.condition !== 'football-sunday');
  const hasHomeVersion = homeVersions.length > 0;
  let chosen;
  if (location === 'home' && hasHomeVersion) {
    chosen = homeVersions;
    notes.push('Modo "em casa": treino com peso do corpo, sem depender da academia.');
    if (settings?.homeEquipment && settings.homeEquipment.pullUpBar === false) {
      notes.push('Você marcou que não tem barra fixa: use "Trocar máquina" nos exercícios de barra — a remada invertida e a remada com mochila substituem.');
    }
  } else {
    chosen = program.length ? program : legacy.filter((t) => t.mode !== 'home' && t.kind !== 'football' && !t.condition);
  }

  /* ---------- futebol ---------- */
  const footballTemplate = legacy.find((t) => t.kind === 'football' && !t.condition);
  let footballToday = false;
  if (key === 'thu') footballToday = plan?.football !== false;
  else footballToday = plan?.football === true;
  if (key === 'thu' && plan?.football === false) {
    notes.push('Futebol de quinta marcado como cancelado. Nenhum treino é acumulado: faça uma atividade leve para a promessa do dia.');
  }

  /* ---------- descanso completo ---------- */
  if (plan?.rest === true) {
    return {
      date, dayKey: key, dayLabel: DAY_LABEL[key], blocks: [], question: null,
      notes: ['Dia de descanso completo. Ele não quebra a sua sequência.'],
      footballConfirmed: false, needsKneeCheck: false, location, hasHomeVersion,
      programWeek: pw, isRest: true, footballToday: false,
    };
  }

  /* ---------- blocos ---------- */
  const [exMap, guidance] = await Promise.all([store.exercises.map(), store.activeMedicalGuidance()]);
  const footballYesterday = footballYesterdayRows.length > 0
    || (dayKey(yesterday) === 'thu' ? planYesterday?.football !== false : planYesterday?.football === true);

  const annotate = (tpl) => ({
    ...tpl,
    items: (tpl.items || []).map((raw) => {
      const it = itemForWeek(raw, tpl.programId === PROGRAM_ID ? pw : null);
      const ex = exMap.get(it.exerciseId);
      return {
        ...it,
        exercise: ex || null,
        exerciseName: ex?.namePt || it.exerciseId,
        permission: exercisePermission(ex, guidance),
      };
    }),
  });

  const blocks = [];
  if (footballToday) {
    blocks.push({
      type: 'football', templateId: footballTemplate?.id || 'tpl-futebol',
      title: 'Futebol society', subtitle: key === 'thu' ? 'Quinta fixa — conta como cardio de alta intensidade' : 'Futebol extra registrado para hoje',
      icon: '⚽', accent: 'ball', minMinutes: 30,
    });
  }

  for (const raw of chosen.sort((a, b) => (a.order || 0) - (b.order || 0))) {
    if (raw.kind === 'football') continue;
    let tpl = annotate(raw);
    const isLower = tpl.items.some((it) => LOWER.includes(it.exercise?.muscleGroup));

    // futebol fora da quinta num dia de pernas: o jogo já é o estímulo de perna
    if (footballToday && key !== 'thu' && isLower) {
      tpl = { ...tpl, items: tpl.items.filter((it) => !LOWER.includes(it.exercise?.muscleGroup)) };
      notes.push('Futebol hoje: os exercícios de perna saem — o jogo já cobre as pernas. Não serão acumulados para amanhã.');
    }
    // dia seguinte ao futebol com pernas: versão mais leve (1 série a menos)
    if (footballYesterday && isLower && key !== 'fri') {
      tpl = {
        ...tpl,
        items: tpl.items.map((it) => (LOWER.includes(it.exercise?.muscleGroup) && it.sets > 2 ? { ...it, sets: it.sets - 1, footballAdjusted: true } : it)),
      };
      notes.push('Ontem teve futebol: as pernas hoje ficam com uma série a menos por exercício.');
    }

    if (tpl.items?.length) {
      blocks.push({
        type: 'strength',
        templateId: tpl.id,
        template: tpl,
        title: tpl.name,
        subtitle: tpl.subtitle,
        icon: tpl.icon || '🏋️',
        accent: tpl.accent || 'volt',
        optional: Boolean(tpl.optional),
      });
    }

    let cardioPlanId = (location === 'home' && tpl.homeCardioPlanId) || tpl.cardioPlanId;
    if (cardioPlanId === 'th-run') cardioPlanId = pw ? `th-run-w${pw.week}-s${mondaySlot(pw.week)}` : null;
    if (key === 'sun' && pw?.week === 12 && tpl.programId === PROGRAM_ID) cardioPlanId = 'th-run-prova';
    // futebol no mesmo dia já é o cardio intenso: a corrida sai
    if (footballToday && String(cardioPlanId).startsWith('th-run')) {
      notes.push('Corrida de hoje fica de fora: o futebol já é o cardio intenso do dia.');
      cardioPlanId = null;
    }
    const cardioPlan = resolveCardioPlan(cardioPlanId, settings);
    if (cardioPlan) {
      blocks.push({
        type: 'cardio',
        templateId: tpl.id,
        planId: cardioPlan.id,
        plan: cardioPlan,
        title: cardioPlan.name,
        subtitle: cardioPlan.context,
        icon: cardioPlan.zone === 'Z2' ? '🚶' : '🏃',
        accent: 'cardio',
        optional: Boolean(tpl.optional) || cardioPlan.zone === 'Z2',
      });
    }
  }

  if (key === 'sun' && pw?.week === 12) {
    notes.push('Semana 12: domingo é o dia da prova de 3 km da planilha. Os braços são opcionais.');
  }
  if (key === 'tue' && blocks.some((b) => b.type === 'strength')) {
    notes.push('Terça moderada: quinta tem futebol. Pare com 2–3 repetições sobrando nas pernas.');
  }

  /* ---------- nenhum bloco: dia de promessa ---------- */
  if (!blocks.length) {
    const fallbackPlan = (settings?.cardioPlans || []).find((p) => p.id === 'cardio-promessa-30') || resolveCardioPlan('th-z2-30', settings);
    blocks.push({
      type: 'cardio',
      planId: fallbackPlan?.id,
      plan: fallbackPlan,
      title: fallbackPlan?.name || 'Atividade da promessa',
      subtitle: 'Nada programado — 30 minutos leves (caminhada, bicicleta ou mobilidade) mantêm a promessa',
      icon: '🚶',
      accent: 'cardio',
      isPromiseFallback: true,
    });
  }

  /* ---------- avisos de planejamento ---------- */
  if (key === 'wed' && await blockHasHeavyLegs(blocks)) {
    notes.push('Atenção: há treino pesado de pernas na quarta, véspera do futebol. Mova para terça ou sábado.');
  }
  const hardCardio = blocks.find((b) => b.plan && isHardPlan(b.plan));
  if (hardCardio && key === 'wed') {
    notes.push(`"${hardCardio.plan.name}" é uma sessão forte na véspera do futebol — troque por cardio leve ou deixe para outro dia.`);
  }

  return {
    date,
    dayKey: key,
    dayLabel: DAY_LABEL[key],
    blocks,
    question: null,
    notes,
    footballConfirmed: footballToday,
    footballToday,
    needsKneeCheck: false,
    location,
    hasHomeVersion,
    programWeek: pw,
    isRest: false,
  };
}

async function blockHasHeavyLegs(blocks) {
  const exMap = await store.exercises.map();
  return blocks.some((b) => b.template?.items?.some((it) => {
    const ex = exMap.get(it.exerciseId);
    return ex && ['Quadríceps', 'Posterior de coxa', 'Glúteos'].includes(ex.muscleGroup) && (it.sets || 0) >= 3;
  }));
}

/** Resumo curto do bloco para listas e calendário. */
export function blockSummary(block) {
  if (block.type === 'football') return 'Partida de society';
  if (block.type === 'strength') {
    const n = block.template?.items?.length || 0;
    return `${n} exercício${n === 1 ? '' : 's'}`;
  }
  if (block.plan) return `${block.plan.totalMin} min · RPE ${block.plan.rpe}`;
  return '';
}

/** Marca futebol numa data (qualquer dia — quinta é o padrão). */
export async function answerFootball(date, willPlay) {
  return store.dayPlan.set(date, { football: willPlay, answeredAt: Date.now() });
}

/** Marca (ou desmarca) descanso completo numa data. */
export async function setRestDay(date, rest) {
  await store.dayPlan.set(date, { rest, restSetAt: Date.now() });
  return store.recomputeDay(date);
}

/**
 * Define onde o treino do dia vai acontecer.
 * 'gym'  → programa normal
 * 'home' → versão em casa (peso do corpo), sem perder o dia nem a promessa
 */
export async function setLocation(date, location) {
  return store.dayPlan.set(date, { location, locationSetAt: Date.now() });
}

/** Texto de equipamento legível. */
export function equipmentLabel(type) {
  return EQUIP_LABEL[type] || type;
}

/** Plano da semana inteira (para a tela Programa e o calendário). */
export async function planForWeek(anyDateInWeek = today()) {
  const { weekDates } = await import('../core/format.js');
  const dates = weekDates(anyDateInWeek);
  return Promise.all(dates.map((d) => planForDate(d)));
}

/**
 * Um plano de cardio é "forte" quando o RPE passa de 5.
 * Lê o número do próprio texto do plano, então planos que você criar ou editar
 * entram na conta sem precisar de lista alguma.
 */
export function isHardPlan(plan) {
  // o texto é do tipo "8–9 / 10 nos blocos": só o que vem antes da barra é o
  // RPE; o 10 depois dela é o tamanho da escala, não a intensidade
  const scale = String(plan?.rpe || '').split('/')[0];
  const nums = scale.match(/\d+/g);
  if (!nums) return false;
  return Math.max(...nums.map(Number)) >= 6;
}
