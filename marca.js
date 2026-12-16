/* MARCA: tudo o que muda de um hub para outro está neste arquivo, em marca.css, no <head> do index.html e em assets/.
   Os outros arquivos (plataforma, dados, arte, app) são o motor e servem para qualquer marca. */
const MARCA = {
  id: 'ec', /* prefixo do que fica salvo no navegador; não mudar depois de publicado */
  slug: 'english-calls', /* nome dos arquivos baixados */
  nome: 'English Calls',
  quem: 'da escola English Calls', /* completa "publicações de Instagram ..." nos pedidos à IA */
  instagram: 'english.calls',
  hub: 'https://claude.ai/artifact/VhyPYDto2JqmJ9nqvvMcU5',
  assinatura: 'English Calls\nWhatsApp - 19 99676-1223\n#englishclasses',
  fonte: 'Montserrat',
  fontePagina: 'https://fonts.google.com/specimen/Montserrat',
  citacoes: true, /* false retira o layout de citação e as regras de retrato */
};

/* ---------- arte ---------- */
/* cores usadas pelos layouts: principal (faixas, ícones sobre branco) e apoio */
MARCA.cor = { principal: '#5F57A1', apoio: '#ABA4D1' };
/* temas das lâminas. O primeiro é o padrão. claro: fundo claro, usa o logo colorido. simbolo: cores do símbolo ampliado no fundo sem foto.
   As chaves ficam gravadas nos posts: não renomear depois de publicado. */
MARCA.temas = {
  roxo: { n: 'Roxo', bg: '#5F57A1', ink: '#fff', alt: '#ABA4D1', simbolo: ['#7069AE', '#5F57A1'] },
  lilas: { n: 'Lilás', bg: '#ABA4D1', ink: '#fff', alt: '#5F57A1', simbolo: ['#BDB7DC', '#ABA4D1'] },
  branco: { n: 'Branco', bg: '#fff', ink: '#5F57A1', alt: '#ABA4D1', simbolo: ['#EAE8F4', '#fff'], claro: true },
};
MARCA.temaLista = 'branco';
/* símbolo em vetor, caixa de 100 x 100: contorno e miolo (opcional) */
MARCA.simbolo = ['M36 2H66C86 2 98 15 98 36V54C98 66 94 75 88 81C89 85 93 87 98 88C92 93 82 93 76 90C73 91 70 92 66 92H36C14 92 2 78 2 56V36C2 14 14 2 36 2Z',
  'M30 11H62C74 11 80 19 80 31V54C80 66 73 73 61 73L27 72C15 72 8 64 8 52V31C8 18 17 11 30 11Z'];
/* quando usar cada layout, na linguagem da marca; completa ou troca o texto padrão do motor */
MARCA.layouts = {
  capa: { n: 'Capa de vocabulário', uso: 'abre carrossel de vocabulário; título de 1 a 3 palavras e complemento como VOCABULARY' },
  lista: { n: 'Lista de termos', itens: 'Termo e definição', uso: '4 termos com definição curta em inglês' },
  cta: { uso: 'oferta ou convite para a aula experimental; foto em tela cheia ou fundo da marca' },
};
MARCA.estiloImagem = "Digital oil painting, cinematic warm light, rich purple and amber tones, visible soft brush strokes. The main subject's face is fully visible in the upper third of the frame; the lower third is darker and uncluttered. No text, letters or logos anywhere, screens show no writing.";

/* fotos próprias da marca: fx e fy são o ponto de interesse */
MARCA.fotos = [
  ['m-biblioteca', 'biblioteca', 'Mulher sorrindo com notebook em biblioteca, luz quente', .2],
  ['m-fones', 'fones', 'Jovem de fones estudando no computador à noite, plantas e cidade', .5],
  ['m-estante', 'estante', 'Mulher sorrindo digitando no escritório, estante de pastas, pintura', .85],
  ['m-neon', 'neon', 'Mulher de óculos no computador, cidade à noite, luz roxa'],
  ['m-executiva', 'executiva', 'Executiva sorrindo no computador, luz de abajur, trabalho'],
  ['m-presente', 'presente', 'Mulher rindo segurando presente, festa, celebração, desconto'],
  ['m-halloween', 'halloween', 'Homem de terno com cabeça de abóbora em cemitério, Halloween'],
].map(([id, f, nome, fx]) => ({ id, fx, src: `assets/foto-${f}.jpg`, nome, marca: true }));

/* ---------- citações: retratos ---------- */
/* Retratos em domínio público (Wikimedia Commons). Os demais entram pelo banco de fotos, só quando uma citação pede. */
MARCA.autores = [
  { id: 'a-tennyson', autor: 'Alfred Tennyson', alias: ['Alfred Lord Tennyson', 'Lord Tennyson'], src: 'assets/autor-tennyson.jpg', nome: 'Alfred Tennyson, foto do estúdio Elliott & Fry', fx: .5, fy: .5, rosto: { rt: .15, rq: .4, re: .38, rd: .73 }, fonte: 'https://commons.wikimedia.org/wiki/File:Alfred,_Lord_Tennyson_by_Elliott_%26_Fry_-_Original.jpg' },
  { id: 'a-dickinson', autor: 'Emily Dickinson', src: 'assets/autor-dickinson.jpg', nome: 'Emily Dickinson, daguerreótipo, c. 1847', fx: .5, fy: .5, rosto: { rt: .04, rq: .45, re: .43, rd: .8 }, fonte: 'https://commons.wikimedia.org/wiki/File:Black-white_photograph_of_Emily_Dickinson2.png' },
  { id: 'a-alcott', autor: 'Louisa May Alcott', src: 'assets/autor-alcott.jpg', nome: 'Louisa May Alcott, foto do estúdio Warren, c. 1870', fx: .5, fy: .5, rosto: { rt: .045, rq: .56, re: .14, rd: .82 }, fonte: 'https://commons.wikimedia.org/wiki/File:Louisa_May_Alcott,_writer,_abolitionist,_and_Civil_War_nurse)_-_Warren%27s_Portraits,_465_Washington_St.,_Boston_LCCN2017660625.jpg' },
  { id: 'a-shelley', autor: 'Mary Shelley', src: 'assets/autor-shelley.jpg', nome: 'Mary Shelley, pintura de Richard Rothwell, 1840', fx: .5, fy: .5, rosto: { rt: .1, rq: .42, re: .36, rd: .67 }, fonte: 'https://commons.wikimedia.org/wiki/File:Mary_Wollstonecraft_Shelley_Rothwell.tif' },
];
/* Mais autores com retrato em domínio público.
   Arquivos conferidos no Wikimedia Commons (domínio público). Nada é baixado antes de uma citação pedir. */
MARCA.acervo = Object.entries({
  'Alfred Tennyson|Alfred Lord Tennyson|Lord Tennyson': 'Alfred,_Lord_Tennyson_by_Elliott_&_Fry_-_Original.jpg',
  'William Shakespeare': 'William_Shakespeare_by_John_Taylor,_edited.jpg',
  'Jane Austen': 'CassandraAusten-JaneAusten(c.1810)_hires.jpg',
  'Charlotte Brontë': 'Charlotte_Brontë_by_Patrick_Branwell_Brontë_restored.jpg',
  'Charles Dickens': 'Charles_Dickens_circa_1860s.png',
  'George Eliot': "George_Eliot,_por_François_D'Albert_Durade.jpg",
  'Emily Dickinson': 'Black-white_photograph_of_Emily_Dickinson2.png',
  'Oscar Wilde': 'Oscar_Wilde_by_Napoleon_Sarony._Three-quarter-length_photograph,_seated_(cropped).jpg',
  'Virginia Woolf': 'George_Charles_Beresford_-_Virginia_Woolf_in_1902_-_Restoration.jpg',
  'Ralph Waldo Emerson': 'Ralph_Waldo_Emerson_by_Josiah_Johnson_Hawes_1857.jpg',
  'Henry David Thoreau': 'Benjamin_D._Maxham_-_Henry_David_Thoreau_-_Restored.jpg',
  'Walt Whitman': 'Walt_Whitman_-_George_Collins_Cox.jpg',
  'Edgar Allan Poe': 'Edgar_Allan_Poe,_circa_1849,_restored,_squared_off.jpg',
  'Benjamin Franklin': 'Joseph_Siffrein_Duplessis_-_Benjamin_Franklin_-_Google_Art_Project.jpg',
  'Abraham Lincoln': 'Abraham_Lincoln_O-77_matte_collodion_print.jpg',
  'Frederick Douglass': 'Frederick_Douglass_(circa_1879)_(cropped).jpg',
  'Robert Louis Stevenson': 'Robert_Louis_Stevenson_by_Henry_Walter_Barnett_bw.jpg',
  'William Blake': 'William_Blake_by_Thomas_Phillips.jpg',
  'William Wordsworth': 'Wordsworth_on_Helvellyn_by_Benjamin_Robert_Haydon.jpg',
  'John Keats': 'John_Keats_by_William_Hilton_circa_1822_02.jpg',
  'Percy Bysshe Shelley|Percy Shelley|P. B. Shelley': 'Percy_Bysshe_Shelley_by_Alfred_Clint.jpg',
  'Nathaniel Hawthorne': 'Nathaniel_Hawthorne_by_Brady,_1860-64.jpg',
  'Herman Melville': 'Herman_Melville_by_Joseph_O_Eaton.jpg',
  'Henry James': 'Henry_James_by_John_Singer_Sargent_cleaned.jpg',
  'Edith Wharton': 'Edith_Newbold_Jones_Wharton_(cropped_02).jpg',
  'Mary Wollstonecraft': 'Mary_Wollstonecraft_Portrait.jpg',
  'Harriet Beecher Stowe': 'Beecher-Stowe.jpg',
  'Jack London': 'Jack_London_young.jpg',
  'Rudyard Kipling': 'Rudyard_Kipling_(portrait).jpg',
  'Theodore Roosevelt': 'Theodore_Roosevelt_by_the_Pach_Bros_(4x5_cropped)_(3).jpg',
  'Samuel Johnson': 'Samuel_Johnson_by_Joshua_Reynolds.jpg',
  'Henry Wadsworth Longfellow|Henry Longfellow': 'Henry_Wadsworth_Longfellow,_photographed_by_Julia_Margaret_Cameron_in_1868.jpg',
  'Willa Cather': 'Cather_Van_Vechten.jpg',
  'Ella Wheeler Wilcox': 'Ella_W._Wilcox_LCCN2014709802_(cropped).jpg',
  'F. Scott Fitzgerald|Scott Fitzgerald': 'F._Scott_Fitzgerald_(1921_portrait_-_crop)_Retouched.jpg',
}).map(([n, arq]) => ({ nomes: n.split('|'), arq }));

/* ---------- identidade visual ---------- */
MARCA.logos = [['horizontal', 'cor', 'Horizontal, colorido', 'Fundos claros'], ['horizontal', 'branco', 'Horizontal, branco', 'Fundos roxos, lilases ou fotos'], ['vertical', 'cor', 'Vertical, colorido', 'Espaços quadrados'], ['vertical', 'branco', 'Vertical, branco', 'Fundos roxos, lilases ou fotos'], ['icone', 'cor', 'Símbolo, colorido', 'Avatar e artes claras'], ['icone', 'branco', 'Símbolo, branco', 'Assinatura dos posts']];
MARCA.paleta = [['Roxo', '#5F57A1', 'Principal: fundos, títulos e faixas', '#fff'], ['Lilás', '#ABA4D1', 'Apoio: fundos e blocos', '#1d1936'], ['Branco', '#FFFFFF', 'Listas e textos', '#262145'], ['Grafite', '#434343', 'Texto corrido', '#fff'], ['Preto', '#000000', 'Degradê de fotos', '#fff']];
MARCA.textos = {
  logo: 'Deixe em volta do logo um respiro igual à altura da letra “e”. Não distorça, não gire e não troque as cores.',
  fundoLogo: '#5F57A1', /* atrás das versões brancas */
  tipoGrande: 'New<br>words',
  tipos: [['Título, Black 900', 900, 'Business English'], ['Complemento, Bold 700 em maiúsculas', 700, 'VOCABULARY'], ['Citação, SemiBold 600', 600, '“The beginning is always today.”'], ['Definição, Medium Italic 500', 'i', 'Someone who actively pursues their goals.'], ['Apoio, Medium 500', 500, 'Agende uma aula experimental gratuita.']],
  modelosEd: 'Quotes, Vocabulary e Business English, montadas a partir dos posts de janeiro de 2025.',
  exemploEd: 'Ex.: False friends',
};
/* uma lâmina de exemplo por layout */
MARCA.exemplos = [
  { layout: 'frase', t: '"The beginning is always today."', s: 'Mary Shelley', tema: 'roxo', foto: 'a-shelley' },
  { layout: 'capa', t: 'Business', s: 'Vocabulary', tema: 'roxo', foto: 'm-executiva' },
  { layout: 'destaque', t: 'Business English', s: 'Seja fluente em inglês e alavanque sua carreira', tema: 'roxo', foto: 'm-estante' },
  { layout: 'texto', t: 'Aulas particulares e online, para alunos de todos os níveis.', s: '', tema: 'roxo', foto: 'm-biblioteca' },
  { layout: 'lista', t: '', itens: [{ t: 'Gym rat', d: 'A person who spends a lot of time working out at the gym.' }, { t: 'Swole patrol', d: 'A group of fitness enthusiasts focused on building muscle and strength.' }, { t: 'Cardio bunny', d: 'Someone who primarily focuses on cardiovascular exercises like running or cycling.' }, { t: 'Gainz train', d: 'The journey of making progress in fitness, particularly in building muscle.' }], tema: 'branco' },
  { layout: 'blocos', t: 'Nossas aulas de Business English foram projetadas para você estar confortável com o uso do idioma em ambiente profissional.', itens: [{ t: 'Entrevistas de emprego' }, { t: 'Condução de reuniões' }, { t: 'Apresentações e relatórios' }, { t: 'Vocabulário especializado' }], tema: 'lilas' },
  { layout: 'cta', t: 'Aulas particulares no seu ritmo', s: 'Envie uma mensagem e agende uma aula experimental gratuita.', tema: 'lilas', foto: 'm-fones' },
  { layout: 'fim', t: '', tema: 'roxo' },
];

/* ---------- voz e regras ---------- */
MARCA.guia = `# English Calls: guia de estilo

Escola de inglês com aulas particulares e online, para todos os níveis. Site: englishcalls.com.br

## Cores
- Roxo #5F57A1: cor principal. Fundos, títulos sobre branco, faixas.
- Lilás #ABA4D1: cor de apoio. Fundos, metade "english" do logo.
- Branco #FFFFFF: fundos de lista e textos sobre roxo ou foto.
- Grafite #434343: texto corrido sobre branco.
- Preto #000000: só no degradê sobre fotos, de baixo para cima.
- Texto branco sobre lilás: apenas em corpo grande. Em texto pequeno, usar roxo sobre branco ou branco sobre roxo.

## Tipografia
- Montserrat em tudo.
- Título: Black 900, entrelinha 1.0 a 1.1.
- Citação: SemiBold 600. Autoria: ExtraBold 800.
- Termo de vocabulário: Bold 700 em maiúsculas. Definição: Medium Italic 500.
- Complemento de capa: Bold 700, maiúsculas, espaçamento 0.06em.
- Texto de apoio: Medium 500.

## Composição
- Margem de 10% nas laterais. Texto alinhado à esquerda, apoiado na base da arte.
- Foto em tela cheia, com rosto visível no terço superior e degradê preto na base.
- Símbolo "e" no balão branco, no alto à esquerda ou logo acima do título.
- Citações têm faixa roxa translúcida no rodapé e, ao fundo, sempre o retrato de quem escreveu a frase, em domínio público e alta resolução. O texto nunca cobre o rosto: o queixo fica sempre acima da primeira linha. Nunca usar modelo ou ilustração genérica.
- Foto sempre em tela cheia. Não dividir a arte em tira de foto e bloco de cor.
- Sem foto, o fundo é cor chapada com o balão do logo ampliado e cortado pela borda.
- Cantos de blocos levemente arredondados. Ícones em traço fino branco.
- Imagens: pessoas sorrindo, estudando ou trabalhando; foto ou ilustração pintada, luz quente ou noturna.

## Voz
- Próxima, positiva e direta. Faz uma pergunta ao leitor e convida para a ação.
- Vocabulário e citações em inglês; serviços e ofertas em português do Brasil.
- Legenda: gancho curto, um parágrafo de 2 a 3 frases com 1 ou 2 emojis, convite final.
- Não inventar preços, descontos, prazos, resultados ou depoimentos.

## Assinatura das legendas
`;
MARCA.css = `@import url('https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@0,400..900;1,500&display=swap');

:root {
  --ec-roxo: #5F57A1;
  --ec-lilas: #ABA4D1;
  --ec-branco: #FFFFFF;
  --ec-grafite: #434343;
  --ec-fonte: 'Montserrat', Arial, sans-serif;
  --ec-margem: 10%;
  --ec-raio: 12px;
  --ec-degrade: linear-gradient(to top, rgb(0 0 0 / .75), transparent 65%);
}

.ec-titulo      { font: 900 3rem/1.02 var(--ec-fonte); }
.ec-complemento { font: 700 1.35rem/1.1 var(--ec-fonte); text-transform: uppercase; letter-spacing: .06em; }
.ec-citacao     { font: 600 1.6rem/1.17 var(--ec-fonte); }
.ec-autoria     { font: 800 1.1rem/1.2 var(--ec-fonte); }
.ec-termo       { font: 700 1.25rem/1.15 var(--ec-fonte); text-transform: uppercase; color: var(--ec-roxo); }
.ec-definicao   { font: italic 500 .95rem/1.45 var(--ec-fonte); color: var(--ec-roxo); }
.ec-apoio       { font: 500 1.05rem/1.25 var(--ec-fonte); }

.ec-fundo-roxo  { background: var(--ec-roxo);   color: var(--ec-branco); }
.ec-fundo-lilas { background: var(--ec-lilas);  color: var(--ec-branco); }
.ec-fundo-claro { background: var(--ec-branco); color: var(--ec-roxo); }
.ec-bloco       { background: var(--ec-branco); color: var(--ec-lilas); border-radius: var(--ec-raio); }
.ec-bloco-linha { border: 2px solid var(--ec-branco); border-radius: var(--ec-raio); }
`;
/* regras de conteúdo que só valem para esta marca, somadas às do motor */
MARCA.regras = [
  'Vocabulário: escolha palavras e expressões que pessoas fluentes usam de verdade ao falar do assunto, ligadas diretamente a ele, e não repita termos já usados.',
];

/* ---------- editorias prontas, tiradas dos posts de janeiro de 2025 ---------- */
MARCA.editorias = [
  { titulo: 'Quotes', desc: 'Frases inspiradoras de escritoras e escritores de língua inglesa, sobre recomeço, coragem, liberdade e aprendizado. A legenda cita a pessoa autora e conecta a ideia à jornada de aprender inglês.', formato: 'estatico', prop: '4:5', idioma: 'Inglês', freq: 'semana', dias: [1], hora: '09:00', web: true, _refs: ['quote'],
    refTxt: 'Start Anew Today!\n\nAre you ready to embrace new beginnings and seize the day? Mary Shelley reminds us that every day is a fresh start, full of possibilities and opportunities to pursue our dreams! 🌅✨' },
  { titulo: 'Vocabulary', desc: 'Carrossel com 4 palavras, expressões ou gírias em inglês sobre um assunto específico. Se houver data ou assunto especial no mês, use esse. Quando não houver, alterne entre as categorias Business, Sports e Hobbies. A categoria só indica onde buscar o assunto e nunca aparece como tema: em Business, por exemplo, networking, negotiation ou remote work; em Sports, soccer, running ou gym; em Hobbies, cooking, photography ou gardening. Os 4 termos são os que se usam ao falar daquele assunto. Lâmina 1: capa com o nome do assunto. Lâmina 2: lista com 4 termos e definição curta em inglês. Lâmina 3: encerramento.', formato: 'carrossel', prop: '4:5', idioma: 'Inglês', freq: 'semana', dias: [4], hora: '09:00', web: false, _refs: ['vocab-1', 'vocab-2'],
    refTxt: 'Get Fit, Get Fluent!\n\nAre you ready to boost your fitness journey with new vocabulary? Learn the terms that will keep you motivated and informed on your path to health and wellness! 🏋️‍♀️🗣️' },
  { titulo: 'Business English', desc: 'Divulga as aulas particulares e online de Business English: entrevistas de emprego, condução de reuniões, apresentações e relatórios, vocabulário especializado. Termina com convite para agendar uma aula experimental gratuita.', formato: 'carrossel', prop: '4:5', idioma: 'Português', freq: 'quinzena', dias: [3], hora: '12:00', web: false, _refs: ['business-1', 'business-2'],
    refTxt: 'Você sente que o inglês está limitando seu crescimento na carreira?\n\nNo mundo corporativo, falar inglês é fundamental para se destacar e alcançar novas oportunidades 📈 Seja em reuniões, negociações ou apresentações, dominar o inglês pode ser a chave para sua próxima promoção!\n\nEnvie uma mensagem e agende uma aula experimental gratuita.' },
];
