/**
 * PROGRAMA HÍBRIDO DE 12 SEMANAS — baseado na planilha do Time Híbrido.
 *
 * O que vem da planilha (marcado como fonte "planilha"):
 *  - as três etapas (Base 1–4, Consolidação 5–8, Alvo 9–12);
 *  - os exercícios de cada etapa e a ordem dentro de cada grupo muscular;
 *  - as repetições por semana (15-12-10-15 · 12-10-8-12 · 10-8-6-10);
 *  - as técnicas: meta de repetições, pirâmide 15-12-10-8, drop-set,
 *    "6 pesado + 12 leve", bi-set (abdutora + panturrilha) e Tabata;
 *  - a progressão de corrida 3 km (intervalados Z3/Z1 e a prova na semana 12);
 *  - os aquecimentos (mobilidade de superiores, mobilidade de inferiores +
 *    agachamento com peso do corpo, aquecimento dinâmico da corrida).
 *
 * O que é ADAPTAÇÃO PERSONALIZADA (cada item diz no campo `adapted`):
 *  - a divisão da semana (seg peito/ombro/bíceps, ter pernas, qua costas/
 *    tríceps, qui futebol, sex peito/costas/ombros, sáb pernas, dom braços +
 *    cardio leve) — a planilha tem 5 fichas A–E sem dia fixo;
 *  - séries reduzidas de 4 para 3 em alguns acessórios, para o volume semanal
 *    ficar nas referências que você deu (peito 10–16, costas 12–18 …), já que
 *    as fichas se repetem duas vezes por semana na planilha;
 *  - terça mais leve (3 séries, RIR 3, sem pirâmide) por causa do futebol de
 *    quinta; o treino de pernas completo fica no sábado;
 *  - a corrida: a planilha pede 3 corridas (ter, qui, sáb). Quinta é futebol,
 *    então ficou 1 corrida da progressão (segunda) + cardio leve no domingo;
 *  - os intervalos de descanso: a planilha não informa nenhum, então o app
 *    usa referências (compostos 2 min, isoladores 60–75 s);
 *  - na técnica "6 pesado + 12 leve", a redução de carga (~40%) e, no
 *    drop-set, as repetições da série principal: a planilha não detalha.
 *
 * Inconsistências encontradas na planilha e como foram tratadas:
 *  - da semana 7 em diante a ficha E aparece com o número da semana anterior;
 *    a da semana 12 não existe — o padrão da etapa foi mantido;
 *  - semana 6: "4 X CADEIRA EXTENSORA" sem repetições — vale a da semana (10);
 *  - alguns links do face pull estão vazios — usado o link válido;
 *  - semana 4: dois links sobrepostos no intervalado 1:3 — usado o das demais.
 */

import { PROGRAM_VIDEOS } from './exercises.js';

export const PROGRAM_ID = 'time-hibrido';
export const PROGRAM_WEEKS = 12;

export const PHASES = [
  { n: 1, name: 'Base', weeks: [1, 2, 3, 4], reps: [15, 12, 10, 15], goal: 'Técnica, adaptação aos exercícios, base aeróbica e primeiras progressões de carga.' },
  { n: 2, name: 'Consolidação', weeks: [5, 6, 7, 8], reps: [12, 10, 8, 12], goal: 'Cargas maiores, hipertrofia e força. Entram barra no supino, Graviton, cavalinho e "6 pesado + 12 leve".' },
  { n: 3, name: 'Alvo', weeks: [9, 10, 11, 12], reps: [10, 8, 6, 10], goal: 'Consolidar o músculo ganho, progredir força e fechar com a prova de 3 km.' },
];

/** Técnicas da planilha, explicadas. */
export const TECHNIQUES = {
  reps: {
    name: 'Meta de repetições',
    short: 'meta',
    how: 'Escolha a carga que permite chegar na meta de repetições da semana em todas as séries, terminando com 1–2 repetições sobrando. Quando fizer a meta em todas as séries, a carga sobe na próxima vez.',
  },
  pyramid: {
    name: 'Pirâmide (15-12-10-8)',
    short: 'pirâmide',
    how: 'Quatro séries com repetições caindo — 15, 12, 10, 8 — e a carga SUBINDO a cada série. A primeira é quase um aquecimento; a última é a mais pesada do exercício.',
  },
  dropset: {
    name: 'Drop-set',
    short: 'drop-set',
    how: 'Faça a série até quase não conseguir mais; sem descanso, reduza a carga em ~20–30% e continue até quase a falha de novo. Registre cada etapa separadamente. A planilha não define as repetições da série principal: use 10–12 como referência.',
  },
  'heavy-light': {
    name: '6 pesado + 12 leve',
    short: '6+12',
    how: 'Seis repetições com carga pesada e, sem descanso, reduza a carga (~40%) e faça mais doze. É uma série só, em duas etapas: registre as duas.',
  },
  biset: {
    name: 'Bi-set',
    short: 'bi-set',
    how: 'Dois exercícios em sequência, sem descanso entre eles: faz a série do primeiro, passa direto para o segundo, e só então descansa. Na planilha: cadeira abdutora + panturrilha em pé.',
  },
  tabata: {
    name: 'Tabata',
    short: 'Tabata',
    how: '8 rodadas de 20 segundos de esforço forte e 10 de pausa — 4 minutos por sequência. A planilha pede 2 sequências; os exercícios estão no vídeo do Time Híbrido.',
  },
};

/* ------------------------------------------------------------------ */
/* Construtor de itens                                                  */
/* ------------------------------------------------------------------ */

const REST = { compound: 120, isolation: 60, dropset: 90, heavy: 120, biset: 60, tabata: 60 };

/**
 * @param {string} exerciseId
 * @param {number} sets
 * @param {object} o
 *   technique: reps | pyramid | dropset | heavy-light | biset | tabata
 *   rest: segundos · rir · adapted: texto da adaptação · notes
 *   biset: id do parceiro (o item seguinte)
 */
function it(exerciseId, sets, o = {}) {
  const technique = o.technique || 'reps';
  const base = {
    exerciseId,
    sets,
    technique,
    rir: o.rir ?? 2,
    restSec: o.rest ?? (technique === 'pyramid' ? REST.compound : technique === 'dropset' ? REST.dropset
      : technique === 'heavy-light' ? REST.heavy : technique === 'biset' ? REST.biset : REST.compound),
    notes: o.notes || '',
    adapted: o.adapted || '',
    source: 'planilha',
    timeBased: false,
    durationSec: null,
    weekReps: technique === 'reps' || technique === 'biset',
    repMin: 8,
    repMax: 12,
  };
  if (technique === 'pyramid') Object.assign(base, { repsBySet: [15, 12, 10, 8], repMin: 8, repMax: 15, weekReps: false });
  if (technique === 'dropset') Object.assign(base, { repMin: 10, repMax: 12, weekReps: false, rir: 1 });
  if (technique === 'heavy-light') Object.assign(base, { repMin: 6, repMax: 6, lightReps: 12, weekReps: false });
  if (technique === 'tabata') Object.assign(base, { timeBased: true, durationSec: 240, weekReps: false, rir: null, repMin: 0, repMax: 0 });
  if (o.biset) base.bisetWith = o.biset;
  if (o.iso) base.restSec = o.rest ?? REST.isolation;
  return base;
}

const ISO = { iso: true };
const TUE = 'Terça mais leve por causa do futebol de quinta: 3 séries e RIR 3 (2–3 repetições sobrando).';
const ACC = 'Séries de 4 para 3: na planilha a ficha se repete duas vezes na semana; aqui ela aparece uma vez e o volume semanal fica dentro da referência.';
const ABS = 'Abdômen extra na sexta (fora da planilha): o Tabata de terça e sábado sozinho fica abaixo das 6 séries semanais de referência.';
const FRI = 'Sexta não existe na planilha: é a segunda exposição de peito, costas e ombros, com exercícios da própria planilha.';

/* ------------------------------------------------------------------ */
/* Fichas por etapa                                                     */
/* ------------------------------------------------------------------ */

const P1 = {
  mon: [
    it('db-bench-press', 4, { technique: 'pyramid' }),
    it('db-incline-press', 4),
    it('cable-crossover', 3, { ...ISO, adapted: ACC }),
    it('front-raise', 3, { ...ISO, adapted: ACC }),
    it('lateral-raise', 4, ISO),
    it('ez-bar-curl', 4, ISO),
    it('concentration-curl', 3, { ...ISO, adapted: ACC }),
  ],
  tue: [
    it('back-squat', 3, { rir: 3, adapted: TUE }),
    it('lying-leg-curl', 3, { rir: 3, ...ISO, adapted: 'Flexora entra na terça para o posterior de coxa (a planilha a usa a partir da semana 5); terra e leg press ficam no sábado.' }),
    it('hip-abduction', 3, { technique: 'biset', biset: 'calf-raise', adapted: TUE }),
    it('calf-raise', 3, { technique: 'biset', adapted: TUE }),
    it('tabata-abs', 2, { technique: 'tabata' }),
  ],
  wed: [
    it('lat-pulldown', 4),
    it('seated-cable-row', 4),
    it('straight-arm-pulldown', 3, { technique: 'dropset', adapted: ACC }),
    it('supinated-row', 3, { adapted: ACC }),
    it('triceps-pushdown', 4, { technique: 'dropset' }),
    it('reverse-fly', 3, { ...ISO, adapted: ACC }),
  ],
  fri: [
    it('db-incline-press', 4, { adapted: FRI }),
    it('lat-pulldown', 3, { adapted: FRI }),
    it('lateral-raise', 3, { ...ISO, adapted: FRI }),
    it('hanging-knee-raise', 3, { ...ISO, rir: 1, adapted: ABS }),
  ],
  sat: [
    it('back-squat', 4),
    it('leg-press', 4),
    it('leg-extension', 3, { ...ISO, adapted: ACC }),
    it('deadlift', 4, { technique: 'pyramid' }),
    it('hip-abduction', 4, { technique: 'biset', biset: 'calf-raise' }),
    it('calf-raise', 4, { technique: 'biset' }),
    it('tabata-abs', 2, { technique: 'tabata' }),
  ],
  sun: [
    it('triceps-pushdown', 3, { ...ISO, adapted: 'Domingo de braços: completa o tríceps, que só tem um dia na planilha.' }),
    it('ez-bar-curl', 2, { ...ISO, adapted: 'Domingo de braços: 2 séries para não passar de ~10 séries de bíceps na semana.' }),
  ],
};

const P2 = {
  mon: [
    it('barbell-bench-press', 4),
    it('db-incline-press', 4),
    it('pec-deck', 3, { ...ISO, adapted: ACC }),
    it('front-raise', 3, { ...ISO, adapted: ACC }),
    it('lateral-raise', 4, ISO),
    it('hammer-curl', 4, ISO),
    it('concentration-curl', 3, { ...ISO, adapted: ACC }),
  ],
  tue: [
    it('back-squat', 3, { rir: 3, adapted: TUE }),
    it('lying-leg-curl', 3, { technique: 'heavy-light', adapted: TUE }),
    it('hip-abduction', 3, { technique: 'biset', biset: 'calf-raise', adapted: TUE }),
    it('calf-raise', 3, { technique: 'biset', adapted: TUE }),
    it('tabata-abs', 2, { technique: 'tabata' }),
  ],
  wed: [
    it('assisted-pull-up', 4),
    it('seated-cable-row', 3, { adapted: ACC }),
    it('straight-arm-pulldown', 3, { technique: 'dropset', adapted: ACC }),
    it('t-bar-row', 4, { technique: 'heavy-light' }),
    it('triceps-pushdown', 4, { technique: 'dropset' }),
    it('face-pull', 4, ISO),
  ],
  fri: [
    it('db-incline-press', 4, { adapted: FRI }),
    it('assisted-pull-up', 3, { adapted: FRI }),
    it('lateral-raise', 3, { ...ISO, adapted: FRI }),
    it('hanging-knee-raise', 3, { ...ISO, rir: 1, adapted: ABS }),
  ],
  sat: [
    it('back-squat', 4),
    it('leg-extension', 3, { ...ISO, adapted: ACC }),
    it('sumo-squat', 4),
    it('lying-leg-curl', 4, { technique: 'heavy-light' }),
    it('hip-abduction', 4, { technique: 'biset', biset: 'calf-raise' }),
    it('calf-raise', 4, { technique: 'biset' }),
    it('tabata-abs', 2, { technique: 'tabata' }),
  ],
  sun: [
    it('triceps-pushdown', 3, { ...ISO, adapted: 'Domingo de braços.' }),
    it('hammer-curl', 2, { ...ISO, adapted: 'Domingo de braços.' }),
  ],
};

const P3 = {
  mon: [
    it('barbell-bench-press', 4),
    it('incline-db-fly', 4, ISO),
    it('cable-crossover', 3, { ...ISO, adapted: ACC }),
    it('arnold-press', 3, { adapted: ACC }),
    it('lateral-raise', 4, ISO),
    it('hammer-curl', 4, ISO),
    it('concentration-curl', 3, { ...ISO, adapted: ACC }),
  ],
  tue: [
    it('smith-squat', 3, { rir: 3, adapted: `${TUE} Sem pirâmide na terça.` }),
    it('seated-leg-curl', 3, { technique: 'heavy-light', adapted: TUE }),
    it('hip-abduction', 3, { technique: 'biset', biset: 'calf-raise', adapted: TUE }),
    it('calf-raise', 3, { technique: 'biset', adapted: TUE }),
    it('tabata-abs', 2, { technique: 'tabata' }),
  ],
  wed: [
    it('assisted-pull-up', 4),
    it('barbell-row', 4, { technique: 'pyramid' }),
    it('straight-arm-pulldown', 3, { technique: 'dropset', adapted: ACC }),
    it('t-bar-row', 3, { technique: 'heavy-light', adapted: ACC }),
    it('rope-pushdown', 4, ISO),
    it('face-pull', 4, ISO),
  ],
  fri: [
    it('db-incline-press', 4, { adapted: `${FRI} Supino inclinado com halteres (das etapas 1 e 2) mantido pela prioridade no peitoral superior.` }),
    it('assisted-pull-up', 3, { adapted: FRI }),
    it('lateral-raise', 3, { ...ISO, adapted: FRI }),
    it('hanging-knee-raise', 3, { ...ISO, rir: 1, adapted: ABS }),
  ],
  sat: [
    it('smith-squat', 4, { technique: 'pyramid' }),
    it('leg-extension', 3, { ...ISO, adapted: ACC }),
    it('leg-press', 4),
    it('seated-leg-curl', 4, { technique: 'heavy-light' }),
    it('hip-abduction', 4, { technique: 'biset', biset: 'calf-raise' }),
    it('calf-raise', 4, { technique: 'biset' }),
    it('tabata-abs', 2, { technique: 'tabata' }),
  ],
  sun: [
    it('rope-pushdown', 3, { ...ISO, adapted: 'Domingo de braços.' }),
    it('hammer-curl', 2, { ...ISO, adapted: 'Domingo de braços.' }),
  ],
};

const DAY_META = {
  mon: { name: 'Peito, ombros e bíceps', icon: '🏋️', cardioPlanId: 'th-run' },
  tue: { name: 'Pernas e abdômen', icon: '🦵', subtitle: 'Versão moderada — quinta tem futebol' },
  wed: { name: 'Costas e tríceps', icon: '🏋️' },
  fri: { name: 'Peito, costas e ombros', icon: '🏋️' },
  sat: { name: 'Pernas e abdômen', icon: '🦵', subtitle: 'Treino de pernas completo' },
  sun: { name: 'Braços + cardio leve', icon: '💪', subtitle: 'Opcional: braços, Zona 2 e mobilidade — ou descanso', cardioPlanId: 'th-z2-30', optional: true },
};

const PHASE_ITEMS = { 1: P1, 2: P2, 3: P3 };

export const HYBRID_TEMPLATES = PHASES.flatMap((ph) => Object.entries(PHASE_ITEMS[ph.n]).map(([day, items], i) => ({
  id: `th-p${ph.n}-${day}`,
  programId: PROGRAM_ID,
  phase: ph.n,
  mode: 'gym',
  name: DAY_META[day].name,
  subtitle: DAY_META[day].subtitle || `Etapa ${ph.n} — ${ph.name}`,
  dayKey: day,
  kind: 'strength',
  accent: 'volt',
  icon: DAY_META[day].icon,
  order: 1,
  cardioPlanId: DAY_META[day].cardioPlanId || null,
  optional: Boolean(DAY_META[day].optional),
  notes: `Etapa ${ph.n} (${ph.name}) do programa Time Híbrido. ${ph.goal}`,
  items: items.map((x) => ({ ...x })),
  builtin: true,
  _order: i,
})));

/* ------------------------------------------------------------------ */
/* Semana do programa                                                   */
/* ------------------------------------------------------------------ */

function parse(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

/** Semana do ciclo (1–12; acima de 12 = ciclo terminado) e etapa. */
export function programWeek(date, startDate) {
  if (!startDate) return null;
  const days = Math.round((parse(date) - parse(startDate)) / 86400000);
  const raw = Math.floor(days / 7) + 1;
  const week = Math.max(1, Math.min(PROGRAM_WEEKS, raw));
  const phase = PHASES.find((p) => p.weeks.includes(week));
  return {
    week,
    rawWeek: raw,
    started: days >= 0,
    finished: raw > PROGRAM_WEEKS,
    phase,
    weekInPhase: phase.weeks.indexOf(week),
    targetReps: phase.reps[phase.weeks.indexOf(week)],
    deload: phase.weeks.indexOf(week) === 3,
  };
}

/**
 * Prescrição do item na semana: aplica a meta de repetições da semana.
 * "Meta" vira faixa para a progressão dupla: meta − 2 até a meta.
 */
export function itemForWeek(item, pw) {
  if (!pw || !item.weekReps) return { ...item };
  const target = pw.targetReps;
  return { ...item, repMax: target, repMin: Math.max(5, target - 2), weekTarget: target };
}

/* ------------------------------------------------------------------ */
/* Corrida — progressão 3 km da planilha                                */
/* ------------------------------------------------------------------ */

/** As três sessões de cada semana da planilha: [razão, repetições, min Z3, min Z1]. */
const RUN_WEEKS = {
  1: [['1:3', 7, 0.5, 1.5], ['1:2', 7, 0.75, 1.5], ['1:1', 7, 1, 1]],
  2: [['1:3', 8, 0.5, 1.5], ['1:2', 8, 0.75, 1.5], ['1:1', 8, 1, 1]],
  3: [['1:3', 9, 0.5, 1.5], ['1:2', 9, 0.75, 1.5], ['1:1', 9, 1, 1]],
  4: [['1:3', 7, 0.5, 1.5], ['1:2', 7, 0.75, 1.5], ['1:1', 7, 1, 1]],
  5: [['1:2', 5, 1, 2], ['1:1', 5, 1.5, 1.5], ['2:1', 5, 2, 1]],
  6: [['1:2', 6, 1, 2], ['1:1', 6, 1.5, 1.5], ['2:1', 6, 2, 1]],
  7: [['1:2', 7, 1, 2], ['1:1', 7, 1.5, 1.5], ['2:1', 7, 2, 1]],
  8: [['1:2', 5, 1, 2], ['1:1', 5, 1.5, 1.5], ['2:1', 5, 2, 1]],
  9: [['2:3', 4, 2, 3], ['3:2', 4, 3, 2], ['4:1', 4, 4, 1]],
  10: [['2:3', 5, 2, 3], ['3:2', 5, 3, 2], ['4:1', 5, 4, 1]],
  11: [['2:3', 6, 2, 3], ['3:2', 6, 3, 2], ['4:1', 6, 4, 1]],
  12: [['2:3', 5, 2, 3], ['3:2', 6, 3, 2]],
};

function runVideo(week, ratio) {
  if (ratio === '1:3') return PROGRAM_VIDEOS['run-1:3'];
  if (ratio === '1:2') return week <= 4 ? PROGRAM_VIDEOS['run-1:2a'] : PROGRAM_VIDEOS['run-1:2b'];
  if (ratio === '1:1') return week <= 4 ? PROGRAM_VIDEOS['run-1:1a'] : PROGRAM_VIDEOS['run-1:1b'];
  return PROGRAM_VIDEOS[`run-${ratio}`] || null;
}

export const ZONES = {
  Z1: { label: 'Z1 · recuperação', pct: [50, 59], talk: 'Conversa normalmente.' },
  Z2: { label: 'Z2 · aeróbia leve', pct: [60, 69], talk: 'Conversa, com a respiração um pouco mais funda.' },
  Z3: { label: 'Z3 · limiar moderado', pct: [70, 79], talk: 'Conversa com dificuldade — frases curtas.' },
  Z4: { label: 'Z4 · anaeróbia', pct: [80, 89], talk: 'Improvável conversar.' },
  Z5: { label: 'Z5 · máxima', pct: [90, 95], talk: 'Esforço insustentável.' },
};

/** Velocidades de referência — ajustáveis e aprendidas do que você registra. */
export const DEFAULT_RUN_SPEEDS = { Z1: 6.0, Z2: 7.0, Z3: 9.0, incline: 1 };

/** Sessão da semana usada na segunda-feira: a mais exigente que cabe numa corrida por semana. */
export function mondaySlot(week) {
  return week === 12 ? 1 : 2;
}

/**
 * Plano de cardio guiado de uma sessão da planilha.
 * id: th-run-w{semana}-s{sessão} · th-run-prova · th-z2-30
 */
export function buildProgramCardio(id, speeds = DEFAULT_RUN_SPEEDS) {
  const sp = { ...DEFAULT_RUN_SPEEDS, ...(speeds || {}) };
  const inc = sp.incline ?? 1;
  const ph = (label, from, to, zone, note = '', extra = {}) => ({
    label, fromMin: from, toMin: to, zone, speedMin: sp[zone], speedMax: sp[zone], incline: zone === 'Z1' ? Math.min(inc, 1) : inc, note, ...extra,
  });

  if (id === 'th-z2-30') {
    return {
      id, program: true, name: 'Zona 2 leve — 30 min', context: 'Domingo: cardio leve de recuperação ativa',
      totalMin: 30, rpe: '3–4 / 10', zone: 'Z2',
      talkTest: ZONES.Z2.talk,
      lowImpact: 'Bicicleta, elíptico ou caminhada inclinada: o que for mais confortável. A ideia é recuperar, não cansar.',
      adapted: 'Adaptação: a planilha não tem esta sessão. Ela ocupa o lugar de uma das três corridas semanais, que conflitavam com o futebol.',
      phases: [
        ph('Aquecimento', 0, 5, 'Z1', 'Comece fácil.'),
        { label: 'Zona 2', fromMin: 5, toMin: 26, zone: 'Z2', speedMin: Math.max(5, sp.Z1 - 0.5), speedMax: sp.Z1 + 0.3, incline: Math.max(inc, 6), note: 'Caminhada inclinada: aumente a inclinação (até 15%) em vez da velocidade até a respiração ficar mais funda, ainda conversando.' },
        ph('Volta à calma', 26, 30, 'Z1', 'Desacelere.'),
      ],
    };
  }

  if (id === 'th-run-prova') {
    const km = 3;
    const runMin = Math.round((km / sp.Z3) * 60);
    return {
      id, program: true, name: 'Prova — 3 km', context: 'Semana 12: o alvo da planilha de corrida',
      totalMin: 10 + runMin, rpe: '6–7 / 10', zone: 'Z3', distanceKm: km,
      video: PROGRAM_VIDEOS['run-prova'], warmupVideo: PROGRAM_VIDEOS.runWarmup,
      talkTest: ZONES.Z3.talk,
      phases: [
        ph('Aquecimento', 0, 5, 'Z1', 'Aquecimento dinâmico (vídeo) e 5 min leves.'),
        ph('3 km contínuos', 5, 5 + runMin, 'Z3', `Corra 3 km em Z3. O tempo da fase é estimado pela sua velocidade de Z3 (${sp.Z3} km/h): termine quando o painel marcar 3 km.`, { distanceKm: km }),
        ph('Volta à calma', 5 + runMin, 10 + runMin, 'Z1', 'Caminhe até a respiração normalizar.'),
      ],
    };
  }

  const m = /^th-run-w(\d+)-s(\d)$/.exec(id || '');
  if (!m) return null;
  const week = Number(m[1]);
  const slot = Number(m[2]);
  const def = RUN_WEEKS[week]?.[slot];
  if (!def) return null;
  const [ratio, reps, on, off] = def;
  const phases = [ph('Aquecimento', 0, 5, 'Z1', 'Faça antes o aquecimento dinâmico (vídeo). Depois, 5 minutos leves.')];
  let t = 5;
  for (let i = 1; i <= reps; i += 1) {
    phases.push(ph(`Corrida ${i}/${reps}`, t, t + on, 'Z3', i === 1 ? 'Z3: conversa com dificuldade. Não é sprint.' : ''));
    t += on;
    phases.push(ph(`Recuperação ${i}/${reps}`, t, t + off, 'Z1', 'Trote leve ou caminhada firme — não pare.'));
    t += off;
  }
  phases.push(ph('Volta à calma', t, t + 5, 'Z1', 'Desacelere.'));
  const fmt = (x) => (x < 1 ? `${Math.round(x * 60)}s` : `${String(x).replace('.', ',')} min`);
  return {
    id,
    program: true,
    week,
    slot,
    name: `Intervalado ${ratio} — ${reps}× (${fmt(on)} Z3 / ${fmt(off)} Z1)`,
    context: `Corrida 3 km · semana ${week} · sessão ${slot + 1} da planilha`,
    totalMin: Math.round(t + 5),
    rpe: '5–6 / 10 nos blocos',
    zone: 'Z3',
    talkTest: ZONES.Z3.talk,
    video: runVideo(week, ratio),
    warmupVideo: PROGRAM_VIDEOS.runWarmup,
    lowImpact: 'Na bicicleta: mesmo tempo e mesmas zonas, ajustando a resistência.',
    phases,
  };
}

/** Todas as sessões de corrida de uma semana (para escolher outra). */
export function weekRunOptions(week) {
  const ids = (RUN_WEEKS[week] || []).map((_, i) => `th-run-w${week}-s${i}`);
  if (week === 12) ids.push('th-run-prova');
  return ids;
}

/** Referências semanais de séries efetivas (as que você passou). */
export const VOLUME_TARGETS = [
  { group: 'Peito', min: 10, max: 16 },
  { group: 'Costas', min: 12, max: 18 },
  { group: 'Ombros', min: 8, max: 14 },
  { group: 'Bíceps', min: 6, max: 10 },
  { group: 'Tríceps', min: 6, max: 10 },
  { group: 'Quadríceps', min: 8, max: 12 },
  { group: 'Posterior de coxa', min: 6, max: 10 },
  { group: 'Panturrilha', min: 6, max: 10 },
  { group: 'Core', min: 6, max: 12 },
];

/** Templates antigos que a v19 arquiva (ficam no banco, fora da semana). */
export const LEGACY_TEMPLATE_IDS = [
  'tpl-upper-a', 'tpl-lower-a', 'tpl-upper-b', 'tpl-upper-c', 'tpl-lower-b',
  'tpl-recuperacao', 'tpl-domingo-cardio', 'tpl-domingo-futebol',
];
