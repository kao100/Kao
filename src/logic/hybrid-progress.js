/**
 * Evolução no programa híbrido de 12 semanas.
 *
 * Tudo aqui sai do que você registrou: séries, cargas, cardio, futebol,
 * medidas e fotos. Nada de estimativa de composição corporal — o app mostra
 * medidas (cintura, abdômen, peso), nunca "% de gordura".
 */

import * as store from '../core/store.js';
import { addDays, today, weekDates, daysBetween } from '../core/format.js';
import { sum } from '../core/util.js';
import { PHASES, PROGRAM_WEEKS, VOLUME_TARGETS, programWeek } from '../data/hybrid.js';
import { e1rm } from './progression.js';

/** Exercícios-chave do tronco (primeiro id com dados é o usado). */
export const KEY_LIFTS = [
  { key: 'supino', label: 'Supino reto', ids: ['barbell-bench-press', 'db-bench-press', 'machine-chest-press'] },
  { key: 'inclinado', label: 'Supino inclinado', ids: ['db-incline-press', 'incline-press'] },
  { key: 'puxada', label: 'Puxada / Graviton', ids: ['lat-pulldown', 'assisted-pull-up'] },
  { key: 'remada', label: 'Remada', ids: ['seated-cable-row', 't-bar-row', 'barbell-row', 'chest-supported-row'] },
  { key: 'ombro', label: 'Ombros', ids: ['lateral-raise', 'arnold-press', 'shoulder-press'] },
  { key: 'bracos', label: 'Bíceps', ids: ['ez-bar-curl', 'hammer-curl', 'biceps-curl'] },
];

/** Séries efetivas por grupo num intervalo (aquecimento não conta; RIR ≤ 3 quando registrado). */
export async function effectiveSets(from, to) {
  const [range, exMap] = await Promise.all([store.activityRange(from, to), store.exercises.map()]);
  const out = {};
  for (const s of range.sets) {
    if (s.warmup) continue;
    if (s.rir != null && Number(s.rir) > 3) continue;
    const g = exMap.get(s.exerciseId)?.muscleGroup;
    if (!g) continue;
    // Tabata: cada sequência de 4 min conta como 2 séries de abdômen
    out[g] = (out[g] || 0) + (s.exerciseId === 'tabata-abs' ? 2 : 1);
  }
  return out;
}

/** Cardio, corrida e futebol de um intervalo. */
export async function conditioning(from, to) {
  const range = await store.activityRange(from, to);
  const runs = range.cardio.filter((c) => c.distanceKm > 0);
  const km = sum(runs, (c) => Number(c.distanceKm) || 0);
  const runMin = sum(runs, (c) => Number(c.durationMin) || 0);
  return {
    cardioMin: sum(range.cardio, (c) => Number(c.durationMin) || 0),
    cardioSessions: range.cardio.length,
    km: Math.round(km * 10) / 10,
    pace: km ? runMin / km : null,
    footballGames: range.football.length,
    footballMin: sum(range.football, (f) => Number(f.durationMin) || 0),
  };
}

/** Evolução de um exercício-chave dentro do ciclo. */
async function liftTrend(lift, from) {
  for (const id of lift.ids) {
    const hist = (await store.exerciseHistory(id)).filter((hh) => hh.date >= addDays(from, -21));
    if (!hist.length) continue;
    const series = hist.map((hh) => ({
      date: hh.date,
      top: hh.topWeight,
      best: Math.max(0, ...hh.sets.map((x) => e1rm(x.weight, x.reps))),
    }));
    const base = series.filter((x) => x.date < from).at(-1) || series[0];
    const latest = series.at(-1);
    return {
      ...lift,
      exerciseId: id,
      series: series.filter((x) => x.date >= (base?.date || from)),
      base,
      latest,
      deltaKg: Math.round((latest.top - base.top) * 10) / 10,
      deltaPct: base.best ? Math.round(((latest.best - base.best) / base.best) * 100) : null,
    };
  }
  return { ...lift, exerciseId: lift.ids[0], series: [], base: null, latest: null, deltaKg: null, deltaPct: null };
}

/** Consistência: dias de musculação feitos ÷ previstos (seg, ter, qua, sex, sáb). */
async function consistency(from, to) {
  const range = await store.activityRange(from, to);
  const trainedDays = new Set(range.sessions.filter((s) => s.status === 'done').map((s) => s.date));
  let planned = 0;
  let d = from;
  while (d <= to) {
    const wd = new Date(`${d}T12:00:00`).getDay(); // 0 dom … 6 sáb
    if ([1, 2, 3, 5, 6].includes(wd)) planned += 1;
    d = addDays(d, 1);
  }
  const activeDays = range.days.filter((x) => x.promiseMet).length;
  const restDays = range.days.filter((x) => x.restDay).length;
  return { trained: trainedDays.size, planned, pct: planned ? Math.round((trainedDays.size / planned) * 100) : 0, activeDays, restDays };
}

export async function hybridOverview(date = today()) {
  const settings = await store.settings.get();
  const start = settings?.hybrid?.startDate;
  if (!start) return { active: false };
  const pw = programWeek(date, start);
  const dates = weekDates(date);
  const cycleEnd = addDays(start, PROGRAM_WEEKS * 7 - 1);
  const to = date < cycleEnd ? date : cycleEnd;

  const [weekSets, weekCond, cycleCond, lifts, weekCons, cycleCons, achievements, measurements, photos] = await Promise.all([
    effectiveSets(dates[0], dates[6]),
    conditioning(dates[0], dates[6]),
    conditioning(start, to),
    Promise.all(KEY_LIFTS.map((l) => liftTrend(l, start))),
    consistency(dates[0], date < dates[6] ? date : dates[6]),
    consistency(start, to),
    store.db.getAll('achievements'),
    store.measurements.all(),
    store.photos.all(),
  ]);

  const measure = (field) => {
    const list = measurements.filter((m) => m[field] != null && m[field] !== '').sort((a, b) => (a.date < b.date ? -1 : 1));
    if (!list.length) return null;
    const base = list.filter((m) => m.date <= start).at(-1) || list[0];
    const latest = list.at(-1);
    return { base: Number(base[field]), latest: Number(latest[field]), delta: Math.round((latest[field] - base[field]) * 10) / 10, series: list.map((m) => ({ date: m.date, value: Number(m[field]) })) };
  };

  return {
    active: true,
    start,
    cycleEnd,
    cycle: settings.hybrid.cycle || 1,
    pw,
    phases: PHASES,
    daysLeft: Math.max(0, daysBetween(date, cycleEnd)),
    weekSets,
    targets: VOLUME_TARGETS,
    weekCond,
    cycleCond,
    lifts,
    weekCons,
    cycleCons,
    prsInCycle: achievements.filter((a) => a.date >= start && a.date <= to).length,
    weight: measure('weightKg'),
    waist: measure('waistCm'),
    abdomen: measure('abdomenCm'),
    chest: measure('chestCm'),
    photosInCycle: photos.filter((p) => p.date >= start).length,
    finished: pw?.finished || false,
  };
}

/** Avaliação do ciclo: o que mudou do começo ao fim. */
export function cycleEvaluation(ov) {
  const lines = [];
  for (const l of ov.lifts.filter((x) => x.latest && x.base)) {
    lines.push({ label: l.label, value: `${l.base.top} → ${l.latest.top} kg${l.deltaPct != null ? ` (1RM est. ${l.deltaPct >= 0 ? '+' : ''}${l.deltaPct}%)` : ''}`, good: (l.deltaPct ?? 0) > 0 });
  }
  if (ov.weight) lines.push({ label: 'Peso', value: `${ov.weight.base} → ${ov.weight.latest} kg`, good: null });
  if (ov.abdomen) lines.push({ label: 'Circunferência abdominal', value: `${ov.abdomen.base} → ${ov.abdomen.latest} cm`, good: ov.abdomen.delta < 0 });
  else if (ov.waist) lines.push({ label: 'Cintura', value: `${ov.waist.base} → ${ov.waist.latest} cm`, good: ov.waist.delta < 0 });
  lines.push({ label: 'Consistência', value: `${ov.cycleCons.trained} de ${ov.cycleCons.planned} treinos (${ov.cycleCons.pct}%)`, good: ov.cycleCons.pct >= 75 });
  lines.push({ label: 'Cardio', value: `${ov.cycleCond.cardioMin} min · ${ov.cycleCond.km} km`, good: null });
  lines.push({ label: 'Futebol', value: `${ov.cycleCond.footballGames} jogos`, good: null });
  lines.push({ label: 'Recordes pessoais', value: String(ov.prsInCycle), good: ov.prsInCycle > 0 });

  const advice = [];
  const stalled = ov.lifts.filter((l) => l.deltaPct != null && l.deltaPct <= 0);
  if (stalled.length) advice.push(`Sem evolução em: ${stalled.map((l) => l.label.toLowerCase()).join(', ')}. No próximo ciclo, vale trocar a variação desses exercícios (Alternativas) mantendo o padrão de movimento.`);
  if (ov.cycleCons.pct < 70) advice.push('A consistência ficou abaixo de 70%: no próximo ciclo, prefira treinos de 40 min nos dias corridos a pular o dia.');
  if (!advice.length) advice.push('Ciclo bem aproveitado. O próximo começa da Etapa 1 com as SUAS cargas atuais como ponto de partida — a progressão continua do registro, não do zero.');
  return { lines, advice };
}

/** Começa um novo ciclo de 12 semanas (o histórico continua intacto). */
export async function startNewCycle(startDate) {
  const settings = await store.settings.get();
  const hybrid = settings.hybrid || {};
  const cycles = [...(hybrid.cycles || []), { start: hybrid.startDate, end: today() }];
  await store.settings.save({ hybrid: { ...hybrid, startDate: startDate, cycle: (hybrid.cycle || 1) + 1, cycles } });
}

export async function setProgramStart(startDate) {
  const settings = await store.settings.get();
  await store.settings.save({ hybrid: { ...(settings.hybrid || {}), initialized: true, startDate } });
}
