# Content Hub

| Arquivo | Papel | Muda por marca? |
|---|---|---|
| `marca.js` | Nome, cores, temas, símbolo, guia, regras, editorias prontas, fotos e autores | Sim |
| `marca.css` | Cores e fonte da interface | Sim |
| `index.html` | Título, descrição, fonte do Google, logo do topo | Só o `<head>` e o logo |
| `assets/` | Logos, capas, fotos, referências, retratos | Sim |
| `plataforma.js` | Único arquivo que fala com o claude.ai e o Magnific. O contrato está no topo | Não |
| `dados.js` | Banco, frequência, geração por IA, retratos, backup | Não |
| `arte.js` | Desenho das lâminas | Não |
| `app.js`, `app.css` | Telas | Não |
| `testes/` | Simulador, servidor local e testes. Não é publicado | Não |

## Regras ao evoluir
- Código novo não chama `claude.*` fora de `plataforma.js` nem cita a marca fora de `marca.js`.
- Para alterar um documento, use `salvarPost`, `salvar` ou `mudarDoc`, que gravam só os campos mudados. `gravar` é para criar, e `gravar(col, id, null)` apaga.
- Formato novo de dados: aumente `VERSAO` e ensine `NORMAL` a ler o antigo. Não regrave dados ao abrir.
- `MARCA.id` e as chaves de `MARCA.temas` ficam gravadas nos dados: não renomear depois de publicar.

## Testar
```powershell
powershell -ExecutionPolicy Bypass -File testes\servir.ps1
```
Abra http://localhost:8765/testes. Todos precisam passar antes de publicar.

## Levar a outra plataforma
Escreva outra versão de `plataforma.js` com o mesmo contrato e importe o `dados.json` e a pasta `arquivos/` do backup.
As chaves da IA e do gerador de imagens ficam no servidor, nunca na página.
