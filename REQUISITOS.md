# Checklist dos requisitos

Mapeamento item a item do pedido original. ✅ implementado · ⚠️ implementado com
limitação · ⏳ estrutura pronta, faltando dados/uso · ❌ não implementado.

| # | Requisito | Status | Onde / observação |
|---|---|---|---|
| 1 | Objetivo geral (plano, dia certo, execução visual, registro, progressão, cardio, futebol, frequência, corpo, dor, futebol adapta plano, joelho, híbrido, evolução) | ✅ | app inteiro |
| 2 | Perfil permanente (peso, altura, tempo de treino, objetivos, treino natural) | ✅ | cadastro de primeiro uso (`ui/views/onboarding.js`) e Ajustes → Perfil |
| 3 | Promessa de 30 min/dia + streak 🔥 | ✅ | `store.recomputeDay`, `promiseStreak`, hero do Início |
| 4 | Futebol: quinta fixo, domingo pergunta, sábado ajusta | ✅ | `logic/planner.js` (testado) |
| 5 | Joelho: registro 0–10, dor no movimento, inchaço, instabilidade, gráfico, comparação com treino/futebol/volume, área de orientações médicas com prioridade | ✅ | `logic/knee.js`, telas `/joelho` e `/medico` |
| 6 | Filosofia híbrida (musculação primeiro, cardio depois, sem HIIT desnecessário) | ✅ | programa + textos das telas Programa/Cardio |
| 7 | Estrutura semanal inicial (Seg–Dom) | ✅ | `data/program.js` |
| 8 | Upper A (8 exercícios, séries/faixas) | ✅ | `tpl-upper-a` |
| 9 | Lower A provisório, sem assumir agachamento/avanço/búlgaro | ✅ | `tpl-lower-a`, itens marcados `provisional` |
| 10 | Upper B com ênfase em costas | ✅ | `tpl-upper-b` |
| 11 | Cardio de quarta com as 4 fases, RPE 3–4, talk test, controles | ✅ | `cardio-zona2-30` + tela de cardio guiado. Na v13 o RPE subiu para 4–5 a seu pedido: 3–4 era caminhada, não Zona 2 |
| 12 | Quinta: futebol com duração, intensidade, gols, distância, calorias, joelho antes/depois; conta para a promessa | ✅ | `/futebol` |
| 13 | Upper C | ✅ | `tpl-upper-c` |
| 14 | Sábado condicional (Lower B + cardio leve OU recuperação) | ✅ | `planner` + `tpl-lower-b` / `tpl-recuperacao` |
| 15 | Domingo condicional (futebol ou Zona 2 30–40 min) | ✅ | `tpl-domingo-*`. Na v13 o domingo sem futebol virou intervalado 4×4, a sessão forte da semana |
| 16 | Ficha visual completa por exercício (todos os campos pedidos) | ✅ | `data/exercises.js` + `/exercicio/:id` |
| 17 | Imagens: sem copyright/hotlinking; licença, crédito, fonte e fallback | ⚠️ | O app **não baixa imagens da internet**. Ele usa ilustrações SVG próprias (offline, sem licença de terceiros) e permite cadastrar imagem externa informando URL, fonte, crédito e licença — com fallback automático para a ilustração própria se a imagem falhar (`data/media.js`, botão "Imagem externa"). Busca automática por imagens ficou de fora de propósito: quase todo resultado tem direito autoral. |
| 18 | "Minha academia": fotos das máquinas, marca/modelo, substituir imagem genérica | ✅ | `/academia`, prioridade em `resolveExerciseMedia` |
| 19 | Modo treino (um exercício por vez, carga/reps/RIR/dor, finalizar série, descanso automático, +30s, pular) | ✅ | `/treinar/:id` |
| 20 | Progressão dupla com confirmação manual | ✅ | `logic/progression.js` (testado) |
| 21 | Histórico: carga×data, volume×data, reps×data, melhor série, recordes | ✅ | `/progresso/:exerciseId` |
| 22 | RIR 0–3 com alvo 1–2 | ✅ | templates, modo treino, textos |
| 23 | Descansos configuráveis (compostos 2–3 min, isoladores 1–2 min) | ✅ | Ajustes + por exercício no editor |
| 24 | Dashboard (treino de hoje, 30 min, streak, semana, peso) | ✅ | `/` |
| 25 | Meu físico: medidas, fotos, antes × agora, sem estimativa de %G por foto | ✅ | `/fisico` |
| 26 | Recomposição: acompanhar peso, cintura, medidas, fotos, força, volume, condicionamento | ✅ | `/fisico` + `/progresso` + resumo semanal |
| 27 | Suplementação (creatina, whey, marca a escolher; sem substâncias proibidas) | ✅ | `/suplementos` + cadastro inicial |
| 28 | Espaço de nutrição (kcal, macros, água) sem virar app de dieta | ✅ | aba **Alimentação** (`/alimentacao`): água, refeições, proteína e calorias, com 75 alimentos e medida caseira. Ampliado a pedido seu na nona rodada — o pedido original excluía dieta |
| 29 | Alerta de recuperação 🟢🟡🔴 | ✅ | `logic/readiness.js`, sheet antes do treino |
| 30 | Calendário mensal com ícones e detalhe do dia | ✅ | `/calendario`, `/dia/:date` |
| 31 | Timeline de cardio com aviso de troca de fase | ✅ | tela de cardio (bipe + vibração + aviso) |
| 32 | Ajuste do cardio: RPE, talk test, FC, sugerir reduzir se intenso demais | ✅ | sheet de encerramento do cardio |
| 33 | Design moderno, dark, cards grandes, uso com uma mão | ✅ | `styles/` |
| 34 | PWA iOS: manifest, ícone, splash, safe areas, offline | ⚠️ | Manifest, ícones (192/512/maskable/apple-touch), safe areas e cache offline prontos. O iOS gera a splash a partir do ícone + `background_color`; **não** foram geradas as imagens `apple-touch-startup-image` por tamanho de aparelho (opcional, e cada modelo exige um PNG específico). |
| 35 | Persistência robusta + exportar JSON/CSV + importar | ✅ | IndexedDB + `logic/backup.js` + Ajustes |
| 36 | Entidades do modelo de dados | ✅ | ver tabela no README |
| 37 | Treinos totalmente editáveis (trocar, remover, adicionar, séries, reps, descanso, RIR, ordem, máquina, observações) | ✅ | `/programa/:templateId` + troca pontual no modo treino |
| 38 | Painel de evolução com métricas reais | ✅ | `/progresso` |
| 39 | Relatório semanal com progressos, joelho, peso, cintura e observações conservadoras | ✅ | `/semana` |
| 40 | "Como fazer?" em linguagem de iniciante + variações de máquina | ✅ | campo `beginner` + `variations` |
| 41 | Estrutura pronta para fotos reais das máquinas | ✅ | store `equipment`, sem refatoração futura |
| 42 | Segurança: sem "ignore a dor", dor articular ≠ muscular | ✅ | textos revisados em todas as telas |
| 43 | Aplicação funcional (não mockup), componentes reutilizáveis, sem monólito | ✅ | ~30 módulos, camadas core/logic/ui |
| 44 | Dados iniciais (peso, altura, suplementos, futebol, objetivos, restrição, programa) | ✅ | perguntados no primeiro uso e gravados só no aparelho — o repositório é público, então nenhum dado pessoal fica no código |
| 45 | Lower A/B editáveis e provisórios, sem inventar tratamento | ✅ | flag `provisional` + avisos |
| 46 | Experiência final desejada (chegar, ver "Hoje — Upper B", registrar série, descansar, cardio guiado, treino concluído) | ✅ | fluxo testado ponta a ponta |
| 47 | Modularidade para receber fotos, cargas, orientações, dor, medidas | ✅ | tudo por store, nada hardcoded na UI |
| 48 | Revisão final e pendências declaradas | ✅ | este arquivo |

## Adições posteriores ao pedido original

| Requisito | Status | Onde |
|---|---|---|
| Alternativa para o leg press (e para todo exercício) | ✅ | mapa `ALTERNATIVES` em `data/exercises.js`; seção "Alternativas" na ficha; alternativas no topo da troca do modo treino e do editor do programa |
| Treino alternativo para os dias sem academia (calistenia / peso do corpo) | ✅ | `HOME_TEMPLATES` em `data/program.js` (Upper A/B/C e Lower A/B em casa), planos `cardio-casa-30` e `cardio-casa-20`, alternador 🏋️/🏠 no card de hoje e na tela do dia |

Como funciona a progressão em casa: sem placas para adicionar, a progressão
dupla continua valendo pelas repetições — ao chegar no topo da faixa em todas as
séries, o próximo passo é a variação mais difícil (mãos mais baixas, pés
elevados, corpo mais horizontal, mochila mais pesada), registrada como um novo
exercício ou anotada na observação da série.

## Melhorias da terceira rodada (uso real)

| Ideia | Status | Onde |
|---|---|---|
| Corrigir uma série já registrada durante o treino | ✅ | toque na série no modo treino → editar carga/reps/RIR/dor ou excluir |
| Botões visíveis de "Série extra" e "Encerrar exercício" | ✅ | antes ficavam escondidos no menu ⋯ |
| Reconhecimento ao bater recorde | ✅ | `logic/records.js` + store `achievements`: aviso na hora, resumo pós-treino, lista em Progresso e 🏆 no resumo semanal |
| Instrução de pegada, barra, cotovelo e abdômen | ✅ | `SETUP` em `data/exercises.js` (30 exercícios): linha rápida no modo treino + card completo na ficha, com o que muda em cada variação |
| Alternativa de máquina quando o aparelho está ocupado | ✅ | botão "🔁 Trocar máquina" direto na tela de treino (o recurso existia, estava escondido no menu) |
| Pergunta do joelho só em dias de perna/futebol | ✅ | `openReadinessSheet({ includeKnee })` — dias de superiores não perguntam mais |
| Atualização automática do app | ✅ | `main.js` detecta versão nova publicada e recarrega sozinho uma vez |

## Barra fixa em casa (quarta rodada)

| Item | Status | Onde |
|---|---|---|
| Exercícios de barra fixa | ✅ | `pull-up`, `chin-up`, `negative-pull-up`, `hanging-knee-raise`, `dead-hang` — ficha completa, pegada/posicionamento e ilustração própria |
| Progressão para a primeira barra | ✅ | suspensão → negativa (descida de 3–5 s) → supinada → pronada, encadeada pelas alternativas de cada exercício |
| Treinos em casa usando a barra | ✅ | Upper A/B/C em casa com barra e barra supinada; Lower A/B em casa com elevação de joelhos na barra |
| "O que eu tenho em casa" | ✅ | Ajustes → lista de equipamentos; sem barra fixa marcada, o modo em casa avisa e aponta as alternativas |
| Migração que respeita edições | ✅ | `seed.js` v3 só reescreve o treino em casa que continua idêntico ao de fábrica; treino editado fica intacto |

## Fotos reais das máquinas (quinta rodada)

26 fotos da academia entram em "Minha academia" já associadas aos exercícios
(`data/gym-equipment.js` + `assets/gym/`). Elas substituem a ilustração do
equipamento na ficha e no modo treino.

- identificadas por etiqueta na máquina: extensora, abdutora, multi-hip;
- identificadas pela imagem (marcadas com "confirmar" no app): as demais;
- fotos de área geral e com outras pessoas em quadro foram descartadas; uma foi
  recortada para tirar pessoas do fundo;
- a semente é idempotente: foto que você apagar ou reassociar não volta.

A polia alta do tríceps entrou depois, recortada de uma foto de área que eu
tinha descartado — o recorte pega só a coluna de cabos, sem ninguém no quadro.

Uma sexta rodada trouxe mais 5 fotos, da área da academia que dá para a rua:
puxada de braços articulados, duas barras assistidas lado a lado, remada de
placas com apoio para o peito, máquina de quadril com selim e rosca scott na
máquina. Duas delas foram recortadas para tirar pessoas do quadro. São 31 no
total.

**Nenhuma foto ficou de fora.** Na oitava rodada você pediu para usar todas,
inclusive as que tinham pessoas, desfocando-as se possível. As 4 que eu havia
descartado entraram: a fileira de barras guiadas (Smith), o par abdutora +
adutora, a máquina "exTender" vista de trás e a foto de área ao lado da quadra.
São **40 fotos e 40 associações** — uma para cada imagem enviada. (Na décima sexta rodada, 9 delas se revelaram duplicadas e saíram: ver abaixo.)

Sobre pessoas em quadro: o método passou a ser desfoque por região, não recorte.
O recorte tirava junto os braços das máquinas, que é justamente o que permite
reconhecê-las. Todas as fotos publicadas foram conferidas visualmente depois do
desfoque.

Uma sétima rodada trouxe mais 5 (36 no total): voador de braços vermelhos,
supino inclinado de placas, banco inclinado com barra, banco em frente à polia e
o crossover Alfa 2050 de frente. Aqui as duas fotos com pessoas ao fundo foram
**desfocadas** em vez de recortadas: o recorte tirava junto os braços da
máquina, que é justamente o que permite reconhecê-la.

Exercício do programa ainda sem foto: supino reto na máquina. A remada com apoio
do peito e o posterior de ombro saíram da lista — elevação
lateral e rosca martelo, que eu tinha listado antes, são com halteres e não
dependem de aparelho específico. A tela "Minha academia" calcula essa lista
sozinha a partir do programa, então ela não depende de eu manter este texto em
dia.

## Alimentação (nona rodada)

O pedido original dizia "sem funcionalidades de dieta". Você mudou isso
explicitamente: proteína, água e calorias são o que sustenta o treino, e viraram
uma aba própria. O que ficou:

- **Água em um toque** — copo (250 ml), garrafa (500 ml) ou litro. A meta sai de
  35 ml/kg **mais** o treino do dia: o planejador diz se há musculação, cardio ou
  futebol, e a meta sobe junto.
- **Refeições por medida caseira** — 7 horários (café, lanches, almoço,
  pós-treino, jantar, ceia). Você busca "frango", escolhe "1 filé médio" e
  pronto: nada de balança. O app abre no horário provável pelo relógio.
- **75 alimentos embutidos** (`data/foods.js`), agrupados: proteínas,
  carboidratos, feijões, laticínios, frutas, legumes, gorduras, bebidas,
  suplementos e pratos prontos (marmita, x-salada, açaí, pão de queijo).
  Valores por 100 g de tabelas de composição.
- **Seus alimentos** — "Novo alimento" cadastra com os números do rótulo, que
  sempre ganham da tabela. Ficam salvos para as próximas vezes.
- **"Você registrou recentemente"** — os alimentos mais frequentes dos últimos
  30 dias aparecem antes de você digitar qualquer coisa.
- **Meta de proteína** — 1,6–2,2 g/kg é a faixa de referência para hipertrofia;
  a meta usa o piso e é editável. Sem peso registrado, o app diz isso em vez de
  inventar número.
- **Onde aparece** — cartão de proteína e água no Início, seção no resumo da
  semana (média só dos dias registrados) e gráfico de 14 dias na aba.
- **Exportação** — CSV item a item e CSV por dia; o JSON completo já pega tudo.

Limite mantido: o app **acompanha, não prescreve**. As metas são estimativas a
partir do seu peso, não uma dieta, e a tela diz isso e aponta nutricionista para
plano individual. Nenhuma recomendação de substância — a regra dos 100% natural
vale aqui também.

Dia sem registro não conta como zero em nenhuma média: em branco significa
desconhecido, e tratar como zero desanima sem motivo.

## Ciclos de treino e dor por exercício (décima rodada)

Duas perguntas suas viraram funcionalidade.

**"Com problema no joelho, ainda vale fazer leg press?"** — nenhum app pode
responder isso no abstrato, e este não vai fingir que pode. O que dá para fazer
é responder com os seus próprios registros: `/joelho` ganhou a seção **Dor por
exercício**, que soma a dor que você anotou em cada série e compara com a sua
média nos outros exercícios de perna — não com uma tabela. Um exercício só ganha
leitura depois de 6 séries (`MIN_SETS_FOR_READING`): menos que isso fala do dia,
não do exercício. O rótulo é deliberadamente conservador ("acima do seu normal",
nunca "pare"), e o texto manda levar a tela à consulta.

**"Não é ruim fazer sempre o mesmo treino?"** — é meio mito e meio verdade, e o
app agora explica os dois lados em `/ciclo`. O que faz crescer é sobrecarga
progressiva, não novidade; trocar toda semana impede saber se você ficou mais
forte. Mas variar poupa a articulação, atinge porções diferentes do músculo e
evita enjoo. A conciliação implementada: **o padrão fica, a variante gira** —
blocos de 4 a 12 semanas (padrão 6), com adaptação, acúmulo, semana pesada e
deload, e sugestão de rotação só no fim.

Regras da rotação (`logic/cycle.js`), em ordem:

1. só sugere alternativas já cadastradas do exercício, que respeitam o mesmo
   padrão de movimento;
2. nunca sugere uma alternativa com `kneeRisk` maior que a do exercício atual;
3. nunca sugere trocar **para** um exercício que os seus registros mostram acima
   do seu normal de dor;
4. exercício com dor acima do normal ou com carga travada há 3+ semanas sobe ao
   topo com o motivo escrito;
5. exercício em que a carga está subindo entra em "estes eu não mexeria".

Nada é aplicado sozinho: a troca é um toque seu, e o histórico do exercício
antigo continua salvo — voltando a ele, as cargas antigas estão lá.

## Cardio de intensidade, core e volume (décima primeira rodada)

Você corrigiu duas coisas: não é iniciante (treina há 3–4 meses) e o cardio
estava fraco. O áudit do programa confirmou, e foi pior do que parecia.

**Cardio — nenhum plano passava de RPE 4/10.** Não havia nada de limiar nem
intervalado no app inteiro. Para quem joga futebol toda semana, é subdosado.
Entraram quatro sessões:

| plano | RPE | para quê |
|---|---|---|
| Intervalos 4×4 — 40 min | 8–9 nos blocos | VO₂máx. A mais forte da semana |
| Limiar (tempo) — 35 min | 6–7 | 20 min de ritmo forte constante |
| 10-20-30 — 30 min | 5 a 9 | intervalado curto, quando o tempo aperta |
| Zona 2 longa — 50 min | 4–5 | base aeróbica |

A Zona 2 de quarta também subiu de RPE 3–4 para 4–5 e de 30 para 35 min: o que
estava lá era caminhada, não Zona 2. O domingo sem futebol passou de Zona 2 a
intervalado 4×4 — nas semanas **com** jogo, o próprio jogo é a sessão forte, e o
planejador agora avisa quando um cardio forte cai na véspera de jogo ou no mesmo
dia dele (`isHardPlan`, que lê o RPE do próprio plano — planos que você criar
entram na conta sozinhos).

Todos os planos fortes trazem a versão sem impacto (bicicleta, elíptico, remo)
com o mesmo RPE, por causa do joelho.

**Core — a causa do problema era estrutural.** "Abdominal na polia" e "elevação
de joelhos na barra" existiam na biblioteca e **não estavam em nenhum treino**.
Core saiu de 10 para 25 séries por semana, presente nos cinco treinos, com seis
exercícios novos: prancha lateral, elevação de pernas na barra, pallof press
(anti-rotação — o que mais transfere para o futebol), abdominal infra, rollout e
hollow hold. As alternativas ligam todos numa progressão do mais fácil ao mais
difícil.

**Volume — duas lacunas reais.** Tríceps tinha 5 séries por semana e o Upper B
não tinha exercício de tríceps nenhum; bíceps tinha 7. A faixa que produz
crescimento é ~10–20. Tríceps foi para 10 e bíceps para 9. Costas (19), ombros
(15) e peito (11) já estavam bem e não foram mexidos.

**Nível no perfil** (`iniciante` / `intermediario` / `avancado`): o app deixa de
supor que você está começando.

Migração v5: só reescreve o treino que ainda está idêntico ao de fábrica.
Verificado com um banco onde o Upper C havia sido editado — ele ficou intocado
enquanto os outros quatro receberam o core novo.

## Tempo, core no chão e cardio fora da esteira (décima segunda rodada)

**Tempo por treino.** Você disse que tem 1h por dia, no mínimo 30 min. O perfil
ganhou `sessionMinutes` (padrão 60) e `logic/duration.js` estima cada treino
série a série: tempo de execução + descanso + 1 min de transição por exercício.
O card de hoje mostra "⏱ ~X min" e, quando passa, diz o que fazer — e a ordem
importa: **encurtar descanso de isolador primeiro, cortar série por último**, e
nunca a do primeiro exercício, que é o que mais rende. A lista em Programa
mostra a duração de cada treino.

Como ficou (orçamento de 60 min): Upper A 60, Lower A 52, Upper B 46 + 35 de
cardio, Upper C 47, Lower B 44 + 25 de cardio. Quarta e sábado passam de 1h por
causa do cardio — é o dia de escolher entre encurtar descanso ou fazer o cardio
em outro momento.

**Core no chão.** Você pediu abdômen fora das máquinas. Dois exercícios novos
(elevação de pernas no solo e abdominal bicicleta) e, mais importante, **os três
treinos de casa que não tinham core nenhum passaram a ter** — o Upper A, B e C
em casa estavam sem abdômen. Dos 12 exercícios de core, 10 são de chão ou barra
e só 2 dependem de máquina; todo item de máquina tem o equivalente de chão no
topo das alternativas.

**Cardio fora da esteira.** `CARDIO_MACHINES` descreve esteira, elíptico e
simulador de escadas: impacto, como regular e o que isso significa para o
joelho. Cada plano forte traz instrução específica por aparelho, e a tela de
cardio ganhou o seletor — a escolha fica salva. O elíptico é apontado como
primeira opção em dia de joelho sensível (zero impacto), e a escada leva o aviso
de não se apoiar no corrimão, que falseia o esforço.

## Descanso e fim de semana (décima terceira rodada)

**O descanso de 2:30 entre exercícios era um bug meu.** O modo treino disparava
o mesmo cronômetro ao terminar a última série de um exercício, antes do
seguinte. Você via 2:30 parado só para trocar de aparelho. Agora são duas coisas
separadas:

- **entre séries do mesmo exercício** — continua o tempo do programa (180 s no
  supino, 150 s na puxada…), porque é ele que sustenta a carga na série
  seguinte;
- **ao trocar de exercício** — `restBetweenExercisesSec`, **1 min por padrão**,
  ajustável de 0 a 3 min.

Ajustes também ganhou **"Ritmo entre séries"** (programado / mais rápido / bem
rápido), que multiplica o descanso entre séries por 1, 0,75 ou 0,5. O texto na
tela diz o custo com franqueza: em exercício pesado, descanso curto derruba a
carga da série seguinte, e carga é o que puxa o crescimento; em isolador o custo
é pequeno. Quem encurta, encurta os pequenos.

**Sábado e domingo mais pesados**, já que nesses dias você não tem hora. Usei o
espaço para fechar a lacuna real do programa, que era quadríceps:

| músculo | antes | depois |
|---|---|---|
| Quadríceps | 8 | **12** |
| Panturrilha | 6 | **10** |
| Ombros | 15 | **18** |
| Tríceps | 10 | **13** |
| Bíceps | 9 | **12** |
| Glúteos | 9 | **12** |
| Core | 25 | **31** |

Sábado (Lower B) foi de 44 para 68 min: entrou cadeira extensora em repetições
altas — volume de quadríceps sem carga pesada no joelho —, uma série a mais de
leg press e de panturrilha, e braço direto, que em sábado não atrapalha dia
nenhum.

Domingo sem futebol deixou de ser só cardio: virou **intervalado + acessórios**,
nessa ordem. Os acessórios são de baixa fadiga de propósito (posterior de ombro,
abdutora, panturrilha, pallof, prancha lateral) — nenhum deles compromete o
Upper A de segunda. A ordem é garantida pela flag `cardioFirst` no template, que
faz o planejador pôr o cardio na frente quando ele é o treino principal do dia.

## Complementos do dia (décima quarta rodada)

Sua proposta: ter o treino do dia fixo, e ao terminar poder somar um bloco
extra — cardio, abdômen — no dia em que sobra tempo. É uma boa separação, e
resolve um problema que o app tinha: sem ela, "sobrou tempo hoje" só podia
virar mudança permanente no programa, que é o que atrapalha a progressão.

Duas coisas passam a ser distintas:

- **treino do dia** — fixo, progride com carga, sustenta o ciclo de blocos. É
  nele que a progressão dupla funciona, porque você repete o mesmo exercício
  semana após semana e compara;
- **complemento** — do dia e só do dia. Entra quando sobrou tempo, sai quando
  não sobrou, e não muda o programa.

Onze blocos em `data/extras.js`: três de abdômen (chão, barra, anti-rotação),
braço, ombro/posterior, panturrilha, costas, três de cardio e mobilidade. Cada
um declara o que treina, quanto dura, o que exige e um custo de fadiga de 0 a 3.

`logic/extras.js` filtra o que faz sentido **hoje**, e nesta ordem:

1. joelho fora do padrão → fora tudo que carrega o joelho;
2. jogo amanhã → fora fadiga ≥ 2;
3. jogou hoje → fora fadiga ≥ 2;
4. já fez cardio hoje → só mobilidade;
5. grupo que o dia já cobre desce para o fim — e essa regra **ganha** da de
   ponto fraco: um grupo pode ser o mais fraco da semana e ainda assim ser o
   pior lugar para pôr volume hoje, se hoje já é o dia dele;
6. o grupo com menor volume semanal sobe, quando hoje não o treina.

O que não cabe hoje **aparece assim mesmo**, com o motivo. Esconder a razão
transforma o app em caixa-preta, e o motivo costuma ser a informação mais útil.

**Guarda-corpo contra volume escondido.** Se o mesmo complemento aparece 3× em
7 dias, o app avisa: deixou de ser complemento e virou volume fixo — que, por
estar fora do programa, a progressão de carga não enxerga e o ciclo de blocos
não conta. A sugestão é promovê-lo a exercício do programa.

As séries do complemento são gravadas como quaisquer outras: contam para
volume, recordes, relatório semanal e promessa do dia. A sessão fica marcada
com `extraId` e sem `templateId`, então não interfere na progressão programada.

## Programa híbrido de 12 semanas — Time Híbrido (décima sétima rodada)

Base técnica: a planilha personalizada do Time Híbrido (93 páginas; nenhum
dado pessoal dela foi copiado para o código). Implementado em
`data/hybrid.js` (programa, fichas por etapa, corrida, técnicas),
`logic/hybrid-progress.js` (evolução e avaliação do ciclo) e `/hibrido`.

| # | Pedido | Status | Onde / observação |
|---|---|---|---|
| 2 | Análise integral do PDF | ✅ | exercícios, séries/reps por semana, técnicas, etapas, aquecimentos, Tabata, corrida 3 km, zonas Z1–Z5 e 35 links de vídeo extraídos |
| 3 | Reformulação dos treinos com os exercícios da planilha | ✅ | 18 fichas (6 dias × 3 etapas); adaptações marcadas item a item (`adapted`) |
| 4 | Nova divisão semanal com as regras do futebol | ✅ | seg peito/ombros/bíceps + corrida · ter pernas moderado · qua costas/tríceps · qui futebol · sex peito/costas/ombros · sáb pernas · dom braços + Zona 2 opcional |
| 5 | Remoção dos questionários do joelho | ✅ | sem check pré-treino, sem escala de dor na série, sem pergunta do dia seguinte, sem bloqueio de progressão; registros antigos guardados em Ajustes → Registros antigos do joelho |
| 6 | Periodização 12 semanas, novo ciclo | ✅ | etapas Base/Consolidação/Alvo, metas 15-12-10-15 · 12-10-8-12 · 10-8-6-10; avaliação e "Iniciar novo ciclo" em `/hibrido` |
| 7 | Prioridade de tronco e volumes de referência | ✅ | por semana: peito 15, costas 17, ombros 13–14, bíceps 9, tríceps 7, posterior 7, panturrilha 7, core 7; quadríceps 14 (acima da faixa 8–12, ver decisões) |
| 8 | Seletor 30/40/60/90/120 recalculando tudo | ✅ | seleção e séries por prioridade, descanso de isoladores reduzido e bi-sets automáticos em 30–40 min, aquecimento por duração, corrida só inteira |
| 9 | Técnicas avançadas | ✅ | pirâmide, drop-set (2 quedas), 6 pesado + 12 leve, bi-set com navegação automática, Tabata com cronômetro; etapas registradas separadamente |
| 10 | Aquecimento específico | ✅ | vídeos da planilha (superiores, inferiores + 4×15 agachamento) + séries preparatórias por intensidade da semana |
| 11–12 | Cardio híbrido e esteira guiada | ✅ | corrida da planilha na segunda, Zona 2 no domingo, prova 3 km no domingo da semana 12; zonas, %FCmáx, bpm, velocidades aprendidas, inclinação até 15% |
| 13 | Progressão adaptativa | ✅ | `smartProgression`: progressão dupla, meta da semana pelo 1RM estimado, queda de desempenho, carga travada |
| 14 | Biblioteca com vídeos | ✅ | 23 exercícios novos; vídeo original em 35 exercícios/aquecimentos |
| 15 | Inteligência de volume | ✅ | compensação parcial (+1 série, até 2 por grupo) de peito/costas/ombros quando um treino da semana foi mais curto |
| 16 | Descanso sem penalidade | ✅ | "😴 Descanso hoje": dia neutro na sequência |
| 18 | Dashboard de evolução | ✅ | card do programa no Início + `/hibrido` |

Decisões técnicas:
- A planilha prevê 3 corridas (ter, qui, sáb) e 5 fichas sem dia fixo. Com
  futebol na quinta e pernas ter/sáb, ficou 1 corrida da progressão (segunda,
  a sessão mais exigente da semana) + Zona 2 leve no domingo. As outras
  sessões da semana ficam acessíveis no cardio guiado.
- Terça é a versão moderada das pernas (3 séries, RIR 3, sem pirâmide); o
  treino completo da planilha fica no sábado. Ainda assim o quadríceps soma 14
  séries (a planilha, nas etapas 2–3, soma 24).
- A planilha não informa descanso: o app usa 2 min nos compostos e 60–75 s nos
  isoladores (ajustáveis).
- Inconsistências da planilha: ficha E das semanas 7–12 com o rótulo da semana
  anterior (e sem a da semana 12), extensora sem repetições na semana 6, links
  vazios no face pull e link duplicado na semana 4.

## Fotos da academia revisadas (décima sexta rodada)

Você encontrou o crucifixo e o posterior de ombro com a mesma foto. A revisão
das 40 fotos achou o problema maior: **9 eram cópia exata (ou quase) de outra
foto com nome diferente**, e por isso exercícios distintos mostravam a mesma
máquina. Ficaram **31 fotos, uma máquina cada**:

- a máquina vermelha que aparecia no crucifixo e no posterior de ombro é um
  supino de placas (encosto em pé, pegadores na altura do peito, suporte de
  anilhas) — foi para "Supino reto na máquina", que não tinha foto;
- "panturrilha sentada" foi para o exercício novo de panturrilha sentada, e
  "glúteo na máquina" (máquina de coice com apoio de joelho) para o coice;
- sem foto real agora: crucifixo na máquina, posterior de ombro e remada com
  apoio do peito. Eles mostram a ilustração própria do app. Não usei foto da
  internet: quase toda foto de academia tem direito autoral, e uma foto
  genérica mostraria outra máquina, não a da sua academia. Fotografe a
  máquina em "Minha academia" (botão 📷 no modo treino) e ela substitui a
  ilustração na hora.

A migração apaga só os registros que vieram de fábrica e continuam como
vieram; foto que você trocou ou reassociou fica como está.

## Aquecimento inteligente, joelho e Projeto Casamento (décima quinta rodada)

| # | Pedido | Status | Onde |
|---|---|---|---|
| 1 | Preparação específica por tipo de treino (peito, costas, ombros, braços, pernas) | ✅ | `logic/warmup.js`, `data/warmup.js` |
| 2 | Temporizadores de aquecimento, imagens e instruções por etapa | ✅ | `ui/views/prep.js` (ANTES DE COMEÇAR → INICIAR PREPARAÇÃO → PREPARAÇÃO CONCLUÍDA → INICIAR MUSCULAÇÃO) |
| 3 | Séries preparatórias com cargas menores | ✅ | calculadas da última carga (40/60/80 %), marcáveis, fora do volume |
| 4 | Integração com 30 / 40 / 60 / 90 / 120 min | ✅ | `logic/budget.js` + seletor no Início. Ex.: Upper B em 60 min → 7 preparação · 41 musculação · 12 cardio; Lower A → 10 · 42 · 5 de volta à calma |
| 5 | Biblioteca visual de fortalecimento | ✅ | 11 exercícios novos (isometria na extensora, parede, agachamento espanhol, declive, leg press unilateral, panturrilha sentada/unilateral, coice e abdução na polia, miniband, concha) com ilustração própria; `/joelho/fortalecimento` |
| 6 | Registro de dor: 0–10, local, durante/após/dia seguinte, inchaço, rigidez, instabilidade, escadas | ✅ | check do joelho ampliado + respostas rápidas por exercício e no dia seguinte |
| 7 | Gráficos dor × data, × exercício, × carga, × futebol, × volume semanal | ✅ | `/joelho` |
| 8 | Recomendar interromper a progressão com piora relevante/persistente | ✅ | `kneeStatus` (`stopProgression`, `seekProfessional`); nenhuma nota de dor vira autorização |
| 9 | Progressão gradual, uma variável por vez | ✅ | `evaluateKneeExercise` + aviso quando carga e amplitude sobem juntas |
| 10 | Futebol: quinta fixo, domingo opcional, quarta sem perna pesada, sábado ajusta | ✅ | regras já existentes + aquecimento de campo e resposta pós-jogo |
| 11 | Cardio adaptado: caminhada, bicicleta, esteira com inclinação individual | ✅ | seletor de aparelho, teto de inclinação, histórico de sintomas, check antes do cardio |
| 12 | Relatório semanal em PDF | ✅ | `/joelho/relatorio`, gerador próprio em `core/pdf.js` |
| 13 | Atualizar orientações médicas | ✅ | `/medico` ganhou progressão liberada/não, frequência, amplitude/carga, futebol |
| 14 | Projeto Casamento + indicadores do tronco no Início | ✅ | `logic/project.js`, `/projeto`: supinos, puxada, remada, desenvolvimento, peito, braço, abdômen, fotos |
| 15 | 3 estímulos de superiores; peito 10–14 e costas 12–16 séries | ✅ | peito 11 → 13 (Upper B ganha crucifixo), costas 19 → 16 (sai a puxada unilateral, remada do Upper C 3 → 2), posterior de ombro no Upper C |
| 16 | Persistência e preservação dos dados | ✅ | IndexedDB v4 (store `kneeResponses`), migração v7 só reescreve treino não editado — testada com banco da versão anterior |

Decisão sobre os exemplos de tempo: o exemplo "60 min de superiores = 7 + 40 +
13 de cardio" vale para a quarta (Upper B tem cardio programado). Na segunda e
na sexta, sem cardio no programa, o tempo vai para a musculação e o cardio
entra como opcional a partir de 1h30 — cortar 20 min de tronco para encaixar
cardio iria contra a prioridade estética do projeto.

## Pendências assumidas nesta versão

1. **Imagens fotográficas dos exercícios** — o app entrega ilustrações próprias
   (SVG, offline). Fotos reais entram por "Minha academia" (suas fotos) ou pelo
   cadastro de imagem externa com licença e crédito. Nenhuma imagem de terceiros
   foi embutida.
2. **Splash screens específicas do iOS** — o iOS usa ícone + cor de fundo. Gerar
   os `apple-touch-startup-image` por modelo é opcional e ficou de fora.
3. **Notificações/lembretes** — PWA no iOS tem suporte limitado e exige
   permissão + app instalado; não implementado.
4. **Sincronização em nuvem / multi-dispositivo** — por escolha de projeto os
   dados são locais. A migração é feita por backup JSON.
5. **Integração com Apple Health / relógio** — frequência cardíaca, distância e
   calorias são digitadas manualmente.
6. ~~**Banco de alimentos na nutrição**~~ — **resolvido na v11.** A aba
   Alimentação traz 75 alimentos do dia a dia brasileiro com medida caseira,
   busca, registro por refeição, água em um toque e meta de proteína calculada
   do peso. Ver a seção "Alimentação" abaixo.
7. **Alertas sonoros com a tela bloqueada** — o app usa wake lock para manter a
   tela acesa durante treino e cardio; com o aparelho bloqueado o iOS suspende o
   áudio (limitação do sistema, não do app). O cronômetro continua correto porque
   é calculado por timestamp.
