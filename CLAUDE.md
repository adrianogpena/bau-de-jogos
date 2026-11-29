# Baú de Jogos

Coleção de jogos educativos e divertidos para crianças, feitos para rodar bem em **tablet** (toque, tela grande, instalável como app).

## ⚠️ Idioma: tudo em português (atenção a PT-PT vs PT-BR)

Todo o projeto é em **português**: textos da interface, histórias, nomes de variáveis de domínio, comentários, commits, documentação e mensagens de erro.

**Cuidado: o público terá crianças de Portugal e do Brasil.** As duas variantes têm diferenças de vocabulário, ortografia e gramática que importam muito em jogos de leitura e escrita.

- Nunca misture as variantes no mesmo texto. Cada texto pertence a **uma** variante (`pt-PT` ou `pt-BR`).
- Todo conteúdo de jogo (histórias, palavras, frases, instruções) deve ser escrito **por variante**, em arquivos/chaves separados, e nunca em um único texto "neutro" que acabe errado para uma das variantes.
- O código usa o tipo `Idioma = 'pt-PT' | 'pt-BR'` (em `src/compartilhado/idioma.ts`). Qualquer texto exibido deve passar por esse sistema.
- Em jogos de **escrita e leitura**, a palavra "certa" depende da variante. Ex.: a lista de palavras e a correção da resposta têm de usar a variante escolhida.
- Em dúvida sobre uma palavra ou grafia, **pergunte ao usuário** em vez de adivinhar.

### Personagem do RPG (nome e gênero)

Cada história mostra **4 personagens** (2 masculinos e 2 femininos), cada um com **nome próprio** (`PERSONAGENS` em `src/jogos/rpg/personagem.ts`; imagens em `public/imagens/rpg/herois|magos|arqueiros/`). A criança escolhe um deles (nome embaixo da imagem), e o gênero vem do personagem. Os textos usam o nome e concordam com o gênero, por `preencher()` (`src/compartilhado/idioma.ts`) e `valoresPersonagem()`:

- `{nome}` → "Clara"; `{Nome}` (maiúscula) abre a frase; `{doNome}` → "de Clara"; `{aoNome}` → "a Clara".
- `{masculino|feminino}` para artigos e adjetivos: `{pronto|pronta}`, `{o|a}`.
- Não escreva "o herói" fixo num texto narrado ao personagem: use `{nome}`.
- Personagem novo ou nome novo: acrescente em `PERSONAGENS` e rode `npm run audio:narrador` (o áudio é gerado com o nome de cada personagem).
- `npm test` confere os 12 personagens e que nenhum texto do RPG sobra com chave solta nem fica no masculino para personagem feminino.

### Diferenças comuns para vigiar

| Tema | pt-PT | pt-BR |
|---|---|---|
| Tratamento | tu (`tens`, `queres`) | você (`você tem`, `você quer`) |
| Gerúndio | `a correr`, `a brincar` | `correndo`, `brincando` |
| Pronome com verbo | `diz-me`, `viu-o` (ênclise) | `me diz`, `o viu` (próclise) |
| Ortografia | `facto`, `equipa`, `espetáculo`, `contacto` | `fato`, `equipe`, `espetáculo` (mesma grafia em alguns casos), `contato` |
| Acentuação | `António`, `bebé`, `ténis` | `Antônio`, `bebê`, `tênis` |
| Vocabulário | `autocarro`, `comboio`, `telemóvel`, `ecrã`, `rato`, `casa de banho`, `pequeno-almoço`, `miúdo`, `gelado`, `sumo` | `ônibus`, `trem`, `celular`, `tela`, `mouse`, `banheiro`, `café da manhã`, `criança`, `sorvete`, `suco` |

Esta tabela é um ponto de partida, não uma lista completa. Revise sempre o texto novo com as duas variantes em mente.

### Dinheiro

Qualquer jogo que mostre dinheiro usa o símbolo do **euro (€)** nas duas variantes (ex.: `2,50 €`), nunca reais. Decisão do usuário.

## Imagens novas

Sempre que o trabalho precisar de uma **imagem nova** (cenário, personagem, item, ícone...), primeiro **procure no banco de imagens** (`public/imagens/`) se já existe uma que sirva. Se **nenhuma** serve, **crie um prompt novo** em `docs/PROMPTS-IMAGENS.md`, para o usuário gerar quando puder, e avise-o.

- **Medida temporária permitida:** até a imagem do prompt entrar no banco, pode-se usar no lugar uma imagem comum de baixa qualidade (a existente mais próxima, emoji ou forma simples). Nunca deixe o caminho apontando para um arquivo que não existe. Registre no prompt qual arquivo é o substituto, para trocar depois.
- O prompt vai em `docs/PROMPTS-IMAGENS.md` (fila de imagens ainda não geradas). Depois que a imagem for adicionada ao projeto (e o substituto trocado), **apague o prompt** desse arquivo.
- **Economize gerações:** junte imagens pequenas (até 16 por folha) e médias (até 5) em folhas cheias, mesmo de temas diferentes, completando folhas já na fila antes de criar outra (regra em `docs/PROMPTS-IMAGENS.md`).
- Escreva o prompt **em inglês**, bem detalhado, encaixando no tema da história/app. Comece com o prompt de estilo único de `docs/GERAR-IMAGENS.md`.
- Indique o **formato**: `1:1`, `9:16`, `3:4`, `4:3` ou `16:9`. Não indique onde salvar: isso fica a cargo de outra IA. **Todo prompt, mesmo de uma só imagem, traz a linha `- **Arquivo:**` com o nome exato do arquivo a gerar** (igual ao nome do prompt; formato completo em `docs/PROMPTS-IMAGENS.md`).
- Personagens e itens soltos: fundo branco puro (#FFFFFF), para recorte.
- **Imagem nova ou alterada em `public/imagens/itens/`** (palavras, Achar itens): rode `npm run imagens:folha`, olhe a folha e confira se cada imagem mostra a palavra indicada; só então `npm run imagens:conferir`. O `npm test` falha enquanto houver imagem não conferida (pega imagens trocadas, como já aconteceu com leão e morango).

## Stack

- **TypeScript** (modo estrito) + **React** + **Vite**
- **PWA** (`vite-plugin-pwa`): instalável na tela inicial do tablet, funciona offline
- Sem backend por enquanto. Progresso salvo localmente (`localStorage`)

Por que não HTML puro: componentes reutilizáveis entre jogos, tipagem para fichas/dados/estado dos jogos e um único app instalável com todos os jogos.

## Estrutura

```
src/
  main.tsx               ponto de entrada
  App.tsx                menu inicial e navegação entre jogos
  estilos.css            estilos globais (botões grandes, toque)
  compartilhado/         código usado por vários jogos
    idioma.ts            tipo Idioma + seletor de variante
    dados.ts             rolagem de dados (d4, d6, d20...)
    palavras.ts          dicionário de palavras com pictograma (por variante)
    historias/           histórias dos jogos 1 e 2, um arquivo por história (index.ts lista as coleções)
      modelo.ts          tipos e fabula(): confere os dados ao carregar; cada parágrafo tem uma ou mais
                         palavras (`palavras: [imagem, ...]`) e o texto por variante com `{1}`, `{2}`...
    TextoNarrado.tsx     texto lido em voz alta com destaque da palavra lida
  jogos/
    registro.ts          lista de todos os jogos (adicione novos aqui)
    rpg/                 RPG: escolha de história (Rpg.tsx), com ficha, loja e dados de luta
      PedraDaLua.tsx     história 1: guerreiro, loja, mapa com enigmas
      mago/              história 2 (A Torre Encantada): tipos de mago, feitiços e energia mágica
      navio/             história 3 (O Navio Fantasma): arqueiro com flechas e distância; puzzles de toque em livro/PuzzlesVisuais.tsx
    palavras/            jogo 1: Palavras. Escolhe-se a fábula e o modo: Ler (escolher a imagem da palavra em destaque, Leitura.tsx)
                         ou Escrever em 4 níveis (letra que falta, letras na ordem, letras intrusas, teclado; Escrita.tsx)
    escape/              jogo 3: Saída Secreta (fuga, lógica). Motor reutilizável + salas (docs/SAIDA-SECRETA.md)
      tipos.ts           modelo de dados: Sala (fundo com zonas fixas), FonteNumero, Extra, Variante, Enigma
      rodada.ts          sorteia a cada rodada 3 ou 4 das 9 fontes, a ordem e a variante de cada enigma, no nível escolhido
                         (fácil, médio, difícil: cada fonte tem variantes por nível)
      MotorSala.tsx      a sala jogável: zonas tocáveis, cadeado da saída, inventário, dicas, estrelas
      enigmas/           tipos de enigma: Codigo, Ordem, Escolha, Pares (novos entram em EnigmaView.tsx)
      salas/             uma sala por arquivo (texto por variante); liste em salas/index.ts
    achar/               jogo 4: achar itens escondidos em cenas (fundo + itens soltos em camadas)
      tipos.ts           modelo de dados: Cena, ItemCena (posição em % da cena)
      cenas/             uma cena por arquivo (palavras por variante); liste em cenas/index.ts
    mapa/                jogo 5: Mapa-múndi, quebra-cabeça de países (mundo inteiro ou um continente)
      paises.ts          nome de cada país por variante e os continentes em que é peça
      dados/             peças de cada mapa (desenho, lugar e cor), geradas por `npm run mapas:gerar`; não edite à mão
      Mapa.tsx           escolha do mapa e o quebra-cabeça: zonas fixas com as peças à espera, arrastar para o mapa
    memoria/             jogo 6: Jogo da memória (figuras iguais, figura e palavra, palavra e som; 3, 6 ou 8 pares)
    quebra/              jogo 7: Quebra-cabeça com os fundos das cenas e das salas (20, 48 ou 70 peças com encaixes; no difícil o fundo não mostra a imagem); arrastar e encaixar
    matematica/          jogo 8: Matemática (menu com 4 jogos: Dados e contas (`dados/`), Mercado (`Loja.tsx`), Balança dos números, Relógio); `comum.tsx` tem o menu de níveis e a tela de partida
    dados/               Dados e contas (D40: somar 2 ou 3 dados, subtrair; 10 rodadas; usa `compartilhado/dados.ts`)
public/                  ícones do app
```

Para criar uma sala nova da Saída Secreta: siga `docs/SAIDA-SECRETA.md` (fundo com os objetos desenhados, 9 fontes de número com variantes, extras e saída; zonas acertadas com `?zonas`).

Para criar uma cena nova de achar itens: crie `src/jogos/achar/cenas/<nome>.ts` com uma `Cena` e adicione em `cenas/index.ts`. Como gerar as imagens: `docs/GERAR-IMAGENS.md`.

Mapa-múndi: para mudar o nome de um país, pôr ou tirar um país ou mudar o recorte de um mapa, edite `src/jogos/mapa/paises.ts` (ou `MAPAS` em `scripts/gerar-mapas.mjs`), rode `npm run mapas:gerar` e depois `npm run audio:narrador` (cada nome de país tem áudio). Narração do jogo: **tocar** numa peça da bandeja diz o nome do país; **arrastar** não diz nada; ao **encaixar** no lugar certo o narrador diz o nome. Países pequenos demais para o dedo não viram peça (limite `minimo` de cada mapa).

Para criar um jogo novo: crie a pasta em `src/jogos/<nome>/`, exporte um componente React e registre em `src/jogos/registro.ts`.

## Regras de design (tablet e crianças)

- **Toque primeiro**: alvos de toque com no mínimo **64 px**, botões grandes, espaçamento generoso. Nada que dependa de hover, clique direito ou teclado físico.
- Orientação paisagem e retrato devem funcionar.
  - **Cenas** (escape e achar itens) são sempre **4:3 inteiras, nunca cortadas** (os itens ficam em % do desenho). **Retrato**: cena na largura toda, palavras/mensagens/inventário embaixo. **Paisagem**: cena grande à esquerda (limitada pela altura livre) e painel de 280 px à direita. As mesmas imagens servem às duas orientações; não gere fundos em versão retrato.
  - Imagens de palavra (escrita e leitura): quadrado com `object-fit: contain`, tamanho limitado por `min(30vh, 80vw, 260px)`.
  - Teste com `npm run dev:tablet` (botão ⟳ gira a janela).
- Evitar texto pequeno e telas lotadas. Letra grande e legível (fonte clara, bom contraste).
- Feedback visual e sonoro simples para acertos e erros, sem punição dura.
- Sem anúncios, sem login, sem coleta de dados pessoais das crianças.
- Impedir zoom acidental e seleção de texto nos elementos de jogo.

## Comandos

```bash
npm install        # instalar dependências
npm run dev        # servidor de desenvolvimento (acessível na rede local para testar no tablet)
npm run servidor   # servidor local de testes, sempre na porta 5199 (http://localhost:5199/bau-de-jogos/)
npm run build      # build de produção
npm run typecheck  # checagem de tipos
npm run mapas:gerar # refaz as peças dos mapas (src/jogos/mapa/dados/) a partir das fronteiras do Natural Earth
npm test          # confere que todo texto fixo do site tem áudio e que as imagens de itens foram conferidas (roda sozinho no push)
npm run imagens:folha    # folha com as imagens de itens por conferir (cada uma com a palavra que deve mostrar)
npm run imagens:conferir # registra as imagens da folha como conferidas
```

Narrador: vozes neurais da Microsoft gravadas com o edge-tts (Raquel em pt-PT; Thalita em pt-BR, com a Francisca nas palavras e frases de até 4 palavras, onde a Thalita mistura inglês), com a voz do aparelho como reserva. Áudios das histórias: `npm run audio:narrador`; veja `docs/NARRACAO.md`. A geração é longa: rode-a em segundo plano como `node scripts/gerar-audio-narrador.mjs`, **sem redirecionar a saída** (o andamento aparece no Shell details a cada 10 s; `npm run …` passa pelo rtk, que só mostra a saída no fim) e consulte com `npm run audio:andamento` (barra, velocidade, previsão de término); não inicie uma segunda. **Texto narrado com número:** siga a regra de `docs/NARRACAO.md` (narração principal sem números quando possível, lutas por categoria de resultado, problemas de soma em uma frase por número); os números aparecem na tela.

### Testes de áudio: sempre com a página de teste

Sempre que for testar áudios (corrigir cortes, voz, pronúncia, regenerar), **gere a página HTML** e passe o caminho ao usuário em vez de copiar mp3 soltos para uma pasta: `node scripts/comparar-audios.mjs --idioma pt-BR --saida <pasta da scratchpad> --texto "..." --texto palavra` (`--peca` para um pedaço literal antigo, `--extra "rótulo=arquivo.mp3"` para um áudio solto, `--antes <rev git>`, `--titulo`, `--opcao <pasta>`, `--sem-antes`). Opções no cabeçalho do script.

**Dois modos, conforme o teste:**

- **Só avaliar os áudios que já temos** (`--sem-antes`, sem `--opcao`): cada áudio tem **✓ Aprovar / ✗ Reprovar**. Um áudio por linha, sem comparação.
- **Comparar** (padrão, com git; `--opcao` acrescenta alternativas): a linha de cada pedaço mostra **Antes** (git, padrão `HEAD`) e os **áudios novos nomeados A, B, C… na ordem, conforme a quantidade de áudios novos daquele pedaço**. A é o arquivo atual do projeto (se existir) e B, C… são as `--opcao` (uma pasta por opção, com `<hash>.mp3`). Todos os áudios da mesma palavra ou frase ficam na **mesma linha**. Em "Aprovado" marca-se o que serve: **um marcado = escolhido** (é o que o app usa na geração; Antes também pode ser o escolhido); **vários = em decisão** (o comentário diz o que falta); **nenhum marcado e com comentário = todos reprovados**; **nenhum e sem comentário = não testado**. O resultado final deve ter **exatamente um escolhido por linha**.

**Um só arquivo de teste:** ao ajustar a página ou testar mudanças nela, regenere sempre na **mesma pasta** (ex.: `scratchpad/exemplo`), sirva-a com `python -m http.server 5198 --bind 127.0.0.1` e abra no **navegador do Kedalion** (`file://` não é aceito lá), recarregando a aba em vez de abrir outra. Assim as marcas e comentários do usuário (guardados no `localStorage` da origem) ficam legíveis com `browser_eval` (chave `comparar-audios:v3:/index.html`; funções `descricao(l, rod())` e `linhas` da página) e eu leio o resultado sem copiar e colar. Firefox (`--abrir`) só se o Kedalion não estiver disponível.

A página (HTML único, sem dependências, tema claro/escuro, funciona em tela estreita) tem:

- **Sem barra de áudio:** um botão ▶ por áudio (com a duração), que vira ■ ao tocar.
- Caixa de **comentário por linha**.
- Barra fixa no topo: um botão "▶" por coluna e "Tudo, linha a linha" (tocam em sequência, destacando e rolando até a linha); **Parar**, com "Tocando n/total", "Parado" ou "Concluído"; pausa (padrão 1 s), **repetir N×**, **velocidade**, **filtro** por estado, "escolher em todas as linhas visíveis" (ex.: manter A) e resumo de totais.
- **Rodadas:** "Nova rodada" guarda a atual; na seguinte, cada linha mostra o resultado e o comentário da anterior.
- **"Copiar resultado":** uma linha por pedaço, para colar no chat: `- Custa: A`, `- Custa: A ou B (em decisão) — "..."`, `- Custa: todos reprovados — "..."`, `- Custa: não testado` (no modo simples: `aprovado`, `reprovado — "..."`).

Ao receber o resultado, use a opção escolhida de cada linha e volte a gerar só as reprovadas ou em decisão (`--texto`/`--peca` desses). Para aplicar a escolhida no app, copie o mp3 dela para `public/audio/.../t/<hash>.mp3`.

## Fluxo de trabalho (git)

- Faça **todos os ajustes direto na `main`** e dê **push na `main`**. Não crie branches nem pull requests, a menos que o usuário peça.
- Antes de começar, atualize a `main` (`git pull origin main`). Rode `npm run typecheck`, `npm run build` e `npm test` antes de enviar.
- **Texto de história novo ou alterado exige áudio novo:** rode `npm run audio:narrador` e inclua `public/audio/` no commit antes do push. O `npm test` (e o hook de pre-push) falha se faltar áudio.

## Convenções

- Commits em português, no imperativo curto (ex.: `Adiciona ficha de personagem`).
- Nomes de arquivos e pastas em português sem acentos (`escrita`, `dados.ts`).
- Componentes React em `PascalCase`, funções e variáveis em `camelCase`.
- Nada de `any` sem justificativa.
