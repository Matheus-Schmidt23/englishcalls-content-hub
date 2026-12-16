/* DADOS: armazenamento, fotos, frequência e geração por IA. Não contém nada específico de uma marca nem da plataforma. */
const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clone = o => JSON.parse(JSON.stringify(o));

/* ---------- datas locais ---------- */
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const p2 = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const hoje = () => iso(new Date());
const deIso = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
const dataCurta = s => { if (!s) return 'Sem data'; const d = deIso(s); return `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()].toLowerCase()}`; };

/* ---------- armazenamento ----------
   Formato dos documentos (versão 2). Campos novos são bem-vindos; os formatos antigos são entendidos por NORMAL, na leitura.
   posts      { ed, data, planejado, hora, titulo, legenda, prop, status, mod, noMeta?, slides: [{ layout, t, s, itens, tema, foto, cena, ... }] }
   editorias  { titulo, desc, formato, prop, idioma, freq, dias, diasA?, diasB?, hora, refs: [{ blob }], refTxt, web, fotoReal?, ativa, modelo?, em }
   fotos      { blob, nome, origem?, autoria?, fonte?, rosto?, em }
   config     marca: { assinatura } */
const VERSAO = 2, MOTOR = '1.1.0'; /* formato dos dados; versão do motor, igual em todos os hubs */
const COLS = ['posts', 'editorias', 'fotos', 'config'];
const base = { posts: new Map(), editorias: new Map(), fotos: new Map(), config: new Map() };
const est = { local: plataforma.local, pronto: false, aviso: '', ia: null, arquivos: null, imagens: null, baixar: null };
let avisar = () => {}, aoMudar = () => {};
const assinatura = () => base.config.get('marca')?.assinatura ?? MARCA.assinatura;

/* traz documentos antigos para o formato atual sem gravar nada; devolve o mesmo objeto quando já está certo */
const NORMAL = {
  posts: p => Array.isArray(p.slides) && typeof p.legenda === 'string' ? p : { ...p, slides: Array.isArray(p.slides) ? p.slides : [], legenda: String(p.legenda ?? '') },
  editorias: e => {
    if (e.freq === 'quinzena' && !e.diasA && !e.diasB) { const { fase, ...r } = e; e = { ...r, diasA: fase ? e.dias || [] : [], diasB: fase ? [] : e.dias || [] }; }
    return Array.isArray(e.refs) && Array.isArray(e.dias) ? e : { ...e, refs: e.refs || [], dias: e.dias || [] };
  },
};
const normal = (c, d) => NORMAL[c] ? NORMAL[c](d) : d;

const recebido = {}; /* última versão que veio do servidor */
async function iniciarDados() {
  const falta = new Set(COLS);
  if (est.local) est.aviso = `Esta é a cópia local: não tem IA nem as publicações do Hub.${MARCA.hub ? ` <a href="${MARCA.hub}">Abrir o Hub publicado</a>` : ''}`;
  const t = setTimeout(() => { est.aviso = 'Ainda não foi possível carregar os dados. O Hub continua tentando.'; aoMudar(); }, 10000);
  await plataforma.abrir(COLS, {
    servico(nome, s) { est[nome] = s; aoMudar(); },
    receber(c, docs, confirmado) {
      const novo = new Map([...docs].map(([id, d]) => [id, normal(c, d)])); recebido[c] = novo;
      const m = new Map(novo);
      /* o que ainda está sendo salvo aqui vale mais do que a cópia que acabou de chegar */
      for (const k of filas.keys()) { const [col, id] = k.split('/'); if (col === c) base[c].has(id) ? m.set(id, base[c].get(id)) : m.delete(id); }
      base[c] = m;
      if (confirmado) { falta.delete(c); if (!falta.size) { clearTimeout(t); if (!est.local) est.aviso = ''; est.pronto = true; } }
      aoMudar();
    },
    falhar(codigo) { clearTimeout(t); est.pronto = true; est.aviso = codigo === 'sem_acesso' ? 'Entre na sua conta Claude para ver e salvar as publicações.' : 'A conexão com os dados caiu. Recarregue a página antes de continuar editando.'; aoMudar(); },
  });
}

const ERROS_DADOS = {
  sem_acesso: 'Não foi salvo: os dados não estão disponíveis nesta sessão.',
  invalid_argument: 'Não foi salvo: seu acesso a este Hub é só de leitura.',
  quota_exceeded: 'Não foi salvo: o espaço de dados está cheio. Apague publicações antigas.',
  sem_espaco: 'O navegador ficou sem espaço para salvar.',
  grande: 'Não foi salvo: há conteúdo demais neste item. Reduza os textos ou remova imagens de referência.',
  apagado: 'Não foi salvo: este item foi excluído em outra janela.',
};
const MAX_DOC = 250 * 1024; /* o limite do banco é 256 KB por documento */
const tamanho = v => new Blob([JSON.stringify(v)]).size;
const ordenar = v => Array.isArray(v) ? v.map(ordenar) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, ordenar(v[k])])) : v;
const igual = (a, b) => a === b || JSON.stringify(ordenar(a)) === JSON.stringify(ordenar(b));
/* campos de `novo` que mudaram em relação a `antes` */
const diferenca = (antes, novo) => Object.fromEntries(Object.entries(novo).filter(([k, v]) => v !== undefined && !igual(v, antes?.[k])));

const filas = new Map(); /* uma escrita por vez em cada documento */
const salvando = (col, id) => filas.has(`${col}/${id}`);
function enfileirar(col, id, escrever) {
  const k = `${col}/${id}`;
  const f = (filas.get(k) || Promise.resolve()).then(escrever).then(() => true, e => { console.warn('Dados', k, e?.code, e?.message); avisar(ERROS_DADOS[e?.code] || 'Não foi salvo. Verifique a conexão e tente de novo.'); return false; });
  filas.set(k, f);
  f.then(ok => { if (filas.get(k) !== f) return; filas.delete(k);
    /* mostra o que outra janela possa ter mudado enquanto esta escrita estava em andamento */
    if (ok && !est.local) setTimeout(() => { if (salvando(col, id)) return; const r = recebido[col]?.get(id); if (igual(r, base[col].get(id))) return; r ? base[col].set(id, r) : base[col].delete(id); aoMudar(); }, 2000); });
  return f;
}
const recusar = codigo => { avisar(ERROS_DADOS[codigo]); return Promise.resolve(false); };
function gravar(col, id, valor) { /* documento inteiro; valor null apaga */
  if (valor && tamanho(valor) > MAX_DOC) return recusar('grande');
  const v = valor && clone(valor);
  if (v) base[col].set(id, v); else base[col].delete(id);
  aoMudar();
  return enfileirar(col, id, () => v ? plataforma.gravar(col, id, clone(v)) : plataforma.apagar(col, id));
}
function mudarDoc(col, id, campos) { /* só estes campos: não desfaz o que outra pessoa, outra janela ou o Claude gravou nos demais */
  const a = base[col].get(id); if (!a) return recusar('apagado');
  const c = clone(campos), n = { ...a, ...c }; if (!Object.keys(c).length) return Promise.resolve(true);
  if (tamanho(n) > MAX_DOC) return recusar('grande');
  base[col].set(id, n); aoMudar();
  return enfileirar(col, id, () => plataforma.mudar(col, id, clone(c)));
}
/* cria, ou grava só o que mudou. `antes` é a versão de onde a edição partiu; sem ela, a atual */
function salvar(col, id, novo, antes) {
  const a = antes || base[col].get(id); if (!a) return gravar(col, id, novo);
  return mudarDoc(col, id, diferenca(a, novo));
}
function salvarPost(id, p, antes) {
  const a = antes || base.posts.get(id); if (!a) return gravar('posts', id, { ...p, mod: Date.now() });
  const { mod, ...c } = diferenca(a, p); return Object.keys(c).length ? mudarDoc('posts', id, { ...c, mod: Date.now() }) : Promise.resolve(true);
}

/* cópia de tudo em um zip: os dados em JSON e os arquivos de imagem. Serve de segurança e para levar o Hub a outra plataforma */
async function baixarBackup() {
  avisar('Montando o backup…'); let faltou = 0;
  const arqs = [{ nome: 'dados.json', blob: new Blob([JSON.stringify({ formato: 'content-hub', versao: VERSAO, motor: MOTOR, marca: MARCA.id, em: new Date().toISOString(), ...Object.fromEntries(COLS.map(c => [c, Object.fromEntries(base[c])])) }, null, 1)]) }];
  const ids = new Set([...[...base.fotos.values()].map(f => f.blob), ...[...base.editorias.values()].flatMap(e => e.refs.map(r => r.blob))].filter(b => b && !ehData(b)));
  for (const id of ids) try { const r = await fetch(plataforma.urlArquivo(id)); if (!r.ok) throw 0; const b = await r.blob(); arqs.push({ nome: `arquivos/${id}.${b.type.split('/')[1]?.replace('jpeg', 'jpg') || 'bin'}`, blob: b }); } catch { faltou++; }
  await baixar(`${MARCA.slug}-backup-${hoje()}.zip`, await zipar(arqs));
  avisar(faltou ? `Backup feito, mas ${faltou} ${faltou === 1 ? 'imagem não pôde ser incluída' : 'imagens não puderam ser incluídas'}.` : 'Backup pronto.');
}

/* ---------- fotos ---------- */
const FOTOS_MARCA = MARCA.fotos, FOTOS_AUTORES = MARCA.citacoes ? MARCA.autores || [] : [];
const fotos = () => [...[...base.fotos].map(([id, f]) => ({ ...f, id, src: f.blob ? plataforma.urlArquivo(f.blob) : f.src })).sort((a, b) => (b.em || 0) - (a.em || 0)), ...FOTOS_MARCA, ...FOTOS_AUTORES];
/* referências das editorias: { blob } no armazenamento de arquivos; as antigas são a própria imagem em texto */
const urlRef = r => typeof r === 'string' ? r : plataforma.urlArquivo(r.blob);
const guardarRefs = refs => Promise.all(refs.map(async r => { if (typeof r !== 'string' || !est.arquivos) return r; try { return { blob: await est.arquivos.subir(urlParaBlob(r)) }; } catch (e) { console.warn('Referência', e?.code); return r; } }));
const urlFoto = id => id ? fotos().find(f => f.id === id)?.src || null : null;

/* enquadramento inicial de cada foto */
const enquadrar = id => { const f = [...FOTOS_MARCA, ...FOTOS_AUTORES].find(f => f.id === id); return { zoom: 1, px: f?.fx ?? .5, py: f?.fy ?? .5, esc: .75, ...(f?.rosto || base.fotos.get(id)?.rosto || {}) }; };
/* citação usa sempre o retrato de quem escreveu: primeiro os enviados com o nome da pessoa, depois o acervo */
const plano = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
function retrato(nome) {
  const n = plano(nome); if (n.length < 5) return null;
  return fotos().find(f => !f.marca && !f.autor && f.origem !== 'magnific' && n.includes(' ') && (' ' + plano(f.nome) + ' ').includes(` ${n} `)) || FOTOS_AUTORES.find(f => [f.autor, ...(f.alias || [])].some(a => (' ' + n + ' ').includes(` ${plano(a)} `))) || null;
}

async function reduzir(arq, max, q) {
  const b = await createImageBitmap(arq), k = Math.min(1, max / Math.max(b.width, b.height)), c = document.createElement('canvas');
  c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height);
  return c;
}
const paraBlob = (c, t = 'image/jpeg', q = .86) => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('imagem')), t, q));
const dataBlob = async u => (await fetch(u)).blob();
function urlParaBlob(u) { const [h, d] = u.split(','), b = atob(d); return new Blob([Uint8Array.from(b, c => c.charCodeAt(0))], { type: h.match(/:(.*?);/)[1] }); }

/* acha o rosto no retrato, para o texto da citação nunca cobri-lo; sem IA, o editor permite marcar à mão */
async function acharRosto(c) {
  try {
    if (!est.ia?.maxImagens) return null;
    const r = await est.ia.json('Localize o rosto da pessoa principal neste retrato. Responda só com JSON, em fração de 0 a 1 da altura e da largura da imagem: {"topo": topo da cabeça com o cabelo, "queixo": ponta do queixo ou da barba, "esquerda": lado esquerdo do rosto, "direita": lado direito do rosto}', { imagens: [await paraBlob(c, 'image/jpeg', .7)] });
    const [rt, rq, re, rd] = [r.topo, r.queixo, r.esquerda, r.direita].map(Number);
    return rt >= 0 && rq <= 1 && rq - rt > .04 && re >= 0 && rd <= 1 && rd > re ? { rt, rq, re, rd } : null;
  } catch { return null; }
}
async function subirFoto(arq, autor) {
  const c = await reduzir(arq, est.local ? 1000 : 1800), nome = autor || arq.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').slice(0, 80), id = 'f' + novoId();
  const d = { blob: await est.arquivos.subir(await paraBlob(c, 'image/jpeg', est.local ? .75 : .86)), nome, em: Date.now() };
  if (autor) { const r = await acharRosto(c); if (r) d.rosto = r; }
  if (!await gravar('fotos', id, d)) return null;
  if (est.ia?.maxImagens) paraBlob(c, 'image/jpeg', .7).then(b => est.ia.texto('Descreva esta imagem em português, em até 14 palavras, para um banco de fotos: quem aparece, ação, lugar, clima. Responda só com a descrição.', { imagens: [b], rapido: true }))
    .then(r => { const a = base.fotos.get(id); if (a && a.nome === nome) mudarDoc('fotos', id, { nome: `${nome}: ${r.trim()}`.slice(0, 200) }); }).catch(() => {});
  return id;
}

/* citações que ainda esperam o retrato */
const faltaRetrato = p => (p.slides || []).find(s => s.layout === 'frase' && String(s.s || '').trim() && !urlFoto(s.foto))?.s.trim() || '';
const buscaRetrato = nome => 'https://commons.wikimedia.org/wiki/Special:MediaSearch?type=image&haslicense=unrestricted&fileres=%3E1000&search=' + encodeURIComponent(nome);
function distribuirRetrato(id, nome, menos) { /* usa o retrato novo em todas as citações da mesma pessoa que estavam sem foto */
  for (const [k, p] of base.posts) if (k !== menos && p.slides?.some(s => s.layout === 'frase' && !urlFoto(s.foto) && plano(s.s) === plano(nome))) {
    const n = clone(p); for (const s of n.slides) if (s.layout === 'frase' && !urlFoto(s.foto) && plano(s.s) === plano(nome)) Object.assign(s, { foto: id }, enquadrar(id)); salvarPost(k, n);
  }
}

/* ---------- imagens por IA ---------- */
const pedeImagem = s => !!(LAYOUTS[s.layout]?.foto && s.layout !== 'frase' && String(s.cena || '').trim() && !urlFoto(s.foto));
const faltaImagem = p => (p.slides || []).some(pedeImagem);
const ERROS_IMG = {
  needs_reauth: 'A conexão com o Magnific expirou. Reconecte em Configurações, Conectores, no Claude.',
  server_not_connected: 'O Magnific não está conectado. Conecte em Configurações, Conectores, no Claude.',
  selection_required: 'Há mais de uma conexão com o Magnific. Escolha qual usar e tente de novo.',
  not_in_manifest: 'O Magnific não foi autorizado nesta página. Recarregue, permita o acesso e tente de novo.',
  approval_required: 'O Magnific precisa da sua autorização. Clique em gerar de novo e permita.',
  consent_required: 'O Magnific precisa da sua autorização. Clique em gerar de novo e permita.',
  blocked_by_policy: 'O Magnific não está disponível para esta página na sua conta.',
  sem_mcp: 'O Magnific não está disponível nesta sessão. Abra o Hub no claude.ai.',
  demorou: 'O Magnific está demorando. A imagem vai aparecer na sua conta do Magnific; tente de novo mais tarde.',
  sem_retrato: 'Não encontrei um retrato em domínio público. Troque a citação ou envie o retrato pelo editor.',
  recusou: 'O Magnific não conseguiu gerar esta imagem. Mude a descrição da cena e tente de novo.',
};
const PARAM_IMG = ['needs_reauth', 'server_not_connected', 'selection_required', 'not_in_manifest', 'approval_required', 'consent_required', 'blocked_by_policy', 'sem_mcp', 'held_export', 'not_granted', 'capability_disabled'];
const erroImg = e => ERROS_IMG[e?.code] || (e?.code === 'tool_error' && e.message ? 'O Magnific respondeu: ' + String(e.message).slice(0, 160) : 'A imagem não foi gerada. Tente de novo.');
const servicoImg = () => { if (!est.imagens) throw { code: 'sem_mcp' }; return est.imagens; };
async function guardarFoto(c, dados) { /* canvas pronto: sobe o arquivo, registra no banco de fotos e devolve o id */
  const blob = await est.arquivos.subir(await paraBlob(c, 'image/jpeg', .9)), id = 'f' + novoId();
  if (!await gravar('fotos', id, { blob, ...dados, em: Date.now() })) throw { code: 'gravar' };
  return id;
}
async function gerarImagem(cena, prop) { /* gera, guarda no Hub e devolve o id da foto */
  const s = servicoImg(), ref = await s.gerar(`${cena.trim().replace(/[.\s]+$/, '')}. ${MARCA.estiloImagem}`, prop);
  return guardarFoto(await reduzir(await s.trazer(ref), 1800), { nome: cena.slice(0, 200), origem: 'magnific', mag: ref });
}

/* ---------- retratos em domínio público ---------- */
const ACERVO = MARCA.citacoes ? MARCA.acervo || [] : [];
const noAcervo = nome => ACERVO.find(a => a.nomes.some(n => plano(n) === plano(nome)));
const autoresNoHub = () => [...FOTOS_AUTORES.map(f => f.autor), ...[...base.fotos.values()].filter(f => f.origem === 'commons').map(f => f.autoria)];
const autoresComRetrato = () => [...new Set([...autoresNoHub(), ...ACERVO.map(a => a.nomes[0])])];
const buscas = new Map();
function buscarNoCommons(nome) { /* devolve o id do retrato guardado no Hub */
  const r = retrato(nome); if (r) return Promise.resolve(r.id);
  const k = plano(nome); if (!buscas.has(k)) buscas.set(k, trazerRetrato(nome).finally(() => buscas.delete(k)));
  return buscas.get(k);
}
async function trazerRetrato(nome) {
  const a = noAcervo(nome); let arqs = a ? [a.arq] : [];
  if (!a) {
    if (!est.ia) throw { code: 'sem_retrato' };
    const r = await est.ia.json(`Encontre no Wikimedia Commons um retrato de ${nome} para uso em um post: pessoa falecida há mais de 70 anos, arquivo em domínio público (não serve Creative Commons), só essa pessoa na imagem, rosto visível, pelo menos 1000 px de largura. Confirme na web o nome exato do arquivo e a licença. Responda só com JSON: {"arquivos":["nome exato do arquivo, com extensão, sem File:"]}, com até 3 opções, da melhor para a pior. Se não houver certeza, devolva a lista vazia.`, { cache: false, web: true });
    const sobrenome = plano(nome).split(' ').pop();
    arqs = (Array.isArray(r?.arquivos) ? r.arquivos : []).map(x => String(x).replace(/^File:/i, '').trim()).filter(x => /\.(jpe?g|png|tiff?)$/i.test(x) && plano(x).includes(sobrenome)).slice(0, 3);
  }
  let falha = null;
  for (const arq of arqs) {
    let cid; try { cid = await servicoImg().importar(`https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(arq)}?width=1920`, plano(nome).replace(/ /g, '-') + '.jpg'); } catch (e) { if (PARAM_IMG.includes(e?.code)) throw e; console.warn('Retrato', nome, e?.code, e?.message); falha = e; continue; }
    if (!cid) continue;
    const c = await reduzir(await servicoImg().trazer(cid), 1800), rosto = await acharRosto(c);
    if (!a && (!rosto || Math.min(c.width, c.height) < 600)) continue;
    return guardarFoto(c, { nome: [...new Set([nome, ...(a?.nomes || [])])].join(', '), autoria: a?.nomes[0] || nome, origem: 'commons', fonte: 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(arq.replace(/ /g, '_')), ...(rosto ? { rosto } : {}) });
  }
  throw falha || { code: 'sem_retrato' };
}
/* a busca depende do Wikimedia e do Magnific: insiste antes de desistir */
async function retratoFirme(nome) {
  for (let v = 1; ; v++) try { return await buscarNoCommons(nome); }
    catch (e) { console.warn('Retrato', nome, `tentativa ${v}`, e?.code, e?.message); if (v === 3 || PARAM_IMG.includes(e?.code) || ['sem_retrato', 'gravar'].includes(e?.code)) throw e; await esperar(v * 3000); }
}
/* Regra: nenhuma citação é salva pela IA sem o retrato. Devolve o post completo ou null.
   Com trocar, usa outra frase de quem já tem retrato no Hub quando a busca falha. */
const semRosto = p => p.slides.filter(s => s.layout === 'frase' && !urlFoto(s.foto));
async function garantirRetrato(post, trocar, signal) {
  let p = clone(post);
  for (let v = 0; ; v++) {
    for (const s of semRosto(p)) { const nome = String(s.s || '').trim(); if (nome) try { const f = await retratoFirme(nome); Object.assign(s, { foto: f }, enquadrar(f)); } catch { } }
    if (!semRosto(p).length) return p;
    if (!trocar || v === 3 || !est.ia) return null;
    if (signal?.aborted) throw { code: 'cancelled' };
    try { p = await ajustarPost(p, pedidoTroca(), null, signal); } catch (e) { if (e?.code !== 'invalid_json') throw e; }
  }
}
const frasesUsadas = () => [...base.posts.values()].flatMap(p => p.slides || []).filter(s => s.layout === 'frase' && s.t).map(s => `${s.t} (${s.s})`).slice(-60);
const pedidoTroca = () => `Troque a citação por outra frase real, de autoria que você conhece com segurança, escrita por uma destas pessoas: ${autoresNoHub().join(', ')}. Reescreva o título interno e a legenda para combinar com a nova frase e a nova autoria. Mantenha uma lâmina "frase".${frasesUsadas().length ? ` Não use estas frases, que já saíram: ${frasesUsadas().join(' / ')}.` : ''}`;

/* gera as imagens que faltam em um post; até 3 por vez no Hub inteiro */
const img = { fazendo: new Map(), vivos: 0, espera: [], parar: null };
const vagaImg = async () => { if (img.vivos >= 3) await new Promise(ok => img.espera.push(ok)); else img.vivos++; };
const soltaImg = () => { const n = img.espera.shift(); if (n) n(); else img.vivos--; };
const gerandoImg = id => img.fazendo.has(id);
let aplicarImagem = null; /* o editor aplica no rascunho aberto */
async function imagensDoPost(id, quieto) {
  if (img.fazendo.has(id)) return false;
  const p = base.posts.get(id), pede = s => s.layout === 'frase' ? !!(String(s.s || '').trim() && !urlFoto(s.foto)) : pedeImagem(s), chave = s => s.layout === 'frase' ? 'r:' + s.s.trim() : 'c:' + s.cena, cenas = [...new Set((p?.slides || []).filter(pede).map(chave))]; if (!cenas.length) return true;
  if (!est.imagens || !est.arquivos) { if (!quieto) avisar(erroImg({ code: 'sem_mcp' })); return false; }
  img.fazendo.set(id, cenas.length); aoMudar(); let erro = null;
  await Promise.all(cenas.map(async cena => {
    await vagaImg();
    try {
      if (img.parar) throw img.parar;
      const f = await (cena[0] === 'r' ? retratoFirme(cena.slice(2)) : gerarImagem(cena.slice(2), p.prop)), usa = s => { if (pede(s) && chave(s) === cena) Object.assign(s, { foto: f }, enquadrar(f)); };
      if (!aplicarImagem?.(id, usa)) { const a = base.posts.get(id); if (a) { const n = clone(a); n.slides.forEach(usa); await salvarPost(id, n); } }
    } catch (e) { erro = e; if (PARAM_IMG.includes(e?.code)) img.parar = e; console.warn('Magnific', e?.code); }
    soltaImg();
  }));
  img.fazendo.delete(id); if (!img.fazendo.size) img.parar = null; aoMudar();
  if (erro) avisar(erroImg(erro)); else if (!quieto) avisar(cenas.length > 1 ? `${cenas.length} imagens aplicadas.` : cenas[0][0] === 'r' ? 'Retrato em domínio público aplicado.' : 'Imagem gerada e aplicada.');
  return !erro;
}

/* ---------- frequência ---------- */
const FREQ = { semana: 'Toda semana', quinzena: 'Semanas alternadas (A e B)', mes: 'Uma vez por mês' };
/* semanas (dom a sáb) contadas sem parar: o ciclo de 14 dias continua de um mês para o outro */
const semanaDe = dt => Math.floor((Date.UTC(dt.getFullYear(), dt.getMonth(), dt.getDate()) / 864e5 + 4) / 7);
/* semana A = ímpar, semana B = par. Devolve os dias de cada uma; `fase` é o formato antigo */
const ladosDe = ed => ed.freq !== 'quinzena' ? [ed.dias || [], []] : ed.diasA || ed.diasB ? [ed.diasA || [], ed.diasB || []] : ed.fase ? [ed.dias || [], []] : [[], ed.dias || []];
/* semana com menos publicações das outras editorias alternadas: 0 = A, 1 = B */
function ladoLivre(id) {
  const uso = [0, 0];
  for (const [k, e] of base.editorias) if (k !== id && e.ativa !== false && e.freq === 'quinzena') ladosDe(e).forEach((ds, i) => uso[i] += ds.length);
  return uso[1] < uso[0] ? 1 : 0;
}
function datasDo(ed, ano, mes, tudo = false) { /* mes 0-11 */
  const out = [], n = new Date(ano, mes + 1, 0).getDate(), h = hoje(), lados = ladosDe(ed);
  for (let d = 1; d <= n; d++) {
    const dt = new Date(ano, mes, d), vez = Math.ceil(d / 7);
    if (!lados[ed.freq === 'quinzena' && semanaDe(dt) % 2 === 0 ? 1 : 0].includes(dt.getDay())) continue;
    if (ed.freq === 'mes' && vez !== 1) continue;
    const s = iso(dt); if (tudo || s >= h) out.push(s);
  }
  return out;
}
function pendentes(ano, mes) { /* a vaga está preenchida se a editoria já tem post nesse dia ou sobrando na mesma semana */
  const out = [], h = hoje(), sem = s => semanaDe(deIso(s)), este = iso(new Date(ano, mes, 1)).slice(0, 7);
  for (const [id, ed] of base.editorias) {
    if (ed.ativa === false) continue;
    const vagas = [-1, 0, 1].flatMap(x => { const m = new Date(ano, mes + x, 1); return datasDo(ed, m.getFullYear(), m.getMonth(), true); });
    const tem = [...base.posts.values()].filter(p => p.ed === id && (p.planejado || p.data)).map(p => p.planejado || p.data), ja = new Set(tem), sobra = {};
    for (const s of tem) if (!vagas.includes(s)) sobra[sem(s)] = (sobra[sem(s)] || 0) + 1;
    for (const data of vagas) {
      if (ja.has(data)) continue;
      if (sobra[sem(data)] > 0) { sobra[sem(data)]--; continue; }
      if (data >= h && data.startsWith(este)) out.push({ ed: id, data });
    }
  }
  return out.sort((a, b) => a.data < b.data ? -1 : 1);
}
const nomesDias = ds => ds.map(d => DIAS[d].toLowerCase()).join(', ');
const resumoFreq = ed => ed.freq === 'quinzena' ? ladosDe(ed).map((ds, i) => ds.length ? `Semana ${'AB'[i]}: ${nomesDias(ds)}` : '').filter(Boolean).join(' · ') : `${FREQ[ed.freq] || ''}: ${nomesDias(ed.dias || [])}`;

/* ---------- IA ---------- */
const guiaCompleto = () => MARCA.guia + assinatura().split('\n').map(l => '    ' + l).join('\n') + '\n';
const guiaIA = () => MARCA.guia.replace(/## Assinatura[\s\S]*/, '');
const FORMATO = { estatico: 'Estático', carrossel: 'Carrossel' };
const txt = (v, n) => String(v ?? '').trim().slice(0, n);
function limparLamina(s) {
  const l = LAYOUTS[s?.layout] ? s.layout : 'texto', L = LAYOUTS[l], o = { layout: l, t: txt(s?.t, 400), s: txt(s?.s, 300), tema: TEMAS[s?.tema] ? s.tema : l === 'lista' ? MARCA.temaLista : TEMA0, foto: null };
  const id = l === 'frase' ? retrato(s?.s)?.id : s?.foto;
  if (L.foto && id && urlFoto(id)) { o.foto = id; Object.assign(o, enquadrar(id)); }
  if (L.foto && l !== 'frase' && txt(s?.cena, 500)) o.cena = txt(s.cena, 500);
  if (L.itens) o.itens = (Array.isArray(s?.itens) ? s.itens : []).slice(0, L.max).map(i => ({ t: txt(i?.t ?? i, 80), d: txt(i?.d, 220) }));
  return o;
}
const FORMA = `Cada lâmina é {"layout","t","s","itens","cena","tema"}:
${Object.entries(LAYOUTS).map(([k, v]) => `- "${k}": ${v.uso}. t = ${v.t}${v.s ? `; s = ${v.s}` : ''}${v.itens ? `; itens = [{"t","d"}] ${v.itens}${v.so ? ' (só t)' : ''}` : ''}`).join('\n')}
"tema" é ${Object.keys(TEMAS).map(k => `"${k}"`).join(', ').replace(/, ([^,]*)$/, ' ou $1')} (lista usa "${MARCA.temaLista}"). "cena" descreve a imagem que será gerada para a lâmina: em inglês, 20 a 45 palavras, com quem aparece, a ação, o lugar, a luz e os objetos ligados ao assunto do post; varie idade, gênero, aparência e ambiente entre os posts; pessoas fictícias, nunca reais; não cite estilo, texto, letras nem marcas. Preencha "cena" em toda lâmina "capa", "destaque", "texto" e "cta" que fique melhor com foto, sempre na primeira lâmina quando ela não for citação, e em no máximo 3 lâminas por post; nas outras use null. O texto da arte é curto: título até 8 palavras, apoio até 18, definição até 14. Não coloque aspas em volta de outros textos além das citações.`;

const regraAutor = () => !MARCA.citacoes ? '' : `CITAÇÕES: o fundo é sempre o retrato de quem escreveu a frase, em domínio público. Escolha a autoria nesta lista, que já tem retrato: ${autoresComRetrato().join(', ')}. Só fuja da lista se a descrição da editoria ou o pedido exigir outra pessoa, falecida há mais de 70 anos. Varie a autoria entre os posts. Em "s" escreva só o nome completo.`;

const ERROS = {
  retrato: 'Uma citação não foi criada porque o retrato não veio. Gere de novo para completar a data.',
  rate_limited: 'O limite de uso do Claude foi atingido. Espere um pouco e gere de novo: só as datas que faltam serão criadas.',
  not_granted: 'O uso do Claude não foi autorizado nesta página. Recarregue e permita para gerar conteúdo.',
  sampling_disabled: 'O Claude não está disponível para esta conta.', session_expired: 'Sua sessão expirou. Entre de novo no Claude.',
  refused: 'O Claude não aceitou esse pedido. Ajuste o texto e tente de novo.', invalid_json: 'A resposta veio incompleta. Tente de novo.',
};
const erroIA = e => ERROS[e?.code] || 'A geração falhou. Tente de novo.';
const semIA = () => est.local ? 'Esta é a cópia local, sem IA. Abra o Hub publicado para gerar conteúdo.' : 'A IA não está disponível nesta sessão.';

/* título e termos de um post, para a IA não repetir nem o tema nem as palavras */
const jaUsado = (titulo, slides) => { const t = (slides || []).filter(s => s.layout === 'lista').flatMap(s => (s.itens || []).map(i => i.t)).filter(Boolean); return titulo + (t.length ? ` (termos: ${t.join(', ')})` : ''); };
function pedidoEditoria(ed, datas, titulos) {
  return `Você é a pessoa redatora de redes sociais ${MARCA.quem}. Siga este guia:

${guiaIA()}
Crie ${datas.length} publicação(ões) de Instagram para a editoria abaixo.

EDITORIA: ${ed.titulo}
DESCRIÇÃO: ${ed.desc || '(sem descrição)'}
FORMATO: ${ed.formato === 'carrossel' ? 'carrossel de 3 a 6 lâminas; a última usa o layout "fim" ou "cta"' : 'estático, exatamente 1 lâmina'}
PROPORÇÃO: ${ed.prop}
IDIOMA: ${ed.idioma}
DATAS: ${datas.map(d => `${d} (${DIAS[deIso(d).getDay()]})`).join('; ')}
${ed.refTxt ? `\nLEGENDAS DE REFERÊNCIA (imite tom, tamanho e estrutura; não copie):\n${ed.refTxt.slice(0, 5000)}\n` : ''}${ed.refs?.length ? '\nAs imagens anexas são posts de referência: siga a estrutura e o tipo de conteúdo delas.\n' : ''}
${titulos.length ? `Temas e termos já usados, do mais antigo ao mais recente, não repita:\n${titulos.slice(-60).join('\n')}\n` : ''}
${regraAutor()}

${FORMA}

Regras:
- Um tema diferente por data. Aproveite datas comemorativas quando couber na editoria.
- Quando a descrição listar categorias, elas são áreas de busca, não temas. Escolha dentro da categoria um assunto específico e use o nome dele na capa, no título e na legenda. Nunca use o nome da categoria como tema. Não repita a categoria em datas seguidas.
${MARCA.regras.map(r => `- ${r}\n`).join('')}${MARCA.citacoes ? '- Citações: só frases reais, com autoria que você conhece com segurança. Na dúvida, escolha outra.' : '- Só use fatos reais.'}${ed.web ? ' Confirme cada fato e citação na web.' : ''}
- Não invente preços, descontos ou promoções que não estejam na descrição.${ed.fotoReal ? '\n- Esta editoria usa só fotos reais, que a equipe coloca depois: "cena" é null em todas as lâminas.' : ''}
- "legenda" vai sem assinatura e sem contatos, porque o app acrescenta. Pode terminar com 1 ou 2 hashtags do tema.

Responda só com JSON: {"posts":[{"data":"AAAA-MM-DD","titulo":"nome interno curto","legenda":"...","slides":[...]}]}`;
}

const ger = { ativo: false, vagas: [], feitos: 0, total: 0, ctl: null };
async function gerarMes(ano, mes, so) {
  if (ger.ativo) return; if (!est.ia) return avisar(semIA());
  const vagas = pendentes(ano, mes).filter(v => !so || v.ed === so); if (!vagas.length) return avisar('Todas as datas deste mês já têm publicação.');
  Object.assign(ger, { ativo: true, vagas, feitos: 0, total: vagas.length, ctl: new AbortController() }); aoMudar();
  const lotes = [];
  for (const id of new Set(vagas.map(v => v.ed))) { const ds = vagas.filter(v => v.ed === id).map(v => v.data); for (let i = 0; i < ds.length; i += 4) lotes.push({ id, ds: ds.slice(i, i + 4) }); }
  let erro = null, parar = false;
  const ocupada = new Set();
  const trabalhar = async () => {
    while (!parar) {
      /* lotes da mesma editoria rodam em sequência, para não repetir temas */
      const n = lotes.findIndex(l => !ocupada.has(l.id)); if (n < 0) { if (!lotes.length) return; await new Promise(r => setTimeout(r, 300)); continue; }
      const { id, ds } = lotes.splice(n, 1)[0], ed = base.editorias.get(id); if (!ed) continue; ocupada.add(id);
      try {
        const tit = [...base.posts.values()].filter(p => p.ed === id).sort((a, b) => (a.data || '').localeCompare(b.data || '')).map(p => jaUsado(p.titulo, p.slides));
        const op = { signal: ger.ctl.signal, cache: false };
        if (ed.refs.length && est.ia.maxImagens) op.imagens = (await Promise.all(ed.refs.slice(0, est.ia.maxImagens).map(r => dataBlob(urlRef(r)).catch(() => null)))).filter(Boolean);
        if (ed.web) op.web = true;
        const r = await est.ia.json(pedidoEditoria(ed, ds, tit), op), ps = Array.isArray(r) ? r : r?.posts || [];
        if (!ps.length) throw { code: 'invalid_json' };
        for (const [k, data] of ds.entries()) {
          const p = ps.find(x => x?.data === data) || (ps.some(x => ds.includes(x?.data)) ? null : ps[k]); if (!p) { erro ??= { code: 'invalid_json' }; continue; }
          let sl = (Array.isArray(p.slides) ? p.slides : []).slice(0, ed.formato === 'carrossel' ? 10 : 1).map(limparLamina);
          if (!sl.length) sl = [limparLamina({ layout: 'texto', t: p.titulo })];
          if (ed.fotoReal) for (const l of sl) delete l.cena;
          const novo = await garantirRetrato({ ed: id, data, planejado: data, hora: ed.hora || '', titulo: txt(p.titulo, 120) || ed.titulo, legenda: txt(p.legenda, 2000) + '\n\n_\n' + assinatura(), prop: ed.prop, status: 'revisar', slides: sl }, true, ger.ctl.signal);
          if (!novo) { erro ??= { code: 'retrato' }; continue; }
          /* outra janela pode ter criado esta data enquanto a IA escrevia */
          if ([...base.posts.values()].some(x => x.ed === id && (x.planejado || x.data) === data)) { ger.total--; continue; }
          const pid = 'p' + novoId(), ok = await salvarPost(pid, novo);
          if (!ok) { parar = true; ger.ctl.abort(); break; }
          imagensDoPost(pid, true);
          ger.feitos++;
        }
      } catch (e) {
        if (e?.code === 'cancelled') parar = true; else { erro = e; if (['rate_limited', 'not_granted', 'sampling_disabled', 'session_expired', 'not_declared'].includes(e?.code)) { parar = true; } else console.error(e); }
      }
      ocupada.delete(id); ger.vagas = ger.vagas.filter(v => !(v.ed === id && ds.includes(v.data))); aoMudar();
    }
  };
  await Promise.all([trabalhar(), trabalhar()]);
  const f = ger.feitos; Object.assign(ger, { ativo: false, vagas: [] }); aoMudar();
  avisar(erro ? `${f} de ${ger.total} criadas. ${erroIA(erro)}` : f === ger.total ? `${f} ${f === 1 ? 'publicação criada' : 'publicações criadas'}. Dê dois cliques em uma para editar.` : `Geração interrompida com ${f} de ${ger.total} criadas.`);
}

async function ajustarPost(post, pedido, so, signal) {
  const ed = base.editorias.get(post.ed), mini = { titulo: post.titulo, legenda: post.legenda, slides: post.slides.map(({ layout, t, s, itens, cena, tema, foto }) => ({ layout, t, s, itens, cena, tema, temFoto: !!foto })) };
  const r = await est.ia.json(`Você edita publicações de Instagram ${MARCA.quem}. Siga este guia:

${guiaIA()}
${ed ? `Editoria: ${ed.titulo}. ${ed.desc || ''} Idioma: ${ed.idioma}.\n` : ''}

${regraAutor()}

${FORMA}

PUBLICAÇÃO ATUAL:
${JSON.stringify(mini)}

PEDIDO: ${pedido}

A lâmina com temFoto já tem imagem. Para manter a imagem, devolva "cena" igual à atual. Só escreva uma "cena" nova se o pedido mudar o assunto ou a imagem.

${so === 'legenda' ? 'Altere só a legenda, preservando a assinatura final (depois do "_"). Responda só com JSON: {"legenda":"..."}' : 'Faça só o que o pedido exige e devolva o restante igual, com as lâminas na mesma ordem. Preserve a assinatura final da legenda (depois do "_"). Responda só com JSON: {"titulo","legenda","slides":[...]}'}`, { signal, cache: false });
  const n = clone(post);
  if (typeof r?.legenda === 'string' && r.legenda.trim()) n.legenda = r.legenda.slice(0, 2200);
  if (so !== 'legenda') {
    if (r?.titulo) n.titulo = txt(r.titulo, 120);
    if (Array.isArray(r?.slides) && r.slides.length) n.slides = r.slides.slice(0, 10).map((s, i) => { const a = post.slides[i] || {}, b = limparLamina(s); if (ed?.fotoReal) delete b.cena; const mantem = b.layout !== 'frase' && a.layout !== 'frase' && LAYOUTS[b.layout].foto && a.foto && (!b.cena || b.cena === a.cena); if (mantem) { delete b.foto; if (a.cena) b.cena = a.cena; if (a.layout !== b.layout) for (const k of ['foto', 'px', 'py', 'zoom', 'esc']) if (a[k] !== undefined) b[k] = a[k]; } else if (a.foto === b.foto) for (const k of ['px', 'py', 'zoom', 'esc', 'rt', 'rq', 're', 'rd']) delete b[k]; return a.layout === b.layout ? { ...a, ...b } : b; });
  }
  return n;
}

/* ---------- arquivos ---------- */
async function baixar(nome, blob) {
  if (!est.baixar) return avisar('O download não está disponível nesta sessão.');
  try { await est.baixar(nome, blob); } catch (e) { if (e?.code !== 'declined') avisar('O arquivo não foi salvo. Tente de novo ou abra o Hub no navegador.'); }
}
async function zipar(arqs) { /* zip sem compressão: PNG já é comprimido */
  const tab = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const crc = u => { let c = ~0; for (const b of u) c = tab[(c ^ b) & 255] ^ (c >>> 8); return ~c >>> 0; };
  const partes = [], dir = []; let pos = 0, td = 0; const enc = new TextEncoder();
  for (const { nome, blob } of arqs) {
    const u = new Uint8Array(await blob.arrayBuffer()), n = enc.encode(nome), x = crc(u);
    const cab = (sig, ex) => { const v = new DataView(new ArrayBuffer(ex ? 46 : 30)); let o = 0; const w2 = a => { v.setUint16(o, a, true); o += 2; }, w4 = a => { v.setUint32(o, a, true); o += 4; };
      w4(sig); if (ex) w2(20); w2(20); w2(0x800); w2(0); w2(0); w2(0x21); w4(x); w4(u.length); w4(u.length); w2(n.length); w2(0); if (ex) { w2(0); w2(0); w2(0); w4(0); w4(pos); } return new Uint8Array(v.buffer); };
    const d = cab(0x02014b50, 1); dir.push(d, n); td += d.length + n.length;
    partes.push(cab(0x04034b50), n, u); pos += 30 + n.length + u.length;
  }
  const f = new DataView(new ArrayBuffer(22)); f.setUint32(0, 0x06054b50, true); f.setUint16(8, arqs.length, true); f.setUint16(10, arqs.length, true); f.setUint32(12, td, true); f.setUint32(16, pos, true);
  return new Blob([...partes, ...dir, f.buffer], { type: 'application/zip' });
}

/* ---------- editorias prontas da marca ---------- */
async function criarModelos() {
  for (const { _refs, ...m } of MARCA.editorias) {
    const refs = []; for (const r of _refs || []) try { refs.push((await reduzir(await dataBlob(`assets/ref-${r}.jpg`), 520)).toDataURL('image/jpeg', .7)); } catch { }
    if (!await gravar('editorias', 'e' + novoId(), { refTxt: '', ...m, refs: await guardarRefs(refs), ativa: true, em: Date.now() })) return;
  }
  const n = MARCA.editorias.length; avisar(`${n} ${n === 1 ? 'editoria criada' : 'editorias criadas'}. Revise e clique em Gerar mês.`);
}
