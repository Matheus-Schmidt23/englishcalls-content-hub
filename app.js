/* Telas do Hub: início, identidade visual, calendário e editor. */
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const IC = { esq: 'M15 5l-7 7 7 7', dir: 'M9 5l7 7-7 7', mais: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6L6 18', baixa: 'M12 4v11M7 11l5 5 5-5M5 20h14', copia: 'M9 9h11v11H9zM5 15H4V4h11v1', lixo: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', volta: 'M9 14l-5-5 5-5M4 9h10a6 6 0 0 1 0 12h-3', ia: 'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 16v4M17 18h4', foto: 'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 4M15.500 9h.01', lapis: 'M4 20h4L19 9l-4-4L4 16z', parar: 'M7 7h10v10H7z', relogio: 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18' };
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
const ST = { revisar: 'A revisar', aprovado: 'Aprovado', fila: 'Na fila', agendado: 'Agendado', publicado: 'Publicado' };
/* agendamento: o Hub põe o post na fila; o Claude programa no Meta Business Suite e grava `status: agendado` com `noMeta`, uma cópia do que foi programado */
const CAMPOS_META = ['data', 'hora', 'legenda', 'prop', 'slides'];
const mudouNoHub = p => p.status === 'agendado' && !!p.noMeta && CAMPOS_META.some(k => !igual(p[k], p.noMeta[k]));
const rotulo = (p, id) => gerandoImg(id) ? faltaRetrato(p) ? 'Buscando retrato' : 'Gerando imagem' : faltaRetrato(p) ? 'Falta retrato' : faltaImagem(p) ? 'Falta imagem' : mudouNoHub(p) ? 'Reagendar' : ST[p.status] || ST.revisar;
const PEDIDO = `Agende a fila do Hub ${MARCA.nome} no Instagram pelo Meta Business Suite.`;
const naFila = () => [...base.posts.values()].filter(p => p.status === 'fila' || mudouNoHub(p)).length;
async function porNaFila(id, data, hora) {
  const p = base.posts.get(id); if (!p) return;
  if (await salvarPost(id, { ...p, data, hora, status: 'fila' })) { avisar('Na fila. Agora peça ao Claude para agendar.'); if (!previa.hidden && cal.sel === id) mostrarPrevia(id); }
}
function formAgendar(id) {
  const p = base.posts.get(id); if (!p) return; const falta = faltaRetrato(p);
  if (falta) return avisar(`Antes de agendar, falta o retrato de ${falta}.`);
  if (gerandoImg(id) || faltaImagem(p)) return avisar('Antes de agendar, gere a imagem que falta neste post.');
  abrirDlg(`<form class="dcorpo"><h2>Agendar no Instagram</h2><p>${esc(p.titulo)}, ${p.slides.length} ${p.slides.length === 1 ? 'imagem' : 'imagens'}, no perfil ${esc(MARCA.instagram)}.</p>
    <div class="prow"><label style="flex:1">Data<input type="date" id="g-data" required min="${hoje()}" value="${esc(p.data)}"></label><label style="flex:1">Horário<input type="time" id="g-hora" required value="${esc(p.hora || '09:00')}"></label></div>
    <p class="dica">O post entra na fila. O Claude programa a fila no Meta Business Suite quando você pedir, e mostra a prévia antes de confirmar.</p>
    <p id="g-erro" role="alert" style="margin:0"></p><div class="acoes"><button type="button" class="b" data-n>Cancelar</button><button class="b p">Colocar na fila</button></div></form>`);
  $('[data-n]', dlg).onclick = fechar;
  $('form', dlg).onsubmit = e => { e.preventDefault(); const d = $('#g-data').value, h = $('#g-hora').value;
    if (new Date(`${d}T${h}`) < Date.now() + 30 * 6e4) { $('#g-erro').textContent = 'Escolha um horário com pelo menos 30 minutos de antecedência.'; return; }
    if (new Date(`${d}T${h}`) > Date.now() + 29 * 864e5) { $('#g-erro').textContent = 'O Meta só aceita agendar com até 29 dias de antecedência.'; return; }
    fechar(); porNaFila(id, d, h); };
}
/* agenda de uma vez os aprovados do mês que está na tela */
const aprovadosMes = () => postsMes().filter(([, p]) => p.status === 'aprovado');
function impedeAgendar(id, p) { /* motivo para o post não entrar na fila agora, ou vazio */
  if (faltaRetrato(p)) return `Falta o retrato de ${faltaRetrato(p)}`;
  if (gerandoImg(id) || faltaImagem(p)) return 'Falta a imagem';
  if (!p.hora) return 'Falta o horário';
  const q = new Date(`${p.data}T${p.hora}`);
  if (q < Date.now() + 30 * 6e4) return 'A data já passou ou está muito próxima';
  if (q > Date.now() + 29 * 864e5) { const l = new Date(q - 29 * 864e5); if (l.getHours() || l.getMinutes()) l.setDate(l.getDate() + 1); return `Pode ser agendado a partir de ${l.getDate()} de ${MESES[l.getMonth()].toLowerCase()}`; }
  return '';
}
function formAprovados() {
  const ps = aprovadosMes().map(([id, p]) => [id, p, impedeAgendar(id, p)]), vao = ps.filter(x => !x[2]), nao = ps.filter(x => x[2]);
  const linha = ([id, p, m]) => `<li>${tagMini(id, p)}<span><b>${esc(p.titulo)}</b><small>${dataCurta(p.data)}${p.hora ? ', ' + esc(p.hora) : ''}</small>${m ? `<small>${esc(m)}</small>` : ''}</span></li>`;
  abrirDlg(`<div class="dcorpo"><h2>Agendar posts aprovados</h2>
    ${vao.length ? `<div><p><b>${vao.length} ${vao.length === 1 ? 'post vai' : 'posts vão'} para a fila do Instagram</b></p><ul class="apr">${vao.map(linha).join('')}</ul></div>` : '<p>Nenhum post aprovado deste mês pode ser agendado agora.</p>'}
    ${nao.length ? `<div><p><b>${nao.length} ${nao.length === 1 ? 'fica' : 'ficam'} de fora por enquanto</b></p><ul class="apr">${nao.map(linha).join('')}</ul>${nao.some(x => x[2].startsWith('Pode')) ? '<p class="dica">O Meta só aceita agendar com até 29 dias de antecedência. Esses posts continuam aprovados.</p>' : ''}</div>` : ''}
    ${vao.length ? '<p class="dica">O Hub copia o pedido. Cole na conversa com o Claude, que programa a fila no Meta Business Suite.</p>' : ''}
    <div class="pe"><button class="b" data-n>${vao.length ? 'Cancelar' : 'Fechar'}</button>${vao.length ? '<button class="b p" data-s>Colocar na fila e copiar pedido</button>' : ''}</div></div>`);
  preencherMinis(); $('[data-n]', dlg).onclick = fechar; if (!vao.length) return;
  $('[data-s]', dlg).onclick = async () => {
    const cop = copiar(PEDIDO, 'Pedido copiado.'); fechar(); await cop;
    /* relê cada post: ele pode ter mudado com a janela aberta */
    const r = await Promise.all(vao.map(([id]) => { const p = base.posts.get(id); return p?.status === 'aprovado' && !impedeAgendar(id, p) ? salvarPost(id, { ...p, status: 'fila' }) : false; })), n = r.filter(Boolean).length;
    if (n) avisar(`${n} ${n === 1 ? 'post na fila' : 'posts na fila'}. Cole o pedido na conversa com o Claude.`); else avisar('Nenhum post entrou na fila. Tente de novo.');
    if (cal.sel && !previa.hidden) mostrarPrevia(cal.sel);
  };
}
const app = $('#app'), dlg = $('#dlg'), previa = $('#previa');

let tt; avisar = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 5200);
  /* dentro de um diálogo modal o aviso precisa ficar na mesma camada */
  (dlg.open ? dlg : document.body).append(t); };
async function copiar(t, m = 'Copiado.') {
  try { await navigator.clipboard.writeText(t); } catch { const a = document.createElement('textarea'); a.value = t; a.style.position = 'fixed'; (dlg.open ? dlg : document.body).append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); if (!ok) return avisar('Não foi possível copiar. Selecione o texto e copie manualmente.'); }
  avisar(m);
}
function abrirDlg(html, larga) { document.body.append($('#toast')); dlg.className = larga ? 'larga' : ''; dlg.innerHTML = html; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; }
let aoFechar = [];
function fim() { if (dlg.open) return; const f = aoFechar; aoFechar = []; document.body.append($('#toast')); dlg.innerHTML = ''; f.forEach(x => x()); }
function fechar() { if (dlg.open) dlg.close(); fim(); }
dlg.addEventListener('close', fim); /* tecla Esc */
function confirmar(titulo, texto, acao) {
  return new Promise(ok => {
    abrirDlg(`<div class="dcorpo"><h2>${esc(titulo)}</h2><p>${esc(texto)}</p><div class="pe"><button class="b" data-n>Cancelar</button><button class="b p" data-s>${esc(acao)}</button></div></div>`);
    let r = false; $('[data-s]', dlg).onclick = () => { r = true; fechar(); }; $('[data-n]', dlg).onclick = () => fechar();
    aoFechar.push(() => ok(r));
  });
}

/* ---------- miniaturas ---------- */
const minis = new Map(); let filaMini = Promise.resolve();
const chaveMini = (id, p) => id + (p.mod || 0) + (urlFoto(p.slides?.[0]?.foto) || '');
const tagMini = (id, p) => { const u = minis.get(chaveMini(id, p)); return u ? `<img src="${u}" alt="" draggable="false">` : `<span class="sem" data-mini="${esc(id)}"></span>`; };
/* miniatura da editoria: o post escolhido como modelo; sem ele, o mais antigo já aprovado; sem posts, a primeira referência */
function miniEditoria(id, e) {
  const fixo = base.posts.get(e.modelo), ok = p => p.slides?.length && !faltaImagem(p) && !faltaRetrato(p);
  if (fixo && ok(fixo)) return tagMini(e.modelo, fixo);
  const ps = [...base.posts].filter(([, p]) => p.ed === id && ok(p)).sort((a, b) => (a[1].status === 'revisar') - (b[1].status === 'revisar') || (a[1].data || '').localeCompare(b[1].data || ''));
  return ps.length ? tagMini(...ps[0]) : e.refs[0] ? `<img src="${esc(urlRef(e.refs[0]))}" alt="">` : '<span class="sem"></span>';
}
function preencherMinis() {
  for (const el of $$('[data-mini]')) { const id = el.dataset.mini; delete el.dataset.mini; filaMini = filaMini.then(async () => {
    const p = base.posts.get(id); if (!p?.slides?.length) return; const k = chaveMini(id, p);
    if (!minis.has(k)) { const c = document.createElement('canvas'); await desenhar(c, p, 0, 300, urlFoto); minis.set(k, URL.createObjectURL(await paraBlob(c, 'image/jpeg', .85))); }
    if (el.isConnected) { const i = new Image(); i.src = minis.get(k); i.alt = ''; i.draggable = false; el.replaceWith(i); }
  }).catch(e => console.error(e)); }
}

/* ---------- início ---------- */
const EXEMPLOS = MARCA.exemplos.filter(e => LAYOUTS[e.layout]).map(e => e.layout === 'frase' ? { ...e, ...enquadrar(e.foto) } : e);
const exemplo = i => ({ prop: '4:5', slides: [EXEMPLOS[i]] });

const PORTAS = [['identidade', 'Identidade visual', 'Logos em PNG, cores, fontes e a folha de estilos para usar na IA.'], ['calendario', 'Calendário de publicações', 'Cadastre editorias, defina a frequência e gere os posts e as legendas do mês.'], ['editor', 'Editor de postagens', 'Ajuste texto, foto, layout e legenda. Baixe a arte final em PNG.']];
function telaInicio() {
  app.innerHTML = `<section class="inicio"><h1>Hub de conteúdo</h1><p>Da marca ao post pronto: consulte a identidade, planeje o mês e ajuste cada arte.</p>
  <div class="portas">${PORTAS.map(([r, t, d]) => `<a class="porta" href="#${r}"><span class="capa"><img src="assets/capa-${r}.jpg" width="1100" height="1100" alt="" data-capa="${r}"></span><span class="tx"><h2>${t}</h2><p>${d}</p></span></a>`).join('')}</div></section>`;
  document.querySelectorAll('[data-capa]').forEach(i => i.onerror = () => capaAuto(i));
}
/* hub sem capas próprias: monta cada uma com o logo e as artes da marca */
async function capaAuto(el) {
  const r = el.dataset.capa, c = document.createElement('canvas'), x = c.getContext('2d'), n = EXEMPLOS.length;
  c.width = c.height = 1100; c.style.width = '100%'; c.style.display = 'block'; el.replaceWith(c);
  x.fillStyle = r === 'calendario' ? MARCA.cor.apoio : MARCA.cor.principal; x.fillRect(0, 0, 1100, 1100);
  const arte = async (i, l) => { const a = document.createElement('canvas'); await desenhar(a, exemplo(i), 0, l, urlFoto); return a; };
  if (r === 'identidade') {
    const l = await carregar('assets/logo-icone-branco.png'), k = l && 480 / Math.max(l.width, l.height);
    if (l) x.drawImage(l, 550 - l.width * k / 2, 550 - l.height * k / 2, l.width * k, l.height * k);
  } else if (r === 'calendario') {
    for (let i = 0; i < 6; i++) x.drawImage(await arte(i % n, 290), 85 + i % 3 * 320, 173 + Math.floor(i / 3) * 392);
  } else { const a = await arte(0, 680); x.translate(550, 550); x.rotate(-.06); x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 60; x.drawImage(a, -340, -425); }
}

/* ---------- identidade ---------- */
const LOGOS = MARCA.logos, PALETA = MARCA.paleta, TX = MARCA.textos;
let abaGuia = 'guia';
function telaIdentidade() {
  const dados = () => abaGuia === 'guia' ? [guiaCompleto(), `${MARCA.slug}-guia-ia.md`] : [MARCA.css, `${MARCA.slug}-estilos.txt`];
  app.innerHTML = `<div class="pag"><div class="cab"><h1>Identidade visual</h1><button class="b p" data-ir>${ic('copia')}Copiar guia para IA</button></div>
  <section class="sec"><h2>Logotipo</h2><p>${TX.logo}</p>
    <div class="logos">${LOGOS.map(([f, c, n, u]) => `<article class="logo"><div class="v" style="background:${c === 'cor' ? '#fff' : TX.fundoLogo}"><img src="assets/logo-${f}-${c}.png" alt="Logo ${esc(MARCA.nome)}, ${esc(n)}"></div><footer><div><h3>${n}</h3><small>${u}</small></div><button class="b" data-logo="${f}-${c}">${ic('baixa')}PNG</button></footer></article>`).join('')}</div></section>
  <section class="sec"><h2>Cores</h2><p>Clique em uma cor para copiar o código.</p>
    <div class="cores">${PALETA.map(([n, h, u, i]) => `<button style="background:${h};color:${i}" data-cor="${h}"><b>${n}</b>${h}<span>${u}</span></button>`).join('')}</div></section>
  <section class="sec"><h2>Tipografia</h2><p>${MARCA.fonte} em todas as peças.${MARCA.fontePagina ? ` Gratuita no <a href="${MARCA.fontePagina}" target="_blank" rel="noopener">Google Fonts</a>.` : ''}</p>
    <div class="tipo"><div class="g">${TX.tipoGrande}</div><dl>${TX.tipos.map(([n, w, t]) => `<div><dt>${n}</dt><dd style="font-weight:${w === 'i' ? '500;font-style:italic' : w}${w === 700 ? ';letter-spacing:.06em' : ''}">${t}</dd></div>`).join('')}</dl></div></section>
  <section class="sec"><h2>Modelos de arte</h2><p>Os ${EXEMPLOS.length} layouts que o gerador e o editor usam, baseados nos posts da marca.</p>
    <div class="modelos">${EXEMPLOS.map(e => `<figure><canvas></canvas><figcaption>${LAYOUTS[e.layout].n}</figcaption></figure>`).join('')}</div></section>
  <section class="sec" id="folha"><h2>Folha de estilos</h2><p>Cole o guia no início da conversa com a IA. Use o CSS quando pedir páginas ou peças em código.</p>
    <div class="cod"><div class="bar"><div class="seg" role="tablist"><button role="tab" data-aba="guia">Guia para IA</button><button role="tab" data-aba="css">CSS</button></div><div class="acoes"><button class="b" data-copia>${ic('copia')}Copiar</button><button class="b" data-baixa>${ic('baixa')}Baixar</button></div></div><pre tabindex="0"></pre></div></section></div>`;
  const pinta = () => { $('.cod pre').textContent = dados()[0]; $$('[data-aba]').forEach(b => b.setAttribute('aria-selected', b.dataset.aba === abaGuia)); }; pinta();
  $$('.modelos canvas').forEach((c, i) => desenhar(c, exemplo(i), 0, 560, urlFoto));
  app.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.logo) baixar(`${MARCA.slug}-${d.logo}.png`, await dataBlob(`assets/logo-${d.logo}.png`));
    else if (d.cor) copiar(d.cor, `${d.cor} copiado.`);
    else if (d.aba) { abaGuia = d.aba; pinta(); }
    else if ('copia' in d) copiar(dados()[0]); else if ('ir' in d) copiar(guiaCompleto(), 'Guia copiado. Cole no início da conversa com a IA.');
    else if ('baixa' in d) baixar(dados()[1], new Blob([dados()[0]], { type: 'text/plain' }));
  };
}

/* ---------- calendário ---------- */
const ag = new Date(), cal = { a: ag.getFullYear(), m: ag.getMonth(), v: 'mes', f: '', sel: null, arr: null };
try { cal.v = localStorage.getItem(`hub-${MARCA.id}-vista`) || 'mes'; } catch { }
const nomeEd = id => base.editorias.get(id)?.titulo || 'Avulso';
function postsMes() { const k = `${cal.a}-${p2(cal.m + 1)}`; return [...base.posts].filter(([, p]) => p.data?.startsWith(k) && (!cal.f || p.ed === cal.f)).sort((a, b) => (a[1].data + (a[1].hora || '')) < (b[1].data + (b[1].hora || '')) ? -1 : 1); }

function telaCalendario() {
  const eds = [...base.editorias].sort((a, b) => (a[1].em || 0) - (b[1].em || 0)), ps = postsMes(), apr = aprovadosMes().length, falta = ger.ativo ? 0 : pendentes(cal.a, cal.m).length, n = new Date(cal.a, cal.m + 1, 0).getDate(), ini = new Date(cal.a, cal.m, 1).getDay();
  const cab = `<div class="cab"><div class="mes"><h1>${MESES[cal.m]} ${cal.a}</h1><button class="b ic" data-mes="-1" aria-label="Mês anterior">${ic('esq')}</button><button class="b ic" data-mes="1" aria-label="Próximo mês">${ic('dir')}</button><button class="b" data-hoje>Hoje</button></div>
    <div class="acoes"><select id="c-filtro" aria-label="Filtrar por editoria"><option value="">Todas as editorias</option>${eds.map(([id, e]) => `<option value="${esc(id)}" ${cal.f === id ? 'selected' : ''}>${esc(e.titulo)}</option>`).join('')}</select>
    <div class="seg">${[['mes', 'Calendário'], ['lista', 'Lista'], ['feed', 'Feed']].map(([k, t]) => `<button data-v="${k}" aria-pressed="${cal.v === k}">${t}</button>`).join('')}</div>
    <button class="b" data-agapr ${apr ? '' : 'disabled'}>${ic('relogio')}Agendar posts aprovados${apr ? ` (${apr})` : ''}</button>
    <button class="b p" data-gerar ${falta && !ger.ativo ? '' : 'disabled'}>${ic('ia')}${falta ? `Gerar mês (${falta})` : 'Gerar mês'}</button></div></div>`;
  let corpo;
  const st = p => ST[p.status] ? p.status : 'revisar';
  if (cal.v === 'mes') {
    corpo = `<div class="cal">${DIAS.map(d => `<div class="ds">${d}</div>`).join('')}`;
    for (let i = 0, t = Math.ceil((ini + n) / 7) * 7; i < t; i++) {
      const d = i - ini + 1; if (d < 1 || d > n) { corpo += '<div class="dia f"></div>'; continue; }
      const s = `${cal.a}-${p2(cal.m + 1)}-${p2(d)}`;
      corpo += `<div class="dia ${s === hoje() ? 'h' : ''}" data-dia="${s}"><div class="n"><b>${d}</b><button class="mais" data-novo="${s}" aria-label="Novo post em ${d}">${ic('mais')}</button></div>
      ${ps.filter(([, p]) => p.data === s).map(([id, p]) => `<button class="card ${st(p)} ${cal.sel === id ? 'sel' : ''}" draggable="true" data-post="${esc(id)}" title="Dois cliques para editar" aria-label="${esc(p.titulo)}, ${ST[st(p)]}">${tagMini(id, p)}<span><b>${esc(p.titulo)}</b><small>${rotulo(p, id)}</small></span></button>`).join('')}
      ${ger.vagas.filter(v => v.data === s).map(v => `<div class="vaga">Gerando ${esc(nomeEd(v.ed))}</div>`).join('')}</div>`;
    }
    corpo += '</div>';
  } else if (!ps.length) corpo = `<div class="oco"><h2>Nenhuma publicação em ${MESES[cal.m].toLowerCase()}</h2><p>Gere o mês a partir das editorias ou crie um post avulso.</p><button class="b" data-novo="${hoje().startsWith(`${cal.a}-${p2(cal.m + 1)}`) ? hoje() : `${cal.a}-${p2(cal.m + 1)}-01`}">${ic('mais')}Novo post</button></div>`;
  else if (cal.v === 'lista') corpo = `<div class="lista">${ps.map(([id, p]) => `<button class="li ${cal.sel === id ? 'sel' : ''}" data-post="${esc(id)}" title="Dois cliques para editar">${tagMini(id, p)}<span>${dataCurta(p.data)}${p.hora ? ', ' + esc(p.hora) : ''}</span><b>${esc(p.titulo)}</b><span>${esc(nomeEd(p.ed))}</span><span class="st ${st(p)}">${rotulo(p, id)}</span></button>`).join('')}</div>`;
  else corpo = `<div class="feed">${[...ps].reverse().map(([id, p]) => `<button class="${cal.sel === id ? 'sel' : ''}" data-post="${esc(id)}" aria-label="${esc(p.titulo)}" title="Dois cliques para editar">${tagMini(id, p)}</button>`).join('')}</div>`;
  const lado = `<aside class="eds"><header><h2>Editorias</h2><button class="b ic" data-ned aria-label="Nova editoria">${ic('mais')}</button></header>
    ${eds.length ? `<div class="ls">${eds.map(([id, e]) => `<button class="ed ${e.ativa === false ? 'off' : ''}" data-ed="${esc(id)}">${miniEditoria(id, e)}<span class="tx"><b>${esc(e.titulo)}</b><span>${e.ativa === false ? 'Pausada' : esc(resumoFreq(e))}</span><span>${FORMATO[e.formato]}, ${esc(e.prop)}, ${datasDo(e, cal.a, cal.m, true).length} no mês</span></span></button>`).join('')}</div>`
      : est.pronto ? `<div class="vazio"><p>Cada editoria tem um tema, posts de referência e uma frequência. O Hub usa isso para criar o mês.</p><button class="b p" data-modelos>Usar as ${MARCA.editorias.length} da marca</button><p class="dica">${TX.modelosEd}</p></div>` : '<p>Carregando…</p>'}
    <button class="b q" data-ass>${ic('lapis')}Assinatura das legendas</button><button class="b q" data-bkp ${est.pronto ? '' : 'disabled'}>${ic('baixa')}Baixar backup</button></aside>`;
  const prog = ger.ativo ? `<div class="ger" role="status">Criando ${ger.total} ${ger.total === 1 ? 'publicação' : 'publicações'}: ${ger.feitos} ${ger.feitos === 1 ? 'pronta' : 'prontas'}<progress max="${ger.total}" value="${ger.feitos}"></progress><button class="b" data-parar>${ic('parar')}Parar</button></div>` : '';
  const nf = naFila(), fila = nf ? `<div class="ger"><span>${nf} ${nf === 1 ? 'post na fila' : 'posts na fila'} para agendar no Instagram. Peça ao Claude para agendar a fila.</span><button class="b" data-pedido>${ic('copia')}Copiar pedido</button></div>` : '';
  const foco = document.activeElement?.dataset?.post;
  app.innerHTML = `<div class="pag">${cab}${prog}${fila}<div class="cal-p"><div>${corpo}</div>${lado}</div></div>`;
  if (foco) $(`[data-post="${CSS.escape(foco)}"]`)?.focus({ preventScroll: true });
  preencherMinis();
  $('#c-filtro').onchange = e => { cal.f = e.target.value; render(); };
}
async function novoPost(data) {
  const id = 'p' + novoId();
  if (await salvarPost(id, { ed: '', data, hora: '', titulo: 'Novo post', legenda: '\n\n_\n' + assinatura(), prop: '4:5', status: 'revisar', slides: [{ layout: 'texto', t: 'Escreva o texto da arte', s: '', tema: TEMA0, foto: null }] })) location.hash = 'editor-' + id;
}
let clique;
function calClique(e) {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.post) { clearTimeout(clique); if (e.detail > 1) return; clique = setTimeout(() => mostrarPrevia(d.post), 280); }
  else if (d.mes) { const x = new Date(cal.a, cal.m + +d.mes, 1); cal.a = x.getFullYear(); cal.m = x.getMonth(); render(); }
  else if ('hoje' in d) { const x = new Date(); cal.a = x.getFullYear(); cal.m = x.getMonth(); render(); }
  else if (d.v) { cal.v = d.v; try { localStorage.setItem(`hub-${MARCA.id}-vista`, d.v); } catch { } render(); }
  else if ('agapr' in d) formAprovados();
  else if ('pedido' in d) copiar(PEDIDO, 'Pedido copiado. Cole na conversa com o Claude.');
  else if (d.novo) novoPost(d.novo); else if ('gerar' in d) gerarMes(cal.a, cal.m); else if ('parar' in d) ger.ctl?.abort();
  else if ('ned' in d) formEditoria(); else if (d.ed) formEditoria(d.ed); else if ('modelos' in d) { b.disabled = true; criarModelos(); } else if ('ass' in d) formAssinatura(); else if ('bkp' in d) { b.disabled = true; baixarBackup().finally(() => b.disabled = false); }
}
function calDuplo(e) { const c = e.target.closest('[data-post]'); if (c) { clearTimeout(clique); location.hash = 'editor-' + c.dataset.post; } }
app.addEventListener('dragstart', e => { const c = e.target.closest?.('.card'); if (!c) return; cal.arr = c.dataset.post; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', cal.arr); });
app.addEventListener('dragover', e => { const d = e.target.closest?.('[data-dia]'); if (!cal.arr || !d) return; e.preventDefault(); $$('.alvo').forEach(x => x !== d && x.classList.remove('alvo')); d.classList.add('alvo'); });
app.addEventListener('drop', e => { const d = e.target.closest?.('[data-dia]'), id = cal.arr, p = base.posts.get(id); cal.arr = null; if (!d || !p) return; e.preventDefault(); if (p.data !== d.dataset.dia) { salvarPost(id, { ...p, data: d.dataset.dia }); avisar(`Movido para ${dataCurta(d.dataset.dia)}.`); } else render(); });
app.addEventListener('dragend', () => { cal.arr = null; $$('.alvo').forEach(x => x.classList.remove('alvo')); });

/* citação sem retrato: outra frase, de quem já tem retrato no Hub, com título e legenda refeitos */
async function trocarCitacao(id, b) {
  if (!est.ia) return avisar(semIA()); const p = base.posts.get(id), mod = p.mod; b.disabled = true; avisar('Claude está trocando a citação…');
  try { const n = await garantirRetrato(await ajustarPost(p, pedidoTroca()), true); if (!n) { b.disabled = false; return avisar('Não consegui uma citação com retrato, então nada foi alterado. Tente de novo.'); } if (base.posts.get(id)?.mod !== mod) return avisar('O post mudou durante o ajuste, então nada foi alterado.');
    await salvarPost(id, n); avisar('Citação, retrato e legenda trocados.'); if (cal.sel === id && !previa.hidden) mostrarPrevia(id);
  } catch (e) { console.error(e); avisar(erroIA(e)); b.disabled = false; }
}
function fecharPrevia() { previa.hidden = true; previa.innerHTML = ''; cal.sel = null; $$('.sel').forEach(x => x.classList.remove('sel')); }
function mostrarPrevia(id) {
  const p = base.posts.get(id); if (!p) return; cal.sel = id; $$('[data-post]').forEach(x => x.classList.toggle('sel', x.dataset.post === id));
  let i = 0; previa.hidden = false;
  previa.innerHTML = `<div class="prow"><h3>${dataCurta(p.data)}</h3><button class="b q ic" data-f aria-label="Fechar">${ic('x')}</button></div><canvas title="Dois cliques para editar"></canvas>
  ${p.slides.length > 1 ? `<div class="prow"><button class="b ic" data-a aria-label="Lâmina anterior">${ic('esq')}</button><span data-n></span><button class="b ic" data-p aria-label="Próxima lâmina">${ic('dir')}</button></div>` : ''}
  <div><b>${esc(p.titulo)}</b><p class="dica">${esc(nomeEd(p.ed))}</p></div>${gerandoImg(id) ? `<p class="dica">${faltaRetrato(p) ? 'Buscando o retrato em domínio público.' : 'O Magnific está gerando a imagem.'} Leva cerca de um minuto.</p>` : faltaRetrato(p) ? `<p class="dica">Falta o retrato de ${esc(faltaRetrato(p))}.</p><button class="b p" data-im>${ic('foto')}Buscar em domínio público</button><button class="b" data-tc>${ic('ia')}Usar autoria que já tem retrato</button>` : faltaImagem(p) ? `<button class="b p" data-im>${ic('ia')}Gerar imagem no Magnific</button>` : ''}<div class="leg" tabindex="0">${esc(p.legenda)}</div>
  <label>Situação<select id="v-status" style="margin-top:6px">${Object.entries(ST).map(([k, n]) => `<option value="${k}" ${p.status === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
  ${p.status === 'fila' ? '<p class="dica">Na fila. O Claude agenda quando você pedir.</p>' : mudouNoHub(p) ? '<p class="dica">Você mudou este post depois de agendado. No Meta ainda está a versão anterior.</p>' : p.status === 'agendado' ? `<p class="dica">Agendado no Instagram para ${dataCurta(p.data)}, ${esc(p.hora)}.</p>` : ''}
  ${p.status === 'fila' ? '<button class="b" data-tira>Tirar da fila</button>' : p.status === 'publicado' || (p.status === 'agendado' && !mudouNoHub(p)) ? '' : `<button class="b p" data-ag>${ic('relogio')}${mudouNoHub(p) ? 'Reagendar' : 'Agendar'}</button>`}
  <button class="b" data-e>${ic('lapis')}Abrir no editor</button><div class="prow"><button class="b" data-c>${ic('copia')}Copiar legenda</button><button class="b x" data-x aria-label="Excluir publicação">${ic('lixo')}</button></div>`;
  const cv = $('canvas', previa), d = () => { desenhar(cv, p, i, 720, urlFoto); const n = $('[data-n]', previa); if (n) n.textContent = `${i + 1} de ${p.slides.length}`; }; d();
  cv.ondblclick = () => location.hash = 'editor-' + id;
  $('#v-status').onchange = e => { if (e.target.value === 'fila') { e.target.value = p.status; return formAgendar(id); } salvarPost(id, { ...base.posts.get(id), status: e.target.value }).then(() => mostrarPrevia(id)); };
  previa.onclick = e => { const b = e.target.closest('button'); if (!b) return; const s = b.dataset, t = p.slides.length;
    if ('f' in s) fecharPrevia(); else if ('im' in s) { imagensDoPost(id).then(() => { if (cal.sel === id && !previa.hidden) mostrarPrevia(id); }); mostrarPrevia(id); } else if ('tc' in s) trocarCitacao(id, b); else if ('ag' in s) formAgendar(id); else if ('tira' in s) salvarPost(id, { ...base.posts.get(id), status: base.posts.get(id).noMeta ? 'agendado' : 'aprovado' }).then(() => mostrarPrevia(id)); else if ('a' in s) { i = (i + t - 1) % t; d(); } else if ('p' in s) { i = (i + 1) % t; d(); } else if ('e' in s) location.hash = 'editor-' + id; else if ('c' in s) copiar(p.legenda, 'Legenda copiada.'); else if ('x' in s) excluir(id); };
}
async function excluir(id) {
  const p = base.posts.get(id); if (!p || !await confirmar('Excluir esta publicação?', `“${p.titulo}” será apagada com a arte e a legenda. Não dá para desfazer.`, 'Excluir')) return false;
  if (E?.id === id) { clearTimeout(E.t); E = null; } fecharPrevia(); await gravar('posts', id, null); avisar('Publicação excluída.'); return true;
}

function formAssinatura() {
  abrirDlg(`<form><h2>Assinatura das legendas</h2><div><label for="a-txt">Texto no fim de cada legenda nova</label><textarea id="a-txt" rows="5">${esc(assinatura())}</textarea><p class="dica">Vale para as próximas publicações. As que já existem não mudam.</p></div><div class="pe"><button type="button" class="b" data-n>Cancelar</button><button class="b p">Salvar</button></div></form>`);
  $('[data-n]', dlg).onclick = () => fechar();
  $('form', dlg).onsubmit = e => { e.preventDefault(); gravar('config', 'marca', { ...(base.config.get('marca') || {}), assinatura: $('#a-txt').value.trim() }); fechar(); };
}

function formEditoria(id) {
  const e = id ? clone(base.editorias.get(id)) : { titulo: '', desc: '', formato: 'estatico', prop: '4:5', idioma: 'Português', freq: 'semana', dias: [2], hora: '09:00', refs: [], refTxt: '', web: false, ativa: true }; let refs = e.refs || [];
  const radio = (n, op, v) => `<div class="seg" role="radiogroup">${op.map(([k, t]) => `<label><input type="radio" name="${n}" value="${k}" ${String(v) === String(k) ? 'checked' : ''}>${t}</label>`).join('')}</div>`;
  abrirDlg(`<form><h2>${id ? 'Editar editoria' : 'Nova editoria'}</h2>
  <div><label for="f-tit">Título</label><input id="f-tit" required maxlength="80" value="${esc(e.titulo)}" placeholder="${esc(TX.exemploEd)}"></div>
  <div><label for="f-desc">Descrição</label><textarea id="f-desc" rows="4" required placeholder="Sobre o que é, para quem, e como cada post deve ser">${esc(e.desc)}</textarea></div>
  <div><span class="lb">Posts de referência</span><div class="refs" id="f-refs"></div><p class="dica">Envie prints ou artes, até 4. A IA não abre links do Instagram.</p></div>
  <div><label for="f-ref">Legendas de referência</label><textarea id="f-ref" rows="4" placeholder="Cole aqui legendas de que você gosta">${esc(e.refTxt)}</textarea></div>
  <div class="dois"><div><span class="lb">Formato</span>${radio('formato', Object.entries(FORMATO), e.formato)}</div><div><span class="lb">Proporção</span>${radio('prop', Object.keys(ALTURA).map(k => [k, k]), e.prop)}</div></div>
  <div class="dois"><div><label for="f-freq">Frequência</label><select id="f-freq">${Object.entries(FREQ).map(([k, n]) => `<option value="${k}" ${e.freq === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div><div><label for="f-hora">Horário</label><input type="time" id="f-hora" value="${esc(e.hora)}"></div></div>
  ${ladosDe(e).map((ds, l) => `<div id="f-l${l}"><span class="lb" id="f-n${l}"></span><div class="seg" role="group" aria-labelledby="f-n${l}">${DIAS.map((d, i) => `<label><input type="checkbox" name="dias${l}" value="${i}" ${ds.includes(i) ? 'checked' : ''}>${d}</label>`).join('')}</div></div>`).join('')}
  <p class="dica" id="f-qt" style="margin-top:-8px"></p>
  <div><span class="lb">Idioma</span>${radio('idioma', ['Inglês', 'Português', 'Bilíngue'].map(k => [k, k]), e.idioma)}</div>
  <label class="chk"><input type="checkbox" id="f-web" ${e.web ? 'checked' : ''}><span>Confirmar fatos e citações na web. A geração fica mais lenta.</span></label>
  <label class="chk"><input type="checkbox" id="f-real" ${e.fotoReal ? 'checked' : ''}><span>Só fotos reais: a IA não gera imagens, você coloca a foto no editor.</span></label>
  <label class="chk"><input type="checkbox" id="f-ativa" ${e.ativa !== false ? 'checked' : ''}><span>Editoria ativa: entra na geração do mês</span></label>
  <div class="pe">${id ? `<button type="button" class="b x" data-x>${ic('lixo')}Excluir</button>` : ''}<button type="button" class="b" data-n>Cancelar</button><button class="b p">Salvar editoria</button></div></form>`);
  const f = $('form', dlg), marc = l => $$(`[name=dias${l}]:checked`, f).map(x => +x.value), alt = () => $('#f-freq').value === 'quinzena';
  const freqDe = () => { const A = marc(0), B = alt() ? marc(1) : []; return { freq: $('#f-freq').value, dias: [...new Set([...A, ...B])].sort(), ...(alt() ? { diasA: A, diasB: B } : {}) }; };
  const semanas = l => { const o = [], fim = new Date(cal.a, cal.m + 1, 0).getDate(); for (let d = 1 - new Date(cal.a, cal.m, 1).getDay(); d <= fim; d += 7) { const i = new Date(cal.a, cal.m, d), t = new Date(cal.a, cal.m, d + 6); if (semanaDe(i) % 2 === 1 - l) o.push(`${i.getDate()}/${i.getMonth() + 1} a ${t.getDate()}/${t.getMonth() + 1}`); } return o.join(', '); };
  const conta = () => { const fr = freqDe(), ds = fr.dias, qs = ds.length ? datasDo(fr, cal.a, cal.m, true) : []; $('#f-l1').hidden = !alt(); [0, 1].forEach(l => $('#f-n' + l).textContent = alt() ? `Semana ${'AB'[l]} (${semanas(l)})` : 'Dias'); $('#f-qt').textContent = ds.length ? `${qs.length} ${qs.length === 1 ? 'publicação' : 'publicações'} em ${MESES[cal.m].toLowerCase()} de ${cal.a}${qs.length && qs.length < 7 ? `: ${qs.length === 1 ? 'dia' : 'dias'} ${qs.map(q => +q.slice(8)).join(', ')}` : ''}` : 'Escolha pelo menos um dia.'; };
  const pintaRefs = () => { $('#f-refs').innerHTML = refs.map((r, i) => `<div><img src="${esc(urlRef(r))}" alt="Referência ${i + 1}"><button type="button" data-r="${i}" aria-label="Remover referência ${i + 1}">${ic('x')}</button></div>`).join('') + (refs.length < 4 ? `<label class="add"><span>Enviar imagem</span><input type="file" id="f-arq" accept="image/*" multiple></label>` : ''); };
  pintaRefs(); conta(); f.oninput = conta;
  $('#f-freq').onchange = () => { /* ao trocar a frequência, leva os dias marcados para a semana mais livre */
    const todos = new Set([...marc(0), ...marc(1)]), vai = alt() ? ladoLivre(id) : 0;
    [0, 1].forEach(l => $$(`[name=dias${l}]`, f).forEach(x => x.checked = l === vai && todos.has(+x.value))); conta(); };
  $('#f-refs').onclick = x => { const b = x.target.closest('[data-r]'); if (b) { refs = refs.filter((_, i) => i !== +b.dataset.r); pintaRefs(); } };
  $('#f-refs').onchange = async x => { for (const a of [...x.target.files].slice(0, 4 - refs.length)) try { refs = [...refs, (await reduzir(a, 520)).toDataURL('image/jpeg', .68)]; } catch { avisar('Não foi possível ler essa imagem. Use JPG ou PNG.'); } if (f.isConnected) pintaRefs(); };
  $('[data-n]', f).onclick = () => fechar();
  if (id) $('[data-x]', f).onclick = async () => { fechar(); if (await confirmar('Excluir esta editoria?', `“${e.titulo}” deixa de gerar publicações. As que já existem continuam no calendário.`, 'Excluir')) { if (cal.f === id) cal.f = ''; gravar('editorias', id, null); } };
  f.onsubmit = x => { x.preventDefault(); const fr = freqDe(), { fase, diasA, diasB, ...resto } = e; if (!fr.dias.length) return avisar('Escolha pelo menos um dia da semana.');
    const v = n => $(`[name=${n}]:checked`, f).value;
    const antes = e.refs || [], novo = { ...resto, titulo: $('#f-tit').value.trim(), desc: $('#f-desc').value.trim(), refs, refTxt: $('#f-ref').value.trim(), formato: v('formato'), prop: v('prop'), idioma: v('idioma'), ...fr, hora: $('#f-hora').value, web: $('#f-web').checked, ...(e.fotoReal || $('#f-real').checked ? { fotoReal: $('#f-real').checked } : {}), ativa: $('#f-ativa').checked, em: e.em || Date.now() };
    fechar(); guardarRefs(refs).then(async r => { /* as imagens vão para o armazenamento de arquivos; o documento guarda só o endereço */
      if (await salvar('editorias', id || 'e' + novoId(), { ...novo, refs: r }, id ? e : null)) for (const a of antes) if (a.blob && !r.some(x => x.blob === a.blob)) est.arquivos?.apagar(a.blob).catch(() => {}); }); };
}

/* ---------- editor ---------- */
let E = null; /* {id, p, orig, i, aba, undo, t} : rascunho aberto; orig = última versão gravada ou recebida */
const lam = () => E.p.slides[E.i];
function telaEditorVazia() {
  const ps = [...base.posts].sort((a, b) => (b[1].mod || 0) - (a[1].mod || 0)).slice(0, 24);
  app.innerHTML = `<div class="pag"><div class="cab"><h1>Editor de postagens</h1><button class="b p" data-novo="${hoje()}">${ic('mais')}Novo post</button></div>${!est.pronto ? '<p>Carregando…</p>' : ps.length ? `<div class="lista">${ps.map(([id, p]) => `<button class="li" data-abre="${esc(id)}">${tagMini(id, p)}<span>${dataCurta(p.data)}</span><b>${esc(p.titulo)}</b><span>${esc(nomeEd(p.ed))}</span><span class="st ${p.status}">${ST[p.status] || ''}</span></button>`).join('')}</div>` : `<div class="oco"><h2>Nenhuma publicação ainda</h2><p>Crie um post do zero ou gere o mês pelo calendário.</p><a class="b" href="#calendario">Ir para o calendário</a></div>`}</div>`;
  preencherMinis();
  app.onclick = e => { const b = e.target.closest('button'); if (b?.dataset.novo) novoPost(b.dataset.novo); else if (b?.dataset.abre) location.hash = 'editor-' + b.dataset.abre; };
}
function salvarJa() { /* grava só os campos mudados desde a última gravação */
  if (!E?.t) return Promise.resolve(true); clearTimeout(E.t); E.t = null; const x = E, antes = x.orig; x.orig = clone(x.p);
  return salvarPost(x.id, x.p, antes).then(ok => { if (!ok) x.orig = antes; const s = $('#e-salvo'); if (E === x && !x.t && s) s.textContent = ok ? 'Salvo' : 'Não salvo'; return ok; });
}
/* o post aberto mudou fora do editor (outra janela, outra pessoa ou o Claude): aceita os campos em que você não mexeu */
function receberNoEditor() {
  const a = base.posts.get(E.id); if (!a || salvando('posts', E.id)) return;
  const ks = Object.keys(a).filter(k => k !== 'mod' && !igual(a[k], E.orig[k]) && igual(E.p[k], E.orig[k])); if (!ks.length) return;
  const por = o => { for (const k of ks) o[k] = clone(a[k]); return o; };
  por(E.p); por(E.orig); E.undo = E.undo.map(u => JSON.stringify(por(JSON.parse(u)))); E.i = Math.max(0, Math.min(E.i, E.p.slides.length - 1));
  if (!document.activeElement?.closest('.painel, .ed-bar')) return telaEditor();
  for (const [s, k] of [['#e-titulo', 'titulo'], ['#e-data', 'data'], ['#e-st', 'status'], ['#e-prop', 'prop']]) if (ks.includes(k)) $(s).value = E.p[k] ?? '';
}
let ultimo = '', ultimoT = 0;
function mudar(chave, fn) { /* guarda o estado anterior e agenda o salvamento */
  if (chave !== ultimo || Date.now() - ultimoT > 1200) { E.undo.push(JSON.stringify(E.p)); if (E.undo.length > 60) E.undo.shift(); $('#e-undo').disabled = false; }
  ultimo = chave; ultimoT = Date.now(); fn(); $('#e-salvo').textContent = 'Salvando…'; clearTimeout(E.t); E.t = setTimeout(salvarJa, 800); redesenhar();
}
let rq; function redesenhar() { if (rq) return; rq = requestAnimationFrame(() => { rq = 0; if (!E) return; const c = $('#e-cv'); if (!c) return; desenhar(c, E.p, E.i, 1080, urlFoto); c.classList.toggle('pan', !!(LAYOUTS[lam().layout].foto && urlFoto(lam().foto))); const t = $$('.tira canvas')[E.i]; if (t) desenhar(t, E.p, E.i, 160, urlFoto); }); }
function desfazer() { const s = E?.undo.pop(); if (!s) return; E.p = JSON.parse(s); E.i = Math.min(E.i, E.p.slides.length - 1); ultimo = ''; clearTimeout(E.t); E.t = setTimeout(salvarJa, 400); telaEditor(); $('#e-salvo').textContent = 'Salvando…'; }

function telaEditor() {
  const p = E.p;
  app.innerHTML = `<div class="ed-tela"><div class="ed-bar"><a class="b ic" href="#calendario" aria-label="Voltar ao calendário">${ic('esq')}</a><input id="e-titulo" aria-label="Nome da publicação" value="${esc(p.titulo)}"><span id="e-salvo" role="status">Salvo</span>
    <button class="b ic" id="e-undo" aria-label="Desfazer" title="Desfazer (Ctrl+Z)" ${E.undo.length ? '' : 'disabled'}>${ic('volta')}</button><input type="date" id="e-data" aria-label="Data" value="${esc(p.data)}">
    <select id="e-prop" aria-label="Proporção">${Object.keys(ALTURA).map(k => `<option ${p.prop === k ? 'selected' : ''}>${k}</option>`).join('')}</select><select id="e-st" aria-label="Situação">${Object.entries(ST).map(([k, n]) => `<option value="${k}" ${p.status === k ? 'selected' : ''}>${n}</option>`).join('')}</select>
    <button class="b x ic" data-x aria-label="Excluir publicação">${ic('lixo')}</button><button class="b p" data-png>${ic('baixa')}${p.slides.length > 1 ? `Baixar ${p.slides.length} artes` : 'Baixar PNG'}</button></div>
  <div class="ed-corpo"><section class="painel"><div class="seg" role="tablist">${[['texto', 'Conteúdo'], ['visual', 'Visual'], ['legenda', 'Legenda']].map(([k, n]) => `<button role="tab" data-aba="${k}" aria-selected="${E.aba === k}">${n}</button>`).join('')}</div><div class="campos"></div>
    <div class="ia"><label for="e-ia" style="margin:0">Pedir ajuste à IA</label><div class="sug">${['Legenda mais curta', 'Tom mais divertido', 'Outro tema', ...(base.editorias.get(p.ed)?.idioma === 'Português' ? [] : ['Traduzir para português'])].map(s => `<button data-sug="${s}">${s}</button>`).join('')}</div><textarea id="e-ia" rows="2" placeholder="Ex.: deixe o título mais direto e cite um exemplo"></textarea><button class="b p" data-ia>${ic('ia')}Aplicar ajuste</button></div></section>
  <section class="palco"><div class="tela"><canvas id="e-cv" aria-label="Prévia da arte"></canvas></div><div class="tira">${p.slides.map((_, i) => `<button class="lam" data-l="${i}" aria-current="${i === E.i}" aria-label="Lâmina ${i + 1}"><canvas></canvas></button>`).join('')}<button class="b ic" data-add aria-label="Adicionar lâmina" ${p.slides.length > 9 ? 'disabled' : ''}>${ic('mais')}</button><span class="esp"></span>${p.slides.length > 1 ? `<button class="b ic" data-mv="-1" aria-label="Mover lâmina para a esquerda" ${E.i ? '' : 'disabled'}>${ic('esq')}</button><button class="b ic" data-mv="1" aria-label="Mover lâmina para a direita" ${E.i < p.slides.length - 1 ? '' : 'disabled'}>${ic('dir')}</button>` : ''}<button class="b ic" data-dup aria-label="Duplicar lâmina" ${p.slides.length > 9 ? 'disabled' : ''}>${ic('copia')}</button>${p.slides.length > 1 ? `<button class="b x ic" data-del aria-label="Excluir lâmina">${ic('lixo')}</button>` : ''}</div></section></div></div>`;
  $$('.tira canvas').forEach((c, i) => desenhar(c, p, i, 160, urlFoto)); campos(); redesenhar(); estadoIA();
  $('#e-titulo').oninput = e => mudar('titulo', () => p.titulo = e.target.value);
  $('#e-data').onchange = e => e.target.value ? mudar('data', () => p.data = e.target.value) : e.target.value = p.data;
  $('#e-st').onchange = e => mudar('st', () => p.status = e.target.value);
  $('#e-prop').onchange = e => { mudar('prop', () => p.prop = e.target.value); $$('.tira canvas').forEach((c, i) => desenhar(c, p, i, 160, urlFoto)); };
  const cv = $('#e-cv'); let a;
  cv.onpointerdown = e => { if (!cv.classList.contains('pan')) return; a = { x: e.clientX, y: e.clientY, px: lam().px ?? .5, py: lam().py ?? .5 }; cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = e => { if (!a) return; const r = cv.getBoundingClientRect(), c = v => Math.max(0, Math.min(1, v)), z = 1.3; mudar('pan', () => { lam().px = c(a.px - (e.clientX - a.x) / r.width * z); lam().py = c(a.py - (e.clientY - a.y) / r.height * z); }); };
  cv.onpointerup = cv.onpointercancel = () => a = null;
}
const passosRetrato = nome => nome?.trim() ? `${est.imagens && E && !dlg.open ? `<button class="b p" data-br ${gerandoImg(E.id) ? 'disabled' : ''}>${ic('foto')}${gerandoImg(E.id) ? 'Buscando retrato…' : 'Buscar em domínio público'}</button>` : ''}<p class="dica">O Hub busca o retrato e guarda para as próximas citações. Se preferir, <a href="${esc(buscaRetrato(nome.trim()))}" target="_blank" rel="noopener">escolha no Wikimedia Commons</a> e envie em Escolher foto.</p>` : '<p class="dica">Escreva a autoria na aba Conteúdo para buscar o retrato.</p>';
const fonteRetrato = id => { const a = fotos().find(f => f.id === id); return /^https:\/\//.test(a?.fonte || '') ? ` Retrato em domínio público: <a href="${esc(a.fonte)}" target="_blank" rel="noopener">ver a origem</a>.` : ''; };
function campos() {
  const s = lam(), L = LAYOUTS[s.layout], c = $('.campos'), p = E.p;
  if (E.aba === 'texto') c.innerHTML = `<div><span class="lb">Layout da lâmina</span><div class="lay">${Object.entries(LAYOUTS).map(([k, l]) => `<button data-lay="${k}" aria-pressed="${k === s.layout}">${l.n}</button>`).join('')}</div></div>
    <div><label for="k-t">${L.t}</label><textarea id="k-t" rows="3">${esc(s.t)}</textarea></div>${L.s ? `<div><label for="k-s">${L.s}</label><textarea id="k-s" rows="2">${esc(s.s)}</textarea></div>` : ''}
    ${L.itens ? `<div><span class="lb">${L.itens}</span>${(s.itens || []).map((o, i) => `<div class="item"><input data-it="${i}" aria-label="Item ${i + 1}" value="${esc(o.t)}"><button class="b ic" data-ri="${i}" aria-label="Remover item ${i + 1}">${ic('x')}</button>${L.so ? '' : `<textarea data-id="${i}" rows="2" aria-label="Definição ${i + 1}">${esc(o.d)}</textarea>`}</div>`).join('')}${(s.itens || []).length < L.max ? `<button class="b" data-ai>${ic('mais')}Adicionar item</button>` : ''}</div>` : ''}`;
  else if (E.aba === 'visual') {
    const r = (k, n, v, mi, ma, st, un = '%', f = 100) => `<div class="rg"><label for="r-${k}">${n}</label><output>${Math.round(v * f)}${un}</output><input type="range" id="r-${k}" data-r="${k}" data-f="${f}" data-u="${un}" min="${mi}" max="${ma}" step="${st}" value="${v}"></div>`, f = L.foto && urlFoto(s.foto);
    c.innerHTML = `<div><span class="lb">Cor da lâmina</span><div class="seg">${Object.entries(TEMAS).map(([k, t]) => `<button data-tema="${k}" aria-pressed="${k === s.tema}">${t.n}</button>`).join('')}</div></div>
    ${L.foto && s.layout !== 'frase' ? `<div><label for="k-cena">Cena da imagem</label><textarea id="k-cena" rows="4" placeholder="Descreva quem aparece, o que faz e onde está">${esc(s.cena || '')}</textarea><p class="dica">O Magnific gera a imagem no estilo da marca e o Hub aplica na arte. Cada imagem usa créditos da sua conta.</p><button class="b p" data-gi ${gerandoImg(E.id) ? 'disabled' : ''}>${ic('ia')}${gerandoImg(E.id) ? 'Gerando imagem…' : f ? 'Gerar outra no Magnific' : 'Gerar no Magnific'}</button></div>` : ''}
    ${L.foto ? `<div><span class="lb">${s.layout === 'frase' ? 'Retrato de quem escreveu' : 'Foto'}</span><div class="acoes"><button class="b" data-foto>${ic('foto')}${f ? 'Trocar foto' : 'Escolher foto'}</button>${f ? '<button class="b q" data-sf>Remover</button>' : ''}</div>${f ? `<p class="dica">Arraste a arte para reposicionar a foto.${fonteRetrato(s.foto)}</p>` : s.layout === 'frase' ? passosRetrato(s.s) : ''}</div>` : ''}
    ${f ? (s.layout === 'frase' ? `<p class="dica" style="margin:0">O texto nunca cobre o rosto. Se o Hub errar a posição, ajuste as duas marcas abaixo.</p>` + r('rt', 'Topo da cabeça na foto', rostoDe(s).rt, 0, .9, .01) + r('rq', 'Queixo na foto', rostoDe(s).rq, .05, 1, .01) : '') + r('zoom', 'Zoom da foto', s.zoom || 1, s.layout === 'frase' ? .5 : 1, 3, .02) + r('esc', 'Degradê escuro', s.esc ?? .75, 0, 1, .02) : ''}
    ${r('tam', 'Tamanho do texto', s.tam || 1, .5, 1.6, .02)}${r('y', 'Posição vertical do texto', s.y || 0, -500, 300, 5, ' px', 1)}
    ${L.logo ? `<label class="chk"><input type="checkbox" id="k-logo" ${s.logo !== false ? 'checked' : ''}><span>Mostrar símbolo da marca</span></label>` : ''}
    ${p.slides.length > 1 ? '<button class="b" data-todas>Usar esta cor em todas as lâminas</button>' : ''}`;
  } else c.innerHTML = `<div><label for="k-leg">Legenda</label><textarea id="k-leg" rows="15">${esc(p.legenda)}</textarea><p class="dica" id="k-n"></p></div><div class="acoes"><button class="b" data-cl>${ic('copia')}Copiar</button><button class="b" data-re>${ic('ia')}Reescrever</button></div>`;
  contar();
}
const contar = () => { const n = $('#k-n'); if (n) n.textContent = `${E.p.legenda.length} de 2.200 caracteres`; };
function estadoIA() { const b = $('[data-ia]'); if (!b) return; b.disabled = false; b.innerHTML = E.ctl ? ic('parar') + 'Parar' : ic('ia') + 'Aplicar ajuste'; const r = $('[data-re]'); if (r) r.disabled = !!E.ctl; }
async function pedirIA(txtP, so) {
  if (E.ctl) return; if (!est.ia) return avisar(semIA()); if (!txtP.trim()) return $('#e-ia').focus();
  const x = E, antes = JSON.stringify(E.p); x.ctl = new AbortController(); estadoIA(); avisar('Claude está ajustando a publicação…');
  try { let n = await ajustarPost(x.p, txtP, so, x.ctl.signal); const quem = so !== 'legenda' && faltaRetrato(n); if (quem && plano(quem) !== plano(faltaRetrato(x.p))) n = await garantirRetrato(n, false); x.ctl = null; if (E !== x) return;
    if (!n) { estadoIA(); return avisar(`Não consegui o retrato de ${quem}, então nada foi alterado. Peça outra autoria ou tente de novo.`); }
    if (JSON.stringify(x.p) !== antes) { estadoIA(); return avisar('Você editou durante o ajuste, então nada foi alterado. Peça de novo.'); }
    mudar('ia' + Date.now(), () => { x.p = n; x.i = Math.min(x.i, n.slides.length - 1); }); telaEditor(); $('#e-salvo').textContent = 'Salvando…'; avisar('Ajuste aplicado. Use Desfazer para voltar.'); if (faltaImagem(n) || faltaRetrato(n)) { await salvarJa(); imagensDoPost(x.id); }
  } catch (e) { x.ctl = null; if (E === x) estadoIA(); if (e?.code !== 'cancelled') { console.error(e); avisar(erroIA(e)); } }
}
async function baixarArtes() {
  salvarJa(); const b = $('[data-png]'), p = clone(E.p), n = (p.data + '-' + p.titulo).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60).replace(/-$/, ''); b.disabled = true;
  try { const a = []; for (let i = 0; i < p.slides.length; i++) { const c = document.createElement('canvas'); await desenhar(c, p, i, 1080, urlFoto); a.push({ nome: `${n}-${i + 1}.png`, blob: await paraBlob(c, 'image/png') }); }
    if (a.length === 1) await baixar(n + '.png', a[0].blob); else await baixar(n + '.zip', await zipar([...a, { nome: 'legenda.txt', blob: new Blob([p.legenda]) }]));
  } catch (e) { console.error(e); avisar('Não foi possível montar o arquivo.'); } b.disabled = false;
}
/* citação: troca a foto pelo retrato de quem assina a frase */
function porRetrato(s, antes) {
  const r = retrato(s.s); if (r) { if (r.id !== s.foto) Object.assign(s, { foto: r.id }, enquadrar(r.id)); return; }
  if (/^[am]-/.test(s.foto || '') || (s.foto && antes && retrato(antes)?.id === s.foto)) s.foto = null; /* não deixa o rosto de outra pessoa */
}
/* Magnific: gera a imagem da lâmina aberta; a foto atual só sai quando a nova chega */
async function gerarNoEditor() {
  const x = E, s = lam(), cena = (s.cena || '').trim(); if (!cena) { avisar('Descreva a cena antes de gerar.'); return $('#k-cena').focus(); }
  if (!est.imagens || !est.arquivos) return avisar(erroImg({ code: 'sem_mcp' })); if (gerandoImg(x.id)) return;
  img.fazendo.set(x.id, 1); campos(); avisar('O Magnific está gerando a imagem. Leva cerca de um minuto.');
  try {
    const antes = s.foto, f = await gerarImagem(cena, x.p.prop), usa = l => { if (l && l.cena?.trim() === cena && l.foto === antes && l.layout !== 'frase') { Object.assign(l, { foto: f }, enquadrar(f)); return true; } };
    let ok = false;
    if (E?.id === x.id) { mudar('gi' + f, () => { ok = E.p.slides.filter(usa).length > 0; }); telaEditor(); $('#e-salvo').textContent = 'Salvando…'; }
    else { const a = base.posts.get(x.id); if (a) { const n = clone(a); ok = n.slides.filter(usa).length > 0; if (ok) await salvarPost(x.id, n); } }
    avisar(ok ? 'Imagem gerada e aplicada.' : 'A lâmina mudou durante a geração. A imagem está em Escolher foto.');
  } catch (e) { console.warn('Magnific', e?.code); avisar(erroImg(e)); }
  img.fazendo.delete(x.id); if (E?.id === x.id) campos(); else aoMudar();
}
aplicarImagem = (id, usa) => { if (E?.id !== id) return false; mudar('img' + Date.now(), () => E.p.slides.forEach(usa)); telaEditor(); $('#e-salvo').textContent = 'Salvando…'; return true; };
function bancoFotos() {
  const cit = lam().layout === 'frase';
  const pode = !!est.arquivos;
  const pinta = (q = '') => { const k = plano(q), l = fotos().filter(f => (!cit || !f.marca) && plano(f.nome).includes(k)); $('.banco').innerHTML = l.map(f => `<div><button class="ft" data-ft="${esc(f.id)}" aria-pressed="${f.id === lam().foto}"><img src="${esc(f.src)}" alt="" loading="lazy"><span>${esc(f.nome)}</span></button>${f.marca || f.autor ? '' : `<button class="b x ic del" data-df="${esc(f.id)}" aria-label="Excluir foto">${ic('lixo')}</button>`}</div>`).join('') || '<p>Nenhuma foto com esse nome.</p>'; };
  abrirDlg(`<div class="dcorpo"><div class="prow"><h2>${cit ? 'Retratos de autores' : 'Banco de fotos'}</h2><button class="b q ic" data-n aria-label="Fechar">${ic('x')}</button></div><div class="acoes"><input id="b-q" type="search" placeholder="Buscar" aria-label="Buscar foto" style="flex:1 1 180px;width:auto">${pode ? `<label class="b p arq" style="margin:0">${ic('mais')}Enviar fotos<input type="file" id="b-arq" accept="image/*" multiple></label>` : '<p class="dica">Só editores do Hub podem enviar fotos.</p>'}</div>${cit ? passosRetrato(lam().s) : ''}<div class="banco"></div></div>`, true);
  pinta(); $('#b-q').oninput = e => pinta(e.target.value);
  const usa = id => { mudar('foto' + id, () => Object.assign(lam(), { foto: id, ...enquadrar(id) })); campos(); };
  if (pode) $('#b-arq').onchange = async e => { const a = [...e.target.files]; let id, n = 0; e.target.value = ''; avisar(`Enviando ${a.length} ${a.length === 1 ? 'foto' : 'fotos'}…`); for (const x of a) try { const au = cit && a.length === 1 && lam()?.s?.trim(), r = await subirFoto(x, au || undefined); if (r && au) distribuirRetrato(r, au, E?.id); if (r) { id = r; n++; } } catch (er) { console.error(er); avisar(er?.code === 'unsupported_type' ? er.message : `Não foi possível enviar ${x.name}. Use JPG ou PNG.`); } if (n === a.length) avisar(n === 1 ? 'Foto enviada.' : `${n} fotos enviadas.`); if (!dlg.open || !$('.banco') || !E) return; if (a.length === 1 && id) { usa(id); fechar(); } else pinta($('#b-q').value); };
  $('.dcorpo', dlg).onclick = async e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if ('n' in d) fechar(); else if (d.ft) { usa(d.ft); fechar(); } else if (d.df) { const usos = [...base.posts.values()].filter(p => p.slides?.some(s => s.foto === d.df)).length; fechar(); const f = base.fotos.get(d.df);
    if (await confirmar('Excluir esta foto?', usos ? `Ela aparece em ${usos} ${usos === 1 ? 'publicação, que ficará' : 'publicações, que ficarão'} sem foto.` : 'Ela sai do banco de fotos. Não dá para desfazer.', 'Excluir')) { await gravar('fotos', d.df, null); if (f?.blob) est.arquivos?.apagar(f.blob).catch(() => {}); redesenhar(); campos(); } setTimeout(bancoFotos); } };
}
function editorClique(e) {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset, p = E.p, s = lam(), tudo = (k, f) => { mudar(k + Date.now(), f); telaEditor(); $('#e-salvo').textContent = 'Salvando…'; };
  if (d.aba) { E.aba = d.aba; $$('[data-aba]').forEach(x => x.setAttribute('aria-selected', x === b)); campos(); estadoIA(); }
  else if (d.l) { E.i = +d.l; telaEditor(); }
  else if (d.lay) { mudar('lay', () => { s.layout = d.lay; s.y = 0; const L = LAYOUTS[d.lay]; if (d.lay === 'frase') porRetrato(s); if (L.itens && !s.itens?.length) s.itens = [{ t: '', d: '' }]; if (d.lay === 'lista' && s.tema === TEMA0) s.tema = MARCA.temaLista; }); campos(); }
  else if (d.tema) { mudar('tema', () => s.tema = d.tema); campos(); }
  else if ('todas' in d) tudo('todas', () => p.slides.forEach(x => x.tema = s.tema));
  else if ('ai' in d) { mudar('ai' + Date.now(), () => (s.itens ||= []).push({ t: '', d: '' })); campos(); $$('[data-it]').at(-1)?.focus(); }
  else if (d.ri) { mudar('ri' + Date.now(), () => s.itens.splice(+d.ri, 1)); campos(); }
  else if ('foto' in d) bancoFotos(); else if ('sf' in d) { mudar('sf', () => { s.foto = null; delete s.cena; }); campos(); } else if ('gi' in d) gerarNoEditor(); else if ('br' in d) { salvarJa(); const x = E; imagensDoPost(x.id).then(() => { if (E === x) campos(); }); campos(); }
  else if ('add' in d) tudo('add', () => { p.slides.splice(++E.i, 0, { layout: 'texto', t: 'Novo texto', s: '', tema: TEMAS[s.tema]?.claro ? TEMA0 : s.tema, foto: null }); });
  else if ('dup' in d) tudo('dup', () => { p.slides.splice(++E.i, 0, clone(s)); }); else if ('del' in d) tudo('del', () => { p.slides.splice(E.i, 1); E.i = Math.max(0, E.i - 1); });
  else if (d.mv) tudo('mv', () => { p.slides.splice(E.i, 1); E.i += +d.mv; p.slides.splice(E.i, 0, s); });
  else if (b.id === 'e-undo') desfazer(); else if ('png' in d) baixarArtes(); else if ('cl' in d) copiar(p.legenda, 'Legenda copiada.');
  else if (d.sug) { $('#e-ia').value = d.sug; $('#e-ia').focus(); } else if ('re' in d) pedirIA('Reescreva a legenda com outro gancho e outra abordagem, mantendo o assunto.', 'legenda');
  else if ('ia' in d) E.ctl ? E.ctl.abort() : pedirIA($('#e-ia').value); else if ('x' in d) { const id = E.id; excluir(id).then(ok => { if (ok) location.hash = 'calendario'; }); }
}
app.addEventListener('input', e => { if (!E || !e.target.closest('.campos')) return; const t = e.target, s = lam(), d = t.dataset;
  if (t.id === 'k-t') mudar('t', () => s.t = t.value); else if (t.id === 'k-s') mudar('s', () => { const antes = s.s; s.s = t.value; if (s.layout === 'frase') porRetrato(s, antes); });
  else if (d.it) mudar('it' + d.it, () => s.itens[d.it].t = t.value); else if (d.id) mudar('id' + d.id, () => s.itens[d.id].d = t.value);
  else if (d.r) { mudar('r' + d.r, () => { if (d.r === 'rt' || d.r === 'rq') Object.assign(s, rostoDe(s)); s[d.r] = +t.value; }); t.previousElementSibling.textContent = Math.round(t.value * d.f) + d.u; }
  else if (t.id === 'k-cena') mudar('cena', () => s.cena = t.value); else if (t.id === 'k-logo') mudar('logo', () => s.logo = t.checked); else if (t.id === 'k-leg') { mudar('leg', () => E.p.legenda = t.value); contar(); } });
addEventListener('keydown', e => { if (e.key === 'Escape' && !previa.hidden && !dlg.open) fecharPrevia(); if (E && (e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey && !dlg.open && !/^(TEXTAREA|INPUT)$/.test(e.target.tagName)) { e.preventDefault(); desfazer(); }
  if (e.key === 'Enter' && rota() === 'calendario' && e.target.dataset?.post) { e.preventDefault(); location.hash = 'editor-' + e.target.dataset.post; } });
addEventListener('pagehide', salvarJa); document.addEventListener('visibilitychange', () => document.hidden && salvarJa());

/* ---------- rotas ---------- */
const rota = () => location.hash.slice(1).split('-')[0] || 'inicio';
function render() {
  const r = rota(), id = location.hash.slice(8); app.onclick = app.ondblclick = null;
  $$('#topo nav a').forEach(a => a.getAttribute('href').slice(1) === r ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (r === 'editor' && id) {
    if (E?.id !== id) { const p = base.posts.get(id); if (!p) { app.innerHTML = `<div class="pag"><div class="oco"><h2>${est.pronto ? 'Essa publicação não existe mais' : 'Carregando…'}</h2><a class="b" href="#calendario">Ir para o calendário</a></div></div>`; return; } E = { id, p: clone(p), orig: clone(p), i: 0, aba: 'texto', undo: [], t: null }; ultimo = ''; }
    telaEditor(); app.onclick = editorClique;
  } else if (r === 'editor') telaEditorVazia(); else if (r === 'calendario') { telaCalendario(); app.onclick = calClique; app.ondblclick = calDuplo; } else if (r === 'identidade') telaIdentidade(); else telaInicio();
}
let rr; aoMudar = () => { const a = $('#aviso'); a.hidden = !est.aviso; a.innerHTML = est.aviso; if (rr) return; rr = setTimeout(() => { rr = 0; const r = rota();
  if (cal.arr) return; /* não refaz a tela durante um arraste */
  if (r === 'calendario' || (r === 'editor' && !E)) { const y = scrollY; render(); scrollTo(0, y); } if (r === 'editor' && E) { receberNoEditor(); redesenhar(); } }, 60); };
addEventListener('hashchange', () => { if (dlg.open) fechar(); clearTimeout(clique); salvarJa(); E?.ctl?.abort(); E = null; fecharPrevia(); render(); scrollTo(0, 0); });
render(); iniciarDados();
}
