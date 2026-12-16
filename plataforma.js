/* PLATAFORMA: a única parte que sabe onde o Hub está rodando. Para levar o Hub a outro lugar (Vercel com Supabase, por
   exemplo), escreva outro objeto com este mesmo contrato; dados.js, arte.js e app.js não mudam.

   plataforma.local            true quando é a cópia sem servidor
   plataforma.abrir(colecoes, { receber(colecao, Map, confirmado), falhar(codigo), servico(nome, objeto) })
                               escuta os dados em tempo real e entrega os serviços conforme ficam prontos. falhar('sem_acesso' | 'caiu')
   plataforma.gravar(colecao, id, doc)     documento inteiro
   plataforma.mudar(colecao, id, campos)   só os campos enviados; o documento precisa existir
   plataforma.apagar(colecao, id)
   plataforma.urlArquivo(id)

   serviços (podem faltar; o Hub esconde o que depende deles):
   ia        { json(pedido, op), texto(pedido, op), maxImagens, web }   op = { imagens: [Blob], web, rapido, signal, cache }
   arquivos  { subir(Blob) -> id, apagar(id) }
   imagens   { gerar(pedido, proporcao) -> ref, importar(url, nome) -> ref, trazer(ref) -> Blob }
   baixar    (nome, Blob) -> Promise

   Todo erro é { code }. Os códigos com mensagem própria estão em ERROS_DADOS, ERROS e ERROS_IMG, em dados.js. */
const esperar = ms => new Promise(ok => setTimeout(ok, ms));
const ehData = u => /^data:/.test(u || '');

const naClaude = () => {
  let db = null;
  /* falha passageira: tenta mais uma vez */
  const firme = async f => { try { return await f(); } catch (e) { if (e?.code !== 'unavailable') throw e; await esperar(500 + Math.random() * 900); return f(); } };
  const ref = (c, id) => { if (!db) throw { code: 'sem_acesso' }; return db.doc(`${c}/${id}`); };

  const ia = s => {
    let lim = null;
    const op = ({ imagens, web, rapido, signal, cache } = {}) => ({
      ...(imagens?.length && lim?.images ? { images: imagens.slice(0, lim.images.maxCount) } : {}), ...(web && lim?.webSearch ? { webSearch: true } : {}),
      ...(rapido ? { modelTier: 'quick' } : {}), ...(signal ? { signal } : {}), ...(cache === false ? { cache: false } : {}) });
    const o = { maxImagens: 0, web: false, json: (p, x) => s.json(p, op(x)), texto: async (p, x) => (await s(p, op(x))).text };
    o.limites = s.limits().then(l => { lim = l; o.maxImagens = l?.images?.maxCount || 0; o.web = !!l?.webSearch; }).catch(() => {});
    return o;
  };

  const imagens = m => { /* Magnific */
    const usar = (ferramenta, entrada) => m.callTool('Magnific', ferramenta, entrada, { cache: false });
    return {
      async gerar(prompt, proporcao) {
        const id = (await usar('images_generate', { prompt, aspectRatio: proporcao, count: 1 })).payload?.creations?.[0]?.identifier;
        if (!id) throw { code: 'recusou' }; return id;
      },
      importar: async (url, fileName) => (await usar('creations_upload_image', { url, fileName })).payload?.identifier || null,
      async trazer(cid) { /* espera a criação ficar pronta e devolve o arquivo */
        let pronta = false, url = '';
        for (let i = 0, falhas = 0; i < 10 && !pronta; i++) {
          let x; try { x = (await usar('creations_wait', { creationIdentifiers: [cid], timeoutSeconds: 45 })).payload?.results?.[0]; } catch (e) { if (!e?.retryable || ++falhas > 2) throw e; await esperar(3000); continue; }
          if (x?.status === 'completed') { pronta = true; url = x.results?.url || ''; }
          else if (/fail|error|cancel|reject/i.test(x?.status || '')) throw { code: 'recusou' };
          else await esperar(1500);
        }
        if (!pronta) throw { code: 'demorou' };
        /* arquivo inteiro quando a página pode buscá-lo; senão, a versão de 1024 px que o conector entrega */
        if (/^https:\/\//.test(url)) try { const b = await (await fetch(url)).blob(); if (/^image\//.test(b.type)) return b; } catch { }
        const im = (await usar('creations_read', { creationIdentifier: cid, hq: 'medium' })).content?.find(b => b.type === 'image' && b.data);
        if (!im) throw { code: 'recusou' };
        return urlParaBlob(`data:${im.mimeType || 'image/jpeg'};base64,${im.data}`);
      },
    };
  };

  return {
    local: false,
    async abrir(colecoes, { receber, falhar, servico }) {
      const pega = (n, f) => claude.use(n).then(x => x && f(x)).catch(() => {});
      pega('sample', async s => { const o = ia(s); servico('ia', o); await o.limites; servico('ia', o); });
      pega('assets', a => servico('arquivos', { subir: async b => (await a.upload(b)).id, apagar: id => a.delete(id) }));
      pega('downloads', d => servico('baixar', (nome, blob) => d.save({ filename: nome, data: blob })));
      pega('mcp', m => servico('imagens', imagens(m)));
      db = await claude.use('db').catch(() => null); if (!db) return falhar('sem_acesso');
      for (const c of colecoes) db.collection(c).onSnapshot(s => receber(c, new Map(s.docs.map(d => [d.id, d.data()])), !s.metadata.fromCache), () => falhar('caiu'));
    },
    gravar: (c, id, doc) => firme(() => ref(c, id).set(doc)),
    mudar: (c, id, campos) => firme(() => ref(c, id).update(campos)),
    apagar: (c, id) => firme(() => ref(c, id).delete()),
    urlArquivo: id => ehData(id) ? id : '/_blob/' + id,
  };
};

const noNavegador = () => { /* cópia local: guarda tudo no navegador, sem IA */
  const chave = 'hub-' + MARCA.id; let d = {};
  const salvar = () => { try { localStorage.setItem(chave, JSON.stringify(Object.fromEntries(Object.entries(d).map(([c, m]) => [c, [...m]])))); } catch { throw { code: 'sem_espaco' }; } };
  const ler = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
  return {
    local: true,
    async abrir(colecoes, { receber, servico }) {
      let g = {}; try { g = JSON.parse(localStorage.getItem(chave) || '{}'); } catch { }
      d = Object.fromEntries(colecoes.map(c => [c, new Map(g[c] || [])]));
      servico('arquivos', { subir: ler, apagar: async () => {} });
      servico('baixar', async (nome, blob) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); });
      for (const c of colecoes) receber(c, new Map(d[c]), true);
    },
    async gravar(c, id, doc) { d[c].set(id, doc); salvar(); },
    async mudar(c, id, campos) { if (!d[c].has(id)) throw { code: 'invalid_argument' }; d[c].set(id, { ...d[c].get(id), ...campos }); salvar(); },
    async apagar(c, id) { d[c].delete(id); salvar(); },
    urlArquivo: id => ehData(id) ? id : '/_blob/' + id,
  };
};
const plataforma = window.claude?.use ? naClaude() : noNavegador();
