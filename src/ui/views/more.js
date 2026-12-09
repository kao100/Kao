/** Aba "Mais": acesso a todas as áreas de acompanhamento. */

import { h } from '../../core/dom.js';
import * as store from '../../core/store.js';
import { formatDate } from '../../core/format.js';
import { page, topbar, menuRow, sectionTitle, safetyNote } from '../shell.js';

export async function moreView() {
  const [settings, guidance, equipment, photos, supplements] = await Promise.all([
    store.settings.get(),
    store.activeMedicalGuidance(),
    store.equipment.all(),
    store.photos.all(),
    store.supplements.all(),
  ]);


  return page(
    topbar({ title: 'Mais' }),

    h('div.stack.stack--sm',
      sectionTitle('Saúde e acompanhamento'),
      menuRow({
        icon: '🩺',
        title: 'Orientações médicas',
        sub: guidance
          ? `Ativa desde ${formatDate(guidance.date, 'full')}`
          : settings?.nextAppointment
            ? `Retorno em ${formatDate(settings.nextAppointment, 'full')}`
            : 'Cadastre o que o profissional orientou',
        to: '/medico',
      }),
      menuRow({ icon: '📸', title: 'Meu físico', sub: `Medidas e ${photos.length} foto(s) de progresso`, to: '/fisico' }),
    ),

    h('div.stack.stack--sm',
      sectionTitle('Treino'),
      menuRow({ icon: '⚡', title: 'Programa híbrido — 12 semanas', sub: 'Etapas, volume por músculo, evolução e avaliação do ciclo', to: '/hibrido' }),
      menuRow({ icon: '💍', title: 'Projeto Casamento — 8 semanas', sub: 'Supinos, puxada, remada, ombros, medidas e fotos', to: '/projeto' }),
      menuRow({ icon: '📚', title: 'Biblioteca de exercícios', sub: 'Como identificar e executar cada exercício', to: '/biblioteca' }),
      menuRow({ icon: '🏭', title: 'Minha academia', sub: `${equipment.length} máquina(s) com foto`, to: '/academia' }),
      menuRow({ icon: '❤️', title: 'Planos de cardio', sub: 'Fases da esteira', to: '/cardio-planos' }),
      menuRow({ icon: '⚽', title: 'Registrar futebol', sub: 'Duração, intensidade e joelho', to: '/futebol' }),
    ),

    h('div.stack.stack--sm',
      sectionTitle('Rotina'),
      menuRow({ icon: '📊', title: 'Resumo da semana', sub: 'Treinos, minutos, progressão e joelho', to: '/semana' }),
      menuRow({
        icon: '💊',
        title: 'Suplementação',
        sub: supplements.length
          ? supplements.filter((x) => x.active !== false).map((x) => x.name).join(' · ') || 'nenhum em uso'
          : 'Cadastre o que você usa',
        to: '/suplementos',
      }),
      menuRow({ icon: '🍽️', title: 'Alimentação', sub: 'Água, proteína, refeições e calorias', to: '/alimentacao' }),
      menuRow({ icon: '⚙️', title: 'Ajustes e backup', sub: 'Perfil, descansos, exportar dados', to: '/ajustes' }),
    ),

    safetyNote('Se algum exercício incomodar, use "Trocar máquina" no treino: as alternativas equivalentes aparecem primeiro.', 'info'),
  );
}
