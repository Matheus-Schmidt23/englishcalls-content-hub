/* ARTE: desenha cada lâmina em canvas. Cores, temas, fonte, símbolo e logos vêm de marca.js. */
const COR = MARCA.cor, TEMAS = MARCA.temas, TEMA0 = Object.keys(TEMAS)[0];
const ALTURA = { '4:5': 1350, '9:16': 1920 };

/* f = campos editáveis de cada layout */
const LAYOUTS = {
  frase: { n: 'Frase', t: 'Frase', s: 'Autoria', foto: 1, logo: 1, uso: 'citação; s = só o nome de quem escreveu. A foto é sempre o retrato dessa pessoa e entra sozinha: deixe foto null' },
  capa: { n: 'Capa de carrossel', t: 'Tema', s: 'Complemento', foto: 1, logo: 1, uso: 'abre carrossel; título de 1 a 3 palavras e complemento de uma palavra em maiúsculas' },
  destaque: { n: 'Capa institucional', t: 'Título', s: 'Apoio', foto: 1, logo: 1, uso: 'abre post de venda ou serviço; título curto e apoio em maiúsculas' },
  texto: { n: 'Foto com texto', t: 'Texto', s: 'Apoio', foto: 1, logo: 1, uso: 'uma afirmação forte sobre foto' },
  lista: { n: 'Lista', t: 'Título (opcional)', itens: 'Item e explicação', max: 5, uso: 'até 4 itens com explicação curta' },
  blocos: { n: 'Blocos', t: 'Introdução', itens: 'Blocos', max: 4, so: 1, uso: 'introdução e 4 blocos de até 4 palavras' },
  cta: { n: 'Chamada', t: 'Chamada', s: 'Próximo passo', foto: 1, uso: 'oferta ou convite para a ação; foto em tela cheia ou fundo da marca' },
  fim: { n: 'Encerramento', t: 'Texto (opcional)', uso: 'última lâmina de carrossel, com ícones de curtir, salvar, comentar e enviar' },
};
if (!MARCA.citacoes) delete LAYOUTS.frase;
for (const [k, v] of Object.entries(MARCA.layouts || {})) if (LAYOUTS[k]) Object.assign(LAYOUTS[k], v);

const FONTES = ['400', '500', '600', '700', '800', '900', 'italic 500'];
let fontesOk;
const fontes = () => fontesOk ??= Promise.race([
  Promise.all(FONTES.map(p => document.fonts.load(`${p} 40px "${MARCA.fonte}"`, 'Açãé'))).catch(() => {}),
  new Promise(r => setTimeout(r, 6000)),
]);

const imgs = new Map();
function carregar(src) {
  if (!src) return Promise.resolve(null);
  if (!imgs.has(src)) imgs.set(src, (async () => {
    try {
      const r = await fetch(src); if (!r.ok) throw 0;
      return await createImageBitmap(await r.blob());
    } catch {
      return await new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { imgs.delete(src); ok(null); }; i.src = src; });
    }
  })());
  return imgs.get(src);
}

const [BALAO, MIOLO] = [].concat(MARCA.simbolo || []).map(d => new Path2D(d));
const TRACO = {
  coracao: 'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21.2l7.8-7.8 1-1a5.5 5.5 0 0 0 0-7.8z',
  salvar: 'M5 3h14v18l-7-5.5L5 21z',
  comentar: 'M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-4-.9L3 21l1.9-5a8.4 8.4 0 0 1-.9-4 8.5 8.5 0 0 1 17-.5zM8.500 10h7M8.500 13.500h7',
  enviar: 'M22 2 2 10l7 4 3 8zM22 2 9 14M9 14v6l3-3',
  seta: 'M5 12h14M13 6l6 6-6 6',
};
function icone(c, nome, x, y, tam, cor, peso = 1.6) {
  c.save(); c.translate(x, y); c.scale(tam / 24, tam / 24);
  c.strokeStyle = cor; c.lineWidth = peso; c.lineCap = c.lineJoin = 'round';
  c.stroke(new Path2D(TRACO[nome])); c.restore();
}
const fonte = (c, peso, px) => { c.font = `${peso} ${px}px "${MARCA.fonte}", Arial, sans-serif`; };

function quebrar(c, txt, larg) {
  const out = [];
  for (const par of String(txt || '').split('\n')) {
    let l = '';
    for (const p of par.split(/\s+/).filter(Boolean)) {
      const n = l ? l + ' ' + p : p;
      if (l && c.measureText(n).width > larg) { out.push(l); l = p; } else l = n;
    }
    out.push(l);
  }
  return out.length === 1 && !out[0] ? [] : out;
}
/* Mede um bloco, reduzindo o corpo até caber em largura e altura. */
function bloco(c, txt, { peso = 500, px = 40, larg, alt = 1e4, lh = 1.2, esp = 0 }) {
  txt = String(txt || '').trim();
  for (; ; px *= .95) {
    fonte(c, peso, px); if ('letterSpacing' in c) c.letterSpacing = esp * px + 'px';
    let ls = quebrar(c, txt, larg), maior = Math.max(0, ...ls.map(l => c.measureText(l).width));
    if ((maior <= larg + 1 && ls.length * px * lh <= alt) || px < 18) {
      /* título com uma palavra sozinha na última linha: reduz um pouco o corpo para ela subir */
      if (peso === 900 && ls.length > 2 && !ls.at(-1).includes(' ')) for (let q = px * .97; q > px * .76; q *= .97) { fonte(c, peso, q); const l2 = quebrar(c, txt, larg); if (l2.length < ls.length) { px = q; ls = l2; break; } }
      fonte(c, peso, px);
      /* equilibra as linhas, para não sobrar uma palavra sozinha no fim */
      for (let w = larg * .97; ls.length > 1 && w > larg * .5; w -= larg * .03) { const q = quebrar(c, txt, w); if (q.length > ls.length || q.some(l => c.measureText(l).width > w + 1)) break; ls = q; }
      maior = Math.max(0, ...ls.map(l => c.measureText(l).width));
      return { ls, px, h: ls.length * px * lh, larg: maior, peso, lh, esp };
    }
  }
}
function pintar(c, b, x, y, cor, al = 'left') {
  fonte(c, b.peso, b.px); if ('letterSpacing' in c) c.letterSpacing = b.esp * b.px + 'px';
  c.fillStyle = cor; c.textAlign = al; c.textBaseline = 'alphabetic';
  b.ls.forEach((l, i) => c.fillText(l, x, y + i * b.px * b.lh + b.px * (b.lh / 2 + .35)));
  if ('letterSpacing' in c) c.letterSpacing = '0px';
  c.textAlign = 'left'; return y + b.h;
}
function cobrir(c, im, x, y, w, h, s) {
  const k = Math.max(w / im.width, h / im.height) * (s.zoom || 1), iw = im.width * k, ih = im.height * k;
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.drawImage(im, x - (iw - w) * (s.px ?? .5), y - (ih - h) * (s.py ?? .5), iw, ih); c.restore();
}
/* Regra das citações: o rosto nunca fica atrás do texto.
   rt, rq, re, rd = topo da cabeça, queixo e laterais do rosto, em fração da foto. yTexto = onde o texto começa. */
const ROSTO = { rt: .08, rq: .55, re: .25, rd: .75 };
const rostoDe = s => s.rt != null ? { ...ROSTO, rt: s.rt, rq: s.rq, re: s.re ?? ROSTO.re, rd: s.rd ?? ROSTO.rd } : FOTOS_AUTORES.find(f => f.id === s.foto)?.rosto || ROSTO;
function retratar(c, im, W, H, s, yTexto) {
  const r0 = rostoDe(s), r = { ...r0, rt: r0.rt + (r0.rq - r0.rt) * .25 }, m = 0 /* pode cortar um pouco do cabelo, nunca a testa ou o queixo */;
  const lim = yTexto - H * .025, entre = (a, v, b) => Math.max(a, Math.min(b, v));
  const k = Math.min(Math.max(W / im.width, H / im.height) * (s.zoom || 1), (lim - m) / (Math.max(.05, r.rq - r.rt) * im.height));
  const iw = im.width * k, ih = im.height * k, hi = Math.min(0, lim - r.rq * ih), lo = Math.min(hi, Math.max(H - ih, m - r.rt * ih)), y = hi - (hi - lo) * (s.py ?? .5);
  const falta = W - iw; let x;
  if (falta <= 0) x = entre(Math.min(0, W - m - r.rd * iw), falta * (s.px ?? .5), Math.max(falta, m - r.re * iw));
  else { const e = Math.min(falta, r.re * iw * .9); x = Math.min(falta, Math.max(e, falta - (1 - r.rd) * iw * .9)); }
  x = Math.max(Math.min(x, Math.max(0, falta)), Math.min(0, falta));
  if (x <= .5 && x + iw >= W - .5 && y + ih >= H - .5) { c.drawImage(im, x, y, iw, ih); return; }
  /* a foto precisou encolher: o fundo dela, bem desfocado, completa a arte, e as bordas se dissolvem nele */
  const p = document.createElement('canvas'); p.width = 10; p.height = 14;
  const pc = p.getContext('2d'); pc.imageSmoothingQuality = 'high'; pc.drawImage(im, 0, 0, 10, 14);
  c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  c.drawImage(p, .5, .5, 9, 13, 0, Math.min(0, y), W, Math.max(H, y + ih) - Math.min(0, y));
  const o = document.createElement('canvas'), e = c.getTransform().a || 1; o.width = Math.round(W * e); o.height = Math.round(H * e);
  const oc = o.getContext('2d'); oc.scale(e, e); oc.drawImage(im, x, y, iw, ih); oc.globalCompositeOperation = 'destination-in';
  const apagar = (x0, y0, x1, y1) => { const g = oc.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, 'rgba(0,0,0,.6)'); g.addColorStop(1, '#000'); oc.fillStyle = g; oc.fillRect(0, 0, W, H); };
  const d = iw * .14;
  if (x > .5) apagar(x, 0, x + d, 0);
  if (x + iw < W - .5) apagar(x + iw, 0, x + iw - d, 0);
  if (y + ih < H - .5) apagar(0, y + ih, 0, y + ih - d);
  c.drawImage(o, 0, 0, W, H); c.restore();
}
function balao(c, x, y, tam, ext, int) {
  c.save(); c.translate(x, y); c.scale(tam / 100, tam / 100);
  c.fillStyle = ext; c.fill(BALAO); if (int && MIOLO) { c.fillStyle = int; c.fill(MIOLO); } c.restore();
}

/* foto(id) resolve o endereço da imagem; é definida pelo app. */
async function desenhar(canvas, post, i, larg = 1080, fotoUrl = () => null) {
  const vez = canvas._vez = (canvas._vez || 0) + 1;
  const s = post.slides[i]; if (!s) return;
  const W = 1080, H = ALTURA[post.prop] || 1350, T = TEMAS[s.tema] || TEMAS[TEMA0], M = 112, LU = W - M * 2;
  const L = LAYOUTS[s.layout] ? s.layout : 'texto', k = s.tam || 1, dy = s.y || 0;
  const [, im, ib, ic] = await Promise.all([fontes(), LAYOUTS[L].foto ? carregar(fotoUrl(s.foto)) : null,
    carregar('assets/logo-icone-branco.png'), carregar('assets/logo-icone-cor.png')]);
  if (canvas._vez !== vez) return;
  canvas.width = larg; canvas.height = Math.round(larg * H / W);
  const c = canvas.getContext('2d'); c.scale(larg / W, larg / W); c.imageSmoothingQuality = 'high';
  const logo = (x, y, t, cor) => { const l = cor ? ic : ib; if (s.logo !== false && l) c.drawImage(l, x, y, t, t * l.height / l.width); };
  c.fillStyle = T.bg; c.fillRect(0, 0, W, H);

  const comFoto = im && LAYOUTS[L].foto;
  const claro = !comFoto && !!T.claro, ink = comFoto ? '#fff' : T.ink;
  const pe = H === 1920 ? 300 : 0;
  let cit = null;
  if (L === 'frase') { /* mede o texto antes, para a foto respeitar o espaço dele */
    const f = Math.round(H * .084), v = comFoto ? 30 : 44;
    const a = bloco(c, s.s, { peso: 800, px: (comFoto ? 38 : 44) * k, larg: LU }), q = bloco(c, s.t, { peso: 600, px: (comFoto ? 53 : 62) * k, larg: LU, alt: H * (comFoto ? .3 : .48), lh: 1.17 });
    let y = H - f - (comFoto ? 52 : 100) - pe * .6 - a.h - v - q.h + dy; if (comFoto) y = Math.max(y, H * .48);
    cit = { f, v, a, q, y };
  }
  if (LAYOUTS[L].foto) {
    if (comFoto) {
      if (cit) retratar(c, im, W, H, s, cit.y); else cobrir(c, im, 0, 0, W, H, s);
      const e = s.esc ?? .75, g = c.createLinearGradient(0, H * .3, 0, H * .95);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.55, `rgba(0,0,0,${e * .72})`); g.addColorStop(1, `rgba(0,0,0,${e})`);
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    } else {
      if (BALAO) balao(c, 330, -190, 1000, ...(T.simbolo || [T.alt]));
    }
  }

  if (L === 'frase') {
    c.save(); if (comFoto) { c.globalAlpha = .82; c.fillStyle = COR.principal; } else c.fillStyle = T.alt;
    c.fillRect(0, H - cit.f, W, cit.f); c.restore();
    logo(96, 78 + pe * .5, 120, claro);
    pintar(c, cit.a, M, pintar(c, cit.q, M, cit.y, ink) + cit.v, ink);
  } else if (L === 'capa') {
    const t = bloco(c, s.t, { peso: 900, px: 122 * k, larg: LU, alt: H * .4, lh: 1.02 });
    const p = bloco(c, String(s.s || '').toUpperCase(), { peso: 700, px: 54 * k, larg: LU - 110, esp: .06, lh: 1.1 });
    const y = H - 96 - pe - p.h - 14 - t.h + dy;
    logo(M, y - 138, 120, claro);
    const y2 = pintar(c, t, M, y, ink) + 14; pintar(c, p, M + 3, y2, ink);
    const r = 27 * k, cx = M + 3 + p.larg + 44 + r, cy = y2 + p.h - p.px * .55;
    c.strokeStyle = ink; c.lineWidth = 5; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.stroke(); icone(c, 'seta', cx - r * .62, cy - r * .62, r * 1.24, ink, 2.8);
  } else if (L === 'destaque') {
    if (s.logo !== false) {
      const ty = pe * .6; c.fillStyle = claro ? COR.apoio : '#fff'; c.beginPath(); c.roundRect(118, ty ? ty : -10, 136, ty ? 150 : 158, 6); c.fill();
      logo(142, ty + 34, 88, true);
    }
    const a = bloco(c, String(s.s || '').toUpperCase(), { peso: 500, px: 37 * k, larg: LU - 170, lh: 1.22 });
    const t = bloco(c, s.t, { peso: 900, px: 102 * k, larg: LU, alt: H * .42, lh: .98 });
    let y = H - 108 - pe - a.h - 36 - t.h + dy;
    /* título comprido não passa por baixo do círculo da seta: sobe até ficar livre */
    const topo = H - 276 - pe; fonte(c, t.peso, t.px);
    if (t.ls.some((l, n) => y + (n + 1) * t.px * t.lh > topo && M + c.measureText(l).width > 796)) y = Math.min(y, topo - t.h);
    pintar(c, a, M, pintar(c, t, M, y, ink) + 36, ink);
    c.fillStyle = claro ? COR.principal : '#fff'; c.beginPath(); c.arc(888, H - 186 - pe, 76, 0, 7); c.fill();
    icone(c, 'seta', 850, H - 224 - pe, 76, claro ? '#fff' : COR.principal, 2.2);
  } else if (L === 'texto') {
    logo(96, 78 + pe * .5, 120, claro);
    const a = bloco(c, s.s, { peso: 500, px: 42 * k, larg: LU, lh: 1.25 }), t = bloco(c, s.t, { peso: 900, px: 70 * k, larg: LU, alt: H * .5, lh: 1.08 });
    const esp = a.ls.length ? 28 : 0, y = H - 108 - pe - a.h - esp - t.h + dy;
    pintar(c, a, M, pintar(c, t, M, y, ink) + esp, ink);
  } else if (L === 'lista') {
    const it = (s.itens || []).filter(x => x.t || x.d), x = 104, lw = W - x * 2; let f = k, ti, bs, tot;
    for (; ; f *= .95) {
      ti = bloco(c, s.t, { peso: 900, px: 74 * f, larg: lw, lh: 1.05 });
      bs = it.map(o => [bloco(c, String(o.t || '').toUpperCase(), { peso: 700, px: 49 * f, larg: lw, lh: 1.15 }), bloco(c, o.d, { peso: 'italic 500', px: 36 * f, larg: lw, lh: 1.45 })]);
      tot = ti.h + bs.reduce((n, b) => n + b[0].h + b[1].h + 6, 0);
      if (tot + 34 * it.length <= H - 170 - pe || f < .35) break;
    }
    const gap = Math.min(96, (H - 170 - pe - tot) / Math.max(1, it.length - (ti.ls.length ? 0 : 1)));
    let y = (H - tot - gap * Math.max(0, it.length - (ti.ls.length ? 0 : 1))) / 2 + dy;
    if (ti.ls.length) y = pintar(c, ti, x, y, T.ink) + gap;
    for (const [a, b] of bs) { y = pintar(c, a, x, y, T.ink) + 6; y = pintar(c, b, x, y, T.ink) + gap; }
  } else if (L === 'blocos') {
    const it = (s.itens || []).filter(o => o.t).slice(0, 4), x = 92, lw = W - x * 2, lin = Math.ceil(it.length / 2), bh = 254, g = 24;
    const t = bloco(c, s.t, { peso: 500, px: 50 * k, larg: lw - 30, alt: H - 220 - lin * (bh + g), lh: 1.18 });
    const tot = t.h + 62 + lin * (bh + g) - g; let y = (H - tot) / 2 + dy; y = pintar(c, t, x, y, T.ink) + 62;
    it.forEach((o, n) => {
      const col = n % 2, li = n >> 1, bw = it.length === 1 || (it.length === 3 && n === 2) ? lw : (lw - g) / 2, bx = x + col * (bw + g), by = y + li * (bh + g), ch = (col + li) % 2 === 0;
      c.beginPath(); c.roundRect(bx, by, bw, bh, 12);
      if (ch) { c.fillStyle = T.ink; c.fill(); } else { c.strokeStyle = T.ink; c.lineWidth = 4; c.stroke(); }
      const b = bloco(c, o.t, { peso: 600, px: 41 * k, larg: bw - 44, alt: bh - 40, lh: 1.2 });
      pintar(c, b, bx + bw / 2, by + (bh - b.h) / 2, ch ? T.bg : T.ink, 'center');
    });
  } else if (L === 'cta') {
    const a = bloco(c, s.s, { peso: 500, px: 45 * k, larg: LU, alt: H * .25, lh: 1.24 }), t = bloco(c, s.t, { peso: 900, px: 88 * k, larg: LU, alt: H * .42, lh: 1.04 });
    const r = 66, y = H - 108 - pe - a.h - 32 - t.h + dy, cy = y - 40 - r;
    pintar(c, a, M, pintar(c, t, M, y, ink) + 32, ink);
    c.fillStyle = claro ? COR.principal : '#fff'; c.beginPath(); c.arc(M + r, cy, r, 0, 7); c.fill();
    icone(c, 'comentar', M + r - 37, cy - 37, 74, claro ? '#fff' : COR.principal, 1.8);
  } else if (L === 'fim') {
    const t = bloco(c, s.t, { peso: 800, px: 64 * k, larg: LU, alt: H * .4, lh: 1.12 }), esp = t.ls.length ? 84 : 0, y = (H - t.h - esp - 122) / 2 + dy;
    pintar(c, t, W / 2, y, T.ink, 'center');
    ['coracao', 'salvar', 'comentar', 'enviar'].forEach((n, j) => icone(c, n, 138 + j * 227, y + t.h + esp, 122, T.ink, 1.35));
  }
}
