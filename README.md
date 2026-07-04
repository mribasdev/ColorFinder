# ColorFinder — ZenyTech

Extensão para Google Chrome que encontra, captura, salva e copia cores visíveis na tela — como uma pipeta de cor profissional. 100% local: nenhum dado sai do seu navegador.

## Instalação em modo desenvolvedor

1. Abra o Chrome e acesse `chrome://extensions`.
2. Ative o **Modo do desenvolvedor** (canto superior direito).
3. Clique em **Carregar sem compactação** (*Load unpacked*).
4. Selecione a pasta deste projeto (a que contém o `manifest.json`).
5. Fixe o ícone do ColorFinder na barra de ferramentas (ícone de quebra-cabeça → pin).

> Requer Chrome 95 ou superior (API EyeDropper).

## Como usar

1. Clique no ícone da extensão.
2. Clique em **Encontrar uma cor** (ou use o atalho `Alt+Shift+P`).
3. Clique em qualquer cor visível na tela.
4. A cor aparece no popup com HEX, RGB, HSL e nome aproximado — copie, favorite ou abra o histórico completo.

Atalho configurável em `chrome://extensions/shortcuts` (há um botão direto na tela de Configurações da extensão).

## Arquitetura

Manifest V3 + JavaScript vanilla (ES modules), **sem etapa de build** — a pasta é carregada diretamente no Chrome. React/Vite foram considerados e descartados: para um popup deste tamanho, a toolchain custaria mais do que entrega; as APIs de extensão são JS puro de qualquer forma.

**Visual:** estética neobrutalism (design system de [neobrutalism.dev](https://www.neobrutalism.dev/docs) recriado em CSS puro — a lib é React/shadcn, aqui replicamos os tokens: borda preta 2px, sombra dura 4px, cores chapadas, tipografia pesada). Fonte **JetBrains Mono** empacotada localmente (`fonts/`). Mesma linguagem visual do FontFinder (projeto irmão da ZenyTech).

```
manifest.json          Manifest V3, permissões mínimas (storage, activeTab, scripting)
background.js          Service worker: atalho de teclado, salvar cor, badge de feedback
content/picker.js      Injetado sob demanda na aba ativa; abre a EyeDropper API e
                       envia a cor ao service worker (funciona com o popup fechado)
popup/                 Popup: botão principal, cor em destaque, lista de recentes
history/               Histórico completo: busca, filtros (favoritos/site), grade e lista
options/               Configurações, exportar/importar, atalho, privacidade
lib/color.js           Conversões HEX/RGB/HSL, nome aproximado (pt-BR), puro e testável
lib/storage.js         CRUD do histórico, dedup por HEX, favoritos, export/import validado
lib/row.js             Componente de linha de cor reutilizado (popup + histórico)
lib/ui.js              Toast, clipboard, ícones SVG, download de arquivo
assets/base.css        Design system neobrutalism (tokens, botões, cards, toast)
fonts/                 JetBrains Mono (woff2, empacotada — nada é baixado da rede)
scripts/               Geração de ícones (PowerShell) e teste das conversões (Node)
icons/                 logo.svg (logo oficial) + PNGs 16/48/128 gerados dela
```

**Fluxo de captura:**

- **Página comum (`http/https/file`):** o popup envia `start-pick` ao service worker e fecha imediatamente. O worker espera 250 ms (garante que o popup terminou de fechar — abrir a pipeta durante o teardown do popup congela o Chrome em alguns ambientes Windows) e injeta `content/picker.js` na aba (via `scripting` + `activeTab`). A pipeta nativa abre na página; a cor vai por mensagem ao worker, que salva no histórico e pisca um badge de confirmação no ícone.
- **Página interna do Chrome / Web Store:** injeção não é permitida; o popup mostra uma mensagem amigável (o popup nunca abre a EyeDropper nele mesmo — era gatilho de travamento).
- **Atalho de teclado:** o service worker recebe o comando `pick-color` e injeta o picker direto — o popup nem precisa abrir.

**Dados:** tudo em `chrome.storage.local`. Cores duplicadas (mesmo HEX) não são duplicadas no histórico — a data é atualizada e o item volta ao topo. Favoritos são protegidos do limite do histórico (configurável). Dados corrompidos no storage são descartados com segurança (a leitura sempre valida e retorna lista vazia no pior caso).

## Testes

```
node scripts/color.test.mjs      # conversões de cor
powershell -File scripts/make-icons.ps1   # regenerar ícones
```

## Limitações conhecidas

- A pipeta **não funciona** em páginas internas do Chrome (`chrome://`), na Chrome Web Store e em telas protegidas por DRM — limitação do navegador, não da extensão. Nesses casos a extensão mostra feedback amigável (badge `!` / mensagem no popup).
- A EyeDropper API exige Chrome 95+. Em navegadores sem suporte, a extensão avisa em vez de quebrar.
- O Chrome limita atalhos de teclado a combinações com `Ctrl`/`Alt` (+ `Shift`) — não é possível usar uma tecla solta.
- O nome da cor é **aproximado**: menor distância até uma paleta de ~57 nomes em pt-BR.
- Exportação CSS/TXT não é reimportável (só o JSON preserva favoritos, datas e domínios).

## Melhorias futuras

- Zoom/lupa ampliada durante a seleção (a EyeDropper nativa já traz uma lupa simples).
- Paletas nomeadas (agrupar cores por projeto).
- Sugestão de cores harmônicas (complementar, análoga, tríade).
- Verificador de contraste WCAG entre duas cores do histórico.
- Sincronização opcional entre dispositivos via `chrome.storage.sync`.
- Suporte a formatos extras: OKLCH, HWB, CMYK.
- Publicação na Chrome Web Store.

---

**Privacidade:** a extensão não coleta dados, não usa analytics, não acessa rede e não salva imagens da tela. Apenas os valores das cores capturadas ficam no armazenamento local do navegador.
