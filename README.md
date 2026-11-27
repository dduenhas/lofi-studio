<div align="center">

<img src="docs/screenshots/01-criar.webp" alt="Interface do Lo-Fi Studio" width="880">

# Lo-Fi Studio

**Um estúdio de lo-fi hip-hop que cabe numa pasta.** Você escolhe o clima e a duração, o Maestro compõe harmonia, beat, melodia e mixagem — e tudo continua editável.

[![versão](https://img.shields.io/github/v/release/dduenhas/lofi-studio?color=a78bfa&label=vers%C3%A3o)](https://github.com/dduenhas/lofi-studio/releases/latest)
![testes](https://img.shields.io/badge/testes-37%2F37-22d3ee)
![runtime](https://img.shields.io/badge/depend%C3%AAncias%20de%20runtime-zero-34d399)
![licença](https://img.shields.io/badge/licen%C3%A7a-MIT-fbbf24)
![plataformas](https://img.shields.io/badge/Windows%20%C2%B7%20macOS%20%C2%B7%20Linux%20%C2%B7%20navegador-94a3b8)

[Download](#download) · [Versão web](#versão-web-sem-instalar-nada) · [Funcionalidades](#o-que-faz-e-por-que-é-diferente) · [Arquitetura](#arquitetura) · [Escolhas técnicas](#escolhas-técnicas-e-o-porquê)

</div>

---

## Por que isso existe

Quase todo app de música parte do princípio de que você já sabe o que está fazendo: uma grade de piano roll vazia, 400 parâmetros, um reverb com nome em inglês. Para quem nunca produziu nada, a primeira tela é um teste de paciência — e a primeira meia hora costuma terminar em silêncio.

Lo-Fi Studio inverte a ordem. **Ele começa com uma faixa pronta e boa**, no clima que você pediu, e a partir daí deixa você mexer. O botão que importa não é "novo projeto vazio": é *Gerar faixa*. A tela nunca está vazia, nenhuma ação destrói o que existe (Ctrl+Z está em toda parte) e existe alguém olhando o resultado com você: o Maestro.

É um app de autor solo, sem backend, sem conta, sem assinatura — escrito em JavaScript puro, com áudio sintetizado no próprio navegador.

## A filosofia

| Princípio | O que isso significa na prática |
|---|---|
| **A máquina propõe, você decide** | O Maestro nunca bloqueia uma escolha ruim: ele dá uma **nota de 0 a 100**, explica em português o que está destoando e oferece **Corrigir** com um clique. Você aprende a diferença entre "soa estranho" e "está errado". |
| **O que você ouve é o que sai no arquivo** | Player e exportação usam **o mesmo grafo de áudio e a mesma lista de eventos**. Não existe um "render" que soa diferente do preview. |
| **Nada de samples, nada de nuvem** | Todos os instrumentos, baterias e texturas (vinil, chuva, chiado, lareira) são **sintetizados por código**. O app não baixa áudio, não faz requisição de rede e funciona offline. |
| **Nenhuma tela em branco** | A faixa já está tocando quando você abre. Templates, "Surpreenda-me", variação e correções existem para que o primeiro resultado chegue em segundos — não em horas de tutorial. |
| **Tudo é editável depois** | Estrutura por seções, camadas liga/desliga, acordes, timbres, padrão de bateria, efeitos. O que o Maestro escolheu é só um ponto de partida — nada é caixa-preta. |

## O que faz e por que é diferente

| | Funcionalidade | Por que importa para quem nunca produziu |
|---|---|---|
| 🧠 | **Maestro com nota e correções** | 26 regras musicais e de mixagem viram avisos em português — "Andamento rápido demais para lo-fi", "Som brilhante demais", "Escala da melodia choca com a harmonia" — cada um com um botão **Corrigir**. **Afinar tudo** aplica todas de uma vez. |
| 💬 | **Chat em português** | "mais triste", "mais jazzy", "mais lento", "mais chuva", "sem bateria", "em lá menor", "um tom acima", "faixa de 10 minutos" viram edição estruturada. Sem menu, sem jargão. |
| 🎲 | **Gerar faixa em 3 cliques** | Clima + energia + duração (1–30 min) e a faixa nasce completa: tom, progressão, beat, melodia, texturas e mixagem coerentes entre si. |
| 📐 | **Melodia sempre em notas do acorde** | Nos tempos fortes a melodia cai em notas da harmonia — é o truque que faz a música "induzir ao acerto" mesmo quando gerada por um algoritmo. |
| 🎹 | **Progressões recomendadas com pré-escuta** | Em vez de pedir que você digite acordes, o app ranqueia progressões por clima e modo, mostra o nome ("C maior: IVmaj9 → iii7 → vi7 → ii7") e toca antes de aplicar. |
| ⏱️ | **Estrutura longa automática** | Uma faixa de 30 minutos não é um loop de 8 compassos: são 80+ seções (intro, verso, groove, melodia, respiro, final) com viradas, densidade e camadas variando. |
| 🥁 | **Beats por grade, texto ou MIDI** | Clique nas casas, cole um padrão em texto (`kick: X.....o..x......`) ou importe bateria General MIDI. Um tutorial dentro do app ensina a sintaxe. |
| 🎛️ | **Timbres e texturas de lo-fi de verdade** | 22 timbres sintetizados, 5 kits de bateria com volume e sample por peça, e a cadeia clássica: saturação, filtro abafado, fita com wow/flutter, reverb, sidechain. |
| 💾 | **WAV sem estourar a memória** | Exporta faixas de 30 min renderizando em blocos de 40 s e escrevendo em streaming no disco. |
| ↩️ | **Desfazer em tudo** | Cada ação (inclusive "Afinar tudo" e comandos do chat) é um snapshot. Ctrl+Z sempre volta. |

<div align="center">

<img src="docs/screenshots/02-maestro.webp" alt="Painel do Maestro com nota, análise e chat" width="880">

*O Maestro avalia a faixa, aponta o que destoa e conversa em português.*

</div>

## Download

Arquivos na página de [**releases**](https://github.com/dduenhas/lofi-studio/releases/latest):

| Arquivo | Tamanho | Para quê |
|---|---|---|
| [`Lo-Fi-Studio-Setup-1.0.0.exe`](https://github.com/dduenhas/lofi-studio/releases/download/v1.0.0/Lo-Fi-Studio-Setup-1.0.0.exe) | 82,4 MB | Instalador para Windows (instala **por usuário**, sem pedir senha de administrador) |
| [`Lo-Fi-Studio-1.0.0.exe`](https://github.com/dduenhas/lofi-studio/releases/download/v1.0.0/Lo-Fi-Studio-1.0.0.exe) | 82,1 MB | Versão portátil: roda sem instalar, direto do pendrive se quiser |

> [!WARNING]
> **O Windows vai avisar que o app é "desconhecido" (SmartScreen).** Isso acontece porque o executável **não é assinado com certificado digital** — um certificado de code signing custa dinheiro e este é um projeto independente. O aviso é sobre a *falta de assinatura*, não sobre um vírus encontrado.
>
> Para instalar: clique em **Mais informações → Executar assim mesmo**. Se preferir não fazer isso (é uma decisão legítima), use a [versão web](#versão-web-sem-instalar-nada), que não instala nada, ou compile o app a partir do código — as instruções estão em [Rodar a partir do código](#rodar-a-partir-do-código).
>
> Para conferir que o arquivo baixado é o mesmo que foi publicado:
>
> ```powershell
> Get-FileHash "Lo-Fi-Studio-Setup-1.0.0.exe" -Algorithm SHA256
> # 3a5d9fc6387feffaf9ed5a5f9e8f9c4ed4c47c8e73b8908993dae05f80c082af
> ```

O app não faz nenhuma chamada de rede: depois de aberto, você pode desligar o wi-fi e continuar usando. O instalador cria atalho no Menu Iniciar e na Área de Trabalho, e pode ser removido por *Configurações → Aplicativos*.

## Versão web, sem instalar nada

O mesmo código roda no navegador (Chrome, Edge, Firefox, Safari) — é a mesma pasta `src/`, servida como site estático. O link de produção está no campo **Homepage** deste repositório.

Diferenças em relação ao desktop, e só essas:

- **Salvar projeto** e **Exportar WAV** viram download do navegador (o desktop abre a janela nativa de salvar e escreve em streaming).
- O projeto em edição fica no armazenamento local do navegador.
- Nada de áudio é enviado para servidor nenhum — o processamento é todo local, no seu computador.

## Como usar (3 passos)

1. **Criar** → escolha o clima, a energia e a duração → **Gerar faixa**. Ou carregue um dos **9 templates**.
2. Aperte **Espaço** para tocar. Tudo o que você mexer é aplicado **ao vivo**, sem parar a música.
3. **Exportar WAV** (Ctrl+E). Faixas longas são renderizadas em blocos.

Atalhos: `Espaço` tocar/pausar · `Ctrl+Z` desfazer · `Ctrl+S` salvar · `Ctrl+O` abrir · `Ctrl+E` exportar · `Ctrl+G` variação.

## As abas

<div align="center">

| | |
|---|---|
| <img src="docs/screenshots/03-harmonia.webp" width="420"><br>**Harmonia** — tom, modo, transposição, progressões recomendadas com pré-escuta e editor de acordes (grau + tipo) | <img src="docs/screenshots/04-instrumentos.webp" width="420"><br>**Instrumentos** — timbre, padrão rítmico, brilho, oitava e volume por camada; bateria com mute e samples seus |
| <img src="docs/screenshots/05-beats.webp" width="420"><br>**Beats** — 20 beats prontos, busca, pré-escuta, editor em grade, importação por texto e MIDI | <img src="docs/screenshots/06-estrutura.webp" width="420"><br>**Estrutura** — seções com duração, camadas, bateria cheia/mínima/muda, intensidade e virada |
| <img src="docs/screenshots/07-mix.webp" width="420"><br>**Mix & Efeitos** — BPM, swing, humanização, calor, fita, saturação, bitcrush, sidechain, largura, reverb e sons de fundo | <img src="docs/screenshots/08-exportar.webp" width="420"><br>**Exportar** — duração, tamanho estimado, qualidade (44,1 / 48 / 32 kHz) e fade-out |

</div>

## Inserir seus próprios beats

Um compasso = 16 casas. `X` forte · `x` normal · `o` fantasma · `.` silêncio.

1. **Grade**: clique nas casas (o app cria uma cópia sua; o beat original fica intacto).
2. **Texto**: cole algo como
   ```
   nome: Meu Boom Bap
   bpm: 84
   swing: 25
   kick:  X.....o..x......
   snare: ....X.......X...
   hat:   x.x.x.x.x.x.x.x.
   ```
   (`|` separa compassos; aceita `bumbo/caixa/palma/chimbal` e atalhos `k s h c`.)
3. **MIDI**: importa bateria General MIDI (36 bumbo, 38 caixa, 42/46 chimbais, canal 10).
4. **Samples**: Instrumentos → Bateria → `+ sample` troca o som sintético de qualquer peça pelo seu (WAV/MP3/OGG, até 4 s).

## Arquitetura

<div align="center">

<img src="docs/diagrams/arquitetura.svg" alt="Diagrama de arquitetura: material musical, áudio, Maestro, interface e cascas" width="900">

</div>

Um único objeto de projeto (JSON) é a fonte da verdade. O compositor o transforma em uma lista de eventos; o motor de áudio toca ou renderiza essa lista; o Maestro lê o mesmo objeto e devolve patches. Nenhum módulo conhece a interface.

| Arquivo | Linhas | Papel |
|---|---:|---|
| `src/js/theory.js` | 245 | notas, escalas, acordes, voicings com condução de vozes, RNG com semente |
| `src/js/beats.js` | 274 | banco de 20 beats, parser de texto, importador MIDI |
| `src/js/instruments.js` | 508 | 22 timbres sintetizados, 5 kits, texturas |
| `src/js/project.js` | 106 | modelo do projeto e geração de estruturas longas |
| `src/js/composer.js` | 238 | projeto → linha do tempo de eventos (determinística por semente) |
| `src/js/engine.js` | 392 | cadeia lo-fi, player em tempo real, render WAV em blocos |
| `src/js/maestro.js` | 252 | geração, análise, nota, correções e chat |
| `src/js/templates.js` | 58 | 9 faixas prontas |
| `src/js/ui-*.js` + `app.js` | 1.119 | interface (6 abas, painel do Maestro, atalhos) |
| `main.js` / `preload.js` | 150 | casca Electron: janela, diálogos, gravação em streaming, dados do usuário |

### A cadeia de áudio

<div align="center">

<img src="docs/diagrams/cadeia-de-audio.svg" alt="Grafo de áudio: camadas, pan, sidechain, saturação, filtros, fita, reverb, compressor e saída" width="900">

</div>

### Exportação em blocos

<div align="center">

<img src="docs/diagrams/exportacao.svg" alt="Pipeline de exportação: render de 40 s por bloco com pre-roll e descarte da sobra" width="900">

</div>

## Escolhas técnicas e o porquê

- **Web Audio API em vez de Tone.js / Howler / samples.** Escrever os sintetizadores com `OscillatorNode`, `BufferSource` e `BiquadFilter` deu controle total sobre o timbre e custou zero byte de download. Não há árvore de dependências: as 3.200 linhas de JavaScript somam **182 KB** de código-fonte, servidas como estão.
- **Sem build, sem bundler, sem framework.** 17 arquivos `.js` carregados por `<script>`. Você abre `src/index.html`, salva, aperta F5. A consequência é que o mesmo código roda em Electron e em site estático **sem nenhuma bifurcação de build** — o que a Vercel serve é literalmente a pasta `src/`.
- **Determinismo por semente.** Toda aleatoriedade passa por um RNG com semente guardada no projeto. Mesma semente = mesma faixa, amostra por amostra. Isso torna possível testar áudio (níveis, cliques, duração) e é o que permite "Variação" e "Desfazer" sem gravar áudio em memória.
- **Render em blocos de 40 s com pre-roll.** Um `OfflineAudioContext` de 30 minutos exigiria cerca de 635 MB em float por canal; fatiar mantém o pico de memória baixo. O pre-roll (até 20 s do bloco anterior) existe porque reverb e compressor **têm memória**: sem repetir o trecho anterior, a emenda sairia com a cauda cortada. O resultado é medido nos testes — o maior salto entre amostras na emenda (0,021) é menor que o maior salto normal do sinal (0,074).
- **Player e exportação no mesmo grafo.** `buildGraph(ctx, project)` não sabe se o `ctx` é um `AudioContext` ao vivo ou um `OfflineAudioContext`. Uma função, dois usos, zero divergência entre preview e arquivo.
- **Streaming em vez de buffer.** No Electron o WAV é escrito no disco bloco a bloco (`stream-open/write/close` via IPC); no navegador os blocos viram um `Blob`. Nenhum dos dois precisa do arquivo inteiro na memória.
- **Electron com superfície mínima.** `nodeIntegration: false`, `contextIsolation: true` e 9 métodos expostos por `preload.js`. A interface nunca tem acesso a `fs` ou `require`.
- **NSIS por usuário, sem administrador.** Instala em `%LOCALAPPDATA%\Programs\lofi-studio`, desinstala pelas Configurações do Windows e não mexe em nada do sistema.
- **Testes que medem áudio, não pixels.** `npm test` roda o motor fora do navegador (via `node-web-audio-api`), renderiza WAV de verdade e confere cabeçalho, nível, duração, NaN, overflow e emendas.

## Rodar a partir do código

```bash
npm install
npm start            # abre o app como desktop (Electron)
npm test             # 37 testes do motor: teoria, beats/MIDI, composição, Maestro, nível e emendas
npm run test:ui      # fluxo completo na interface (Chromium via Playwright)
npm run dist         # gera instalador NSIS + portátil em dist/
```

Sem instalar nada, o app também funciona abrindo `src/index.html` num navegador (nesse modo salvar/exportar viram downloads).

## Limitações conhecidas

- Exporta **WAV** (16 bits, estéreo). MP3/FLAC ficaram fora do escopo desta versão.
- Os timbres são **sintetizados** — soam lo-fi de propósito. Para instrumentos gravados, use `+ sample` na aba Instrumentos e traga seus próprios arquivos.
- O executável não é assinado: o SmartScreen avisa no primeiro uso (veja [Download](#download)).
- Não há gravação de voz ou instrumento: é um gerador/compositor, não uma DAW.
- Níveis, emendas e ausência de cliques são verificados por **medição automática**, não por escuta — o gosto musical é seu, e as abas Mix e Instrumentos existem para isso.
- Na versão web, o projeto em edição depende do storage local do navegador para reabrir.

## Testes

`npm test` — 37 asserções que passam pelo motor inteiro, inclusive renderizando WAV:

- teoria: escalas, acordes, condução de vozes, transposição
- beats: ida e volta texto → beat, compassos múltiplos, erro claro para texto inválido, importação MIDI
- composição: determinismo por semente, eventos dentro da duração, notas em faixa MIDI válida, estrutura de 3 min e de 30 min
- Maestro: detecção de problemas, "Afinar tudo" levando a nota 44 → 100, comandos em português, templates com nota ≥ 80
- áudio: cabeçalho WAV, ausência de NaN e estouro, nível médio, duração exata e ausência de cliques nas emendas

```
37/37 testes passaram
```

## Autoria

**Diego Duenhas** — [diegoduenhas.com.br](https://diegoduenhas.com.br) · [webdiego.com.br](https://webdiego.com.br)

Código sob licença **MIT**: use, estude, modifique e redistribua (mantendo o aviso de copyright). Se você fizer uma faixa com ele, mande — o objetivo do projeto sempre foi esse.
