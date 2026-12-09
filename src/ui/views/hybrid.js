/**
 * Programa híbrido de 12 semanas (Time Híbrido) — tela /hibrido e card do Início.
 */

import { h } from '../../core/dom.js';
import { navigate, refresh } from '../../core/router.js';
import { today, formatDate, num, weekStart, DAY_LABEL } from '../../core/format.js';
import { planForWeek } from '../../logic/planner.js';
import { hybridOverview, cycleEvaluation, startNewCycle, setProgramStart } from '../../logic/hybrid-progress.js';
import { TECHNIQUES, PROGRAM_WEEKS } from '../../data/hybrid.js';
import { page, topbar, sectionTitle, safetyNote, menuRow } from '../shell.js';
import { openSheet, confirmSheet } from '../components/sheet.js';
import { lineChart } from '../components/chart.js';
import { toastOk } from '../components/toast.js';
import { paceText } from './cardio.js';

const PRIORITY = ['Peito', 'Costas', 'Ombros', 'Bíceps', 'Tríceps', 'Core'];

/* ---------------------------- card do Início ---------------------------- */

export async function hybridCard(date = today()) {
  const ov = await hybridOverview(date);
  if (!ov.active) return null;
  const { pw } = ov;
  return h('section.card.clickable.hybrid-card', { onClick: () => navigate('/hibrido') },
    h('div.row.row--between',
      h('div',
        h('div.card__title', `⚡ Time Híbrido · Semana ${pw.week} de ${PROGRAM_WEEKS}`),
        h('div.card__sub', ov.finished
          ? 'Ciclo concluído — veja a avaliação e comece o próximo'
          : `Etapa ${pw.phase.n} — ${pw.phase.name} · meta da semana: ${pw.targetReps} repetições`),
      ),
      h('span.muted', '›'),
    ),
    h('div.phasebar', { style: { marginTop: '10px' } },
      ...Array.from({ length: PROGRAM_WEEKS }, (_, i) => h(`div.phasebar__w${i + 1 < pw.week ? '.is-done' : i + 1 === pw.week ? '.is-now' : ''}`, { 'data-phase': String(Math.floor(i / 4) + 1) })),
    ),
    h('div.vol', { style: { marginTop: '12px' } },
      ...PRIORITY.map((g) => volRow(g, ov.weekSets[g] || 0, ov.targets.find((t) => t.group === g))),
    ),
    h('div.lift-grid', { style: { marginTop: '10px' } },
      tile('Cardio', `${ov.weekCond.cardioMin} min`, ov.weekCond.km ? `${num(ov.weekCond.km, 1)} km${ov.weekCond.pace ? ` · ${paceText(ov.weekCond.pace)}/km` : ''}` : 'na semana'),
      tile('Futebol', String(ov.weekCond.footballGames), ov.weekCond.footballMin ? `${ov.weekCond.footballMin} min` : 'jogos na semana'),
      tile('Treinos', `${ov.weekCons.trained}/${ov.weekCons.planned}`, `ciclo: ${ov.cycleCons.pct}%`),
    ),
  );
}

function tile(label, value, sub) {
  return h('div.lift', h('div.lift__label', label), h('div.lift__value', value), h('div.lift__delta.delta-flat', sub));
}

function volRow(group, done, target) {
  const max = target?.max || 12;
  const pct = Math.min(100, Math.round((done / max) * 100));
  const ok = target && done >= target.min;
  return h('div.vol__row',
    h('span.vol__g', group),
    h('div.bar.grow', h(`div.bar__fill${ok ? '' : '.bar__fill--flame'}`, { style: { width: `${pct}%` } })),
    h('span.vol__n', target ? `${done}/${target.min}–${target.max}` : String(done)),
  );
}

/* ---------------------------- tela /hibrido ---------------------------- */

export async function hybridView() {
  const date = today();
  const [ov, week] = await Promise.all([hybridOverview(date), planForWeek(date)]);
  if (!ov.active) {
    return page(topbar({ title: 'Programa híbrido', showBack: true, backTo: '/' }),
      h('button.btn.btn--primary.btn--block', { onClick: () => openStartSheet() }, 'Começar o programa'));
  }
  const { pw } = ov;
  const evalData = cycleEvaluation(ov);

  return page(
    topbar({
      eyebrow: `Ciclo ${ov.cycle} · ${formatDate(ov.start, 'full')} a ${formatDate(ov.cycleEnd, 'full')}`,
      title: 'Programa híbrido',
      showBack: true,
      backTo: '/',
      actions: [h('button.iconbtn', { onClick: () => openStartSheet(ov.start), 'aria-label': 'Data de início' }, '📅')],
    }),

    h('div.card',
      h('div.card__title', `Semana ${pw.week} de ${PROGRAM_WEEKS} — Etapa ${pw.phase.n}: ${pw.phase.name}`),
      h('p.muted', { style: { fontSize: '13.5px', marginTop: '6px' } }, pw.phase.goal),
      h('div.stack.stack--sm', { style: { marginTop: '10px' } },
        ...ov.phases.map((ph) => h('div.report-line',
          h('span', `${ph.n === pw.phase.n ? '▶ ' : ''}Etapa ${ph.n} — ${ph.name} (sem. ${ph.weeks[0]}–${ph.weeks.at(-1)})`),
          h('span.report-line__v', ph.reps.join(' · ')),
        )),
      ),
      h('p.muted', { style: { fontSize: '12.5px', marginTop: '8px' } },
        'Números à direita: a meta de repetições de cada semana da etapa, como na planilha. A 4ª semana de cada etapa volta a repetições mais altas — é a semana de aliviar.'),
    ),

    h('div.stack.stack--sm',
      sectionTitle('Esta semana'),
      ...week.map((p) => h(`div.weekrow${p.date === date ? '.weekrow--today' : ''}`,
        h('div.weekrow__day', DAY_LABEL[p.dayKey].slice(0, 3)),
        h('div.grow',
          h('div.weekrow__name', p.isRest ? '😴 Descanso' : p.blocks.map((b) => `${b.icon} ${b.title}`).join(' + ')),
          h('div.weekrow__sub', p.blocks.some((b) => b.optional) ? 'opcional' : (p.blocks.map((b) => b.subtitle).filter(Boolean)[0] || '')),
        ),
      )),
    ),

    h('div.stack.stack--sm',
      sectionTitle('Volume da semana (séries efetivas)'),
      h('div.card.card--tight',
        h('div.vol', ...ov.targets.map((t) => volRow(t.group, ov.weekSets[t.group] || 0, t))),
        h('p.muted', { style: { fontSize: '12.5px', marginTop: '8px' } },
          'Referência que você definiu, não meta obrigatória. Aquecimento e séries preparatórias não contam. Os compostos também trabalham músculos indiretamente (supino → tríceps, remada → bíceps), por isso braço não precisa de tanto volume direto.'),
      ),
    ),

    h('div.stack.stack--sm',
      sectionTitle('Evolução do tronco'),
      ...ov.lifts.map((l) => h('div.card.card--tight',
        h('div.row.row--between',
          h('div.card__title', l.label),
          h('span', { class: `pill ${l.deltaPct > 0 ? 'pill--ok' : ''}` },
            l.latest ? `${num(l.base.top, 1)} → ${num(l.latest.top, 1)} kg` : 'sem registro'),
        ),
        l.series.length > 1
          ? lineChart({ points: l.series.map((x) => ({ date: x.date, value: Math.round(x.best) })), color: 'volt', height: 110, formatValue: (v) => String(Math.round(v)) })
          : null,
      )),
      h('p.muted', { style: { fontSize: '12.5px' } }, 'Curvas: 1RM estimado por sessão (carga × repetições). Mostra força mesmo quando a meta de repetições muda de semana para semana.'),
    ),

    h('div.stack.stack--sm',
      sectionTitle('Corpo e condicionamento'),
      h('div.lift-grid',
        tile('Peso', ov.weight ? `${num(ov.weight.latest, 1)} kg` : '—', ov.weight ? `${ov.weight.delta >= 0 ? '+' : ''}${num(ov.weight.delta, 1)} no ciclo` : 'registre em Meu físico'),
        tile(ov.abdomen ? 'Abdômen' : 'Cintura', (ov.abdomen || ov.waist) ? `${num((ov.abdomen || ov.waist).latest, 1)} cm` : '—', (ov.abdomen || ov.waist) ? `${(ov.abdomen || ov.waist).delta >= 0 ? '+' : ''}${num((ov.abdomen || ov.waist).delta, 1)} cm` : 'sem medida'),
        tile('Fotos', String(ov.photosInCycle), 'no ciclo'),
      ),
      h('div.lift-grid',
        tile('Cardio no ciclo', `${ov.cycleCond.cardioMin} min`, `${ov.cycleCond.cardioSessions} sessões`),
        tile('Corrida', `${num(ov.cycleCond.km, 1)} km`, ov.cycleCond.pace ? `ritmo ${paceText(ov.cycleCond.pace)}/km` : 'registre a distância'),
        tile('Futebol', String(ov.cycleCond.footballGames), `${ov.cycleCond.footballMin} min`),
      ),
      h('div.lift-grid',
        tile('Consistência', `${ov.cycleCons.pct}%`, `${ov.cycleCons.trained}/${ov.cycleCons.planned} treinos`),
        tile('Recordes', String(ov.prsInCycle), 'no ciclo'),
        tile('Faltam', `${ov.daysLeft} d`, 'para o fim do ciclo'),
      ),
      h('p.muted', { style: { fontSize: '12.5px' } }, 'Só medidas reais: o app não estima percentual de gordura.'),
      h('button.btn.btn--ghost.btn--block', { onClick: () => navigate('/fisico') }, 'Medidas e fotos comparativas'),
    ),

    h('div.stack.stack--sm',
      sectionTitle(ov.finished ? 'Avaliação do ciclo' : 'Avaliação parcial do ciclo'),
      h('div.card.card--tight',
        ...evalData.lines.map((l) => h('div.report-line',
          h('span', l.label),
          h('span.report-line__v', { class: l.good === true ? 'delta-up' : l.good === false ? 'delta-down' : '' }, l.value),
        )),
        ...evalData.advice.map((t) => h('p.muted', { style: { fontSize: '13px', marginTop: '8px' } }, t)),
      ),
      ov.finished || pw.week >= 11
        ? h('button.btn.btn--primary.btn--block', { onClick: () => confirmNewCycle() }, '🔁 Iniciar novo ciclo de 12 semanas')
        : null,
    ),

    h('div.stack.stack--sm',
      sectionTitle('Técnicas da planilha'),
      ...Object.values(TECHNIQUES).map((t) => h('div.card.card--tight',
        h('div.card__title', t.name),
        h('p.muted', { style: { fontSize: '13px', marginTop: '4px' } }, t.how),
      )),
    ),

    menuRow({ icon: '🏃', title: 'Velocidades da corrida e FC máxima', sub: 'Ajuste no cardio guiado de segunda', to: `/cardio/th-run-w${pw.week}-s${pw.week === 12 ? 1 : 2}` }),

    safetyNote('Programa baseado na planilha do Time Híbrido e adaptado à sua rotina (divisão da semana, futebol de quinta, volume por grupo). Cada adaptação aparece marcada no exercício.', 'info'),
  );
}

function openStartSheet(current = null) {
  openSheet({
    title: 'Início do programa',
    content: (close) => {
      const input = h('input.input', { type: 'date', value: current || weekStart(today()) });
      return h('div.stack',
        h('p.muted', 'A semana 1 começa nesta data (de preferência uma segunda-feira). Mudar a data só muda a semana atual do programa — nenhum registro é apagado.'),
        h('div.field', h('label.field__label', 'Data da semana 1'), input),
        h('button.btn.btn--primary.btn--block', {
          onClick: async () => { await setProgramStart(weekStart(input.value || today())); close(); toastOk('Programa atualizado'); refresh(); },
        }, 'Salvar'),
      );
    },
  });
}

async function confirmNewCycle() {
  const ok = await confirmSheet({
    title: 'Iniciar novo ciclo?',
    message: 'A semana 1 recomeça na próxima segunda-feira (ou hoje, se for segunda). As cargas continuam de onde você parou — o histórico inteiro fica guardado.',
    confirmLabel: 'Iniciar novo ciclo',
  });
  if (!ok) return;
  const d = today();
  const start = new Date(`${d}T12:00:00`).getDay() === 1 ? d : weekStart(addWeek(d));
  await startNewCycle(start);
  toastOk('Novo ciclo marcado');
  refresh();
}

function addWeek(iso) {
  const dt = new Date(`${iso}T12:00:00`);
  dt.setDate(dt.getDate() + 7);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}
