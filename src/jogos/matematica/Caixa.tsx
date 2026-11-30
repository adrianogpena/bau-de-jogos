import { type CSSProperties, type PointerEvent as EventoPonteiro, useEffect, useRef, useState } from 'react';
import { type Idioma, type TextoPorIdioma, t } from '../../compartilhado/idioma';
import { somAcerto, somTentarDeNovo, tocarNota } from '../../compartilhado/som';
import { falarTexto } from '../../compartilhado/TextoNarrado';
import { TEXTOS_COMUNS, TelaPartida, embaralhar, sortear } from './comum';
import {
  PECAS,
  PRODUTOS,
  PecaBotao,
  type Produto,
  emPecas,
  formatarDinheiro,
  imagemPeca,
  pecaDe,
  rotuloPeca,
  somaDe,
} from './mercado';

/*
 * Modo "Na caixa do supermercado": a criança é quem está na caixa. O cliente entra a andar com o carrinho,
 * põe as compras na bancada, a criança arrasta cada produto até ao leitor (o visor soma), e no fim o cliente
 * paga certo, a menos (a criança diz quanto falta) ou a mais (a criança diz o troco e entrega-o).
 * Números só no ecrã: as falas narradas não têm valores (docs/NARRACAO.md).
 */

const TEXTOS = {
  passar: {
    'pt-PT': 'Arrasta cada produto até ao leitor.',
    'pt-BR': 'Arraste cada produto até o leitor.',
  },
  aquiTens: { 'pt-PT': 'Aqui tens o dinheiro.', 'pt-BR': 'Aqui está o dinheiro.' },
  comparar: {
    'pt-PT': 'Compara o dinheiro com o total. O que acontece?',
    'pt-BR': 'Compare o dinheiro com o total. O que acontece?',
  },
  certo: { 'pt-PT': 'Está certo', 'pt-BR': 'Está certo' },
  falta: { 'pt-PT': 'Falta dinheiro', 'pt-BR': 'Falta dinheiro' },
  sobra: { 'pt-PT': 'Sobra dinheiro', 'pt-BR': 'Sobra dinheiro' },
  quantoFalta: { 'pt-PT': 'Quanto falta?', 'pt-BR': 'Quanto falta?' },
  resto: { 'pt-PT': 'Ah, desculpa! Aqui tens o resto.', 'pt-BR': 'Ah, desculpe! Aqui está o resto.' },
  quantoTroco: { 'pt-PT': 'Quanto é o troco?', 'pt-BR': 'Quanto é o troco?' },
  darTroco: { 'pt-PT': 'Agora dá o troco ao cliente.', 'pt-BR': 'Agora dê o troco ao cliente.' },
  darTrocoA: { 'pt-PT': 'Agora dá o troco à cliente.', 'pt-BR': 'Agora dê o troco à cliente.' },
  trocoBotao: { 'pt-PT': 'Dar o troco', 'pt-BR': 'Dar o troco' },
  faltaTroco: { 'pt-PT': 'Falta troco.', 'pt-BR': 'Falta troco.' },
  trocoDemais: { 'pt-PT': 'Troco a mais. Tira uma peça.', 'pt-BR': 'Troco a mais. Tire uma peça.' },
  bandeja: { 'pt-PT': 'Bandeja', 'pt-BR': 'Bandeja' },
  cliente: { 'pt-PT': 'O cliente deu', 'pt-BR': 'O cliente deu' },
  clienteA: { 'pt-PT': 'A cliente deu', 'pt-BR': 'A cliente deu' },
  total: { 'pt-PT': 'Total', 'pt-BR': 'Total' },
} satisfies Record<string, TextoPorIdioma>;

const SAUDACOES: TextoPorIdioma[] = [
  { 'pt-PT': 'Olá! Bom dia!', 'pt-BR': 'Oi! Bom dia!' },
  { 'pt-PT': 'Boa tarde!', 'pt-BR': 'Boa tarde!' },
  { 'pt-PT': 'Olá! Tudo bem?', 'pt-BR': 'Oi, tudo bem?' },
];

const DESPEDIDAS: TextoPorIdioma[] = [
  { 'pt-PT': 'Até à próxima!', 'pt-BR': 'Até a próxima!' },
  { 'pt-PT': 'Adeus! Bom trabalho!', 'pt-BR': 'Tchau! Bom trabalho!' },
  { 'pt-PT': 'Muito bem! Até amanhã!', 'pt-BR': 'Muito bem! Até amanhã!' },
];

/** Clientes (caminho em public/imagens/, sem .png). As mãos não estão no mesmo sítio em todos os
 *  desenhos: `saco` é onde fica o saco pendurado na mão livre (a da esquerda no desenho) e
 *  `dinheiro` a mão de onde sai o dinheiro (em % da cena, com o cliente parado na caixa). */
const IMAGENS_CLIENTES: { imagem: string; feminino: boolean; saco: Pos; dinheiro: Pos }[] = [
  { imagem: 'mercado/mercado-cliente-1', feminino: true, saco: { x: 39.7, y: 53 }, dinheiro: { x: 64, y: 49 } },
  { imagem: 'mercado/mercado-cliente-2', feminino: false, saco: { x: 42, y: 57 }, dinheiro: { x: 64, y: 49 } },
  // a mão direita desta cliente está dobrada, com a mala
  { imagem: 'mercado/mercado-cliente-3', feminino: true, saco: { x: 39.7, y: 56.5 }, dinheiro: { x: 57, y: 45 } },
  { imagem: 'mercado/mercado-cliente-4', feminino: false, saco: { x: 41, y: 56.5 }, dinheiro: { x: 64, y: 49 } },
];
const IMAGEM_CARRINHO = 'mercado/carrinho-supermercado';
const IMAGEM_SACO = 'mercado/saco-compras';
const IMAGEM_REGISTADORA = 'mercado/caixa-registadora';

const CLIENTES = 5;

/** Posição (em % da cena 4:3) do grupo cliente + carrinho: parado na caixa, a entrar e depois de sair. */
const X_PARADO = 40;
const X_ENTRADA = 105;
const X_SAIDA = -62;
const TEMPO_ANDAR = 2800;
const TEMPO_POUSAR = 450;

/** Onde fica cada produto: no carrinho, na bancada (esteira) ou já passado no leitor (dentro do saco). */
type Onde = 'carrinho' | 'esteira' | 'saco';
/** Onde fica cada peça de dinheiro: na mão do cliente, na bancada ou na gaveta da caixa. */
type OndeDinheiro = 'mao' | 'balcao' | 'gaveta';

type Caso = 'exato' | 'menos' | 'mais';

type Fase =
  | 'chegando'
  | 'ola'
  | 'descarregando'
  | 'passar'
  | 'pagando'
  | 'comparar'
  | 'falta'
  | 'troco'
  | 'darTroco'
  | 'completando'
  | 'tchau'
  | 'saindo';

interface Cliente {
  imagem: string;
  maoSaco: Pos;
  maoDinheiro: Pos;
  /** Para os textos concordarem: "a cliente" ou "o cliente". */
  feminino: boolean;
  compras: { produto: Produto; preco: number }[];
  caso: Caso;
  /** As peças que o cliente dá ao pagar. */
  entregue: number[];
  /** Quando faltou dinheiro: as peças que o cliente junta depois. */
  completa: number[];
  /** Respostas para "quanto falta?" ou "quanto é o troco?". */
  opcoes: number[];
  saudacao: TextoPorIdioma;
  despedida: TextoPorIdioma;
}

function opcoesPara(certo: number): number[] {
  const perto = [-200, -150, -100, -50, 50, 100, 150, 200].map((d) => certo + d).filter((v) => v > 0);
  return embaralhar([certo, ...embaralhar(perto).slice(0, 3)]);
}

function sortear1<T>(lista: T[]): T {
  return lista[sortear(0, lista.length - 1)];
}

function sortearCliente(
  caso: Caso,
  { imagem, feminino, saco, dinheiro }: (typeof IMAGENS_CLIENTES)[number],
  produtos: Produto[],
): Cliente {
  // de 50 em 50 cêntimos, de 0,50 € a 4 €: o total fica entre 1 € e 16 €
  const compras = produtos.map((produto) => ({ produto, preco: sortear(1, 8) * 50 }));
  const total = somaDe(compras.map((c) => c.preco));
  let pago = total;
  if (caso === 'mais') {
    // paga com um valor redondo acima do total; troco até 10 €
    const redondos = [100, 500, 1000, 2000].map((m) => Math.ceil((total + 1) / m) * m);
    pago = sortear1([...new Set(redondos)].filter((v) => v - total <= 1000));
  } else if (caso === 'menos') {
    // paga com um valor redondo abaixo do total (enganou-se nas contas); falta até 10 €
    const redondos = [100, 500, 1000].map((m) => Math.floor((total - 1) / m) * m);
    const possiveis = [...new Set(redondos)].filter((v) => v > 0 && total - v <= 1000);
    pago = possiveis.length > 0 ? sortear1(possiveis) : total - sortear(1, Math.min(3, total / 50 - 1)) * 50;
  }
  return {
    imagem,
    feminino,
    maoSaco: saco,
    maoDinheiro: dinheiro,
    compras,
    caso,
    entregue: emPecas(pago),
    completa: caso === 'menos' ? emPecas(total - pago) : [],
    opcoes: opcoesPara(Math.abs(pago - total)),
    saudacao: sortear1(SAUDACOES),
    despedida: sortear1(DESPEDIDAS),
  };
}

/** Os clientes de uma partida: os três casos aparecem; cada cliente leva produtos diferentes. */
function planejar(): Cliente[] {
  const casos = embaralhar<Caso>(['exato', 'menos', 'mais', sortear1<Caso>(['menos', 'mais']), sortear1<Caso>(['exato', 'menos', 'mais'])]);
  const comida = PRODUTOS.filter((p) => p.comida);
  const imagens = embaralhar(IMAGENS_CLIENTES);
  return casos.map((caso, i) =>
    sortearCliente(caso, imagens[i % imagens.length], embaralhar(comida).slice(0, sortear(2, 4))),
  );
}

// ---------- posições na cena (em % da largura e da altura da cena) ----------

interface Pos {
  x: number;
  y: number;
}

function posProduto(i: number, onde: Onde, grupoX: number): Pos {
  if (onde === 'carrinho') return { x: grupoX + 33 + i * 4.2, y: 51 + (i % 2) * 2 };
  if (onde === 'esteira') return { x: 52 + i * 11.5, y: 57.5 };
  return { x: 27.5, y: 58 };
}

const POS_GAVETA: Pos = { x: 8, y: 62 };

/** O saco sai do balcão, passa pela mão do cliente e só então vai para o carrinho. Antes de entrar
 *  nele é erguido acima do balcão, para não aparecer cortado quando passa para trás. */
type OndeSaco = 'balcao' | 'mao' | 'erguido' | 'carrinho';
const POS_SACO_BALCAO: Pos = { x: 27, y: 55 };
/** Tempo até o saco sair da mão (o movimento de 0,7 s mais uma pausa curta). */
const TEMPO_SACO_NA_MAO = 1000;
const TEMPO_ERGUER_SACO = 350;
const ALTURA_SACO_ERGUIDO = 48;

/** Largura de uma peça na cena (% da largura). */
const larguraPeca = (valor: number) => pecaDe(valor).tamanho / 10;

/** Lugares das peças na bancada: da esquerda para a direita, em duas filas, centradas na fila
 *  (as peças são quadradas; a altura em % da cena 4:3 é 4/3 da largura). */
function lugaresNoBalcao(valores: number[]): Pos[] {
  const lugares: Pos[] = [];
  const maior = Math.max(0, ...valores.map(larguraPeca));
  let x = 50;
  let y = 60;
  for (const v of valores) {
    const largura = larguraPeca(v);
    if (x + largura > 98) {
      x = 50;
      y += 9;
    }
    lugares.push({ x, y: y + ((maior - largura) * 4) / 3 / 2 });
    x += largura + 0.8;
  }
  return lugares;
}

function posDinheiro(onde: OndeDinheiro, lugar: Pos, mao: Pos): Pos {
  if (onde === 'mao') return mao;
  if (onde === 'gaveta') return POS_GAVETA;
  return lugar;
}

const caminho = (imagem: string) => `${import.meta.env.BASE_URL}imagens/${imagem}.png`;

function bip() {
  tocarNota(1568);
  window.setTimeout(() => tocarNota(2093), 90);
}

export function Caixa({ idioma, aoMudar }: { idioma: Idioma; aoMudar: () => void }) {
  const [plano, setPlano] = useState(planejar);
  const [rodada, setRodada] = useState(1);
  const [fase, setFase] = useState<Fase>('chegando');
  const [grupoX, setGrupoX] = useState(X_ENTRADA);
  const [onde, setOnde] = useState<Onde[]>(() => plano[0].compras.map(() => 'carrinho'));
  const [ultimo, setUltimo] = useState<number | null>(null);
  const [bipes, setBipes] = useState(0);
  const [bolha, setBolha] = useState<TextoPorIdioma | null>(null);
  const [falas, setFalas] = useState(0);
  const [pergunta, setPergunta] = useState<TextoPorIdioma | null>(null);
  const [dinheiro, setDinheiro] = useState<OndeDinheiro[]>([]);
  const [troco, setTroco] = useState<OndeDinheiro[]>([]);
  const [bandeja, setBandeja] = useState<number[]>([]);
  const [ondeSaco, setOndeSaco] = useState<OndeSaco>('balcao');
  const [erradas, setErradas] = useState<string[]>([]);
  const [aviso, setAviso] = useState<string | null>(null);
  const [acertos, setAcertos] = useState(0);
  const [terminou, setTerminou] = useState(false);
  const [arrasto, setArrasto] = useState<{ i: number; dx: number; dy: number } | null>(null);

  const errou = useRef(false);
  const temporizadores = useRef<number[]>([]);
  const arrastoAtual = useRef<{ i: number; ponteiro: number; x0: number; y0: number } | null>(null);
  const leitor = useRef<HTMLDivElement>(null);

  const cliente = plano[rodada - 1];
  const total = somaDe(cliente.compras.map((c) => c.preco));
  const passado = somaDe(cliente.compras.filter((_, i) => onde[i] === 'saco').map((c) => c.preco));
  const valoresPagos = [...cliente.entregue, ...cliente.completa].slice(0, dinheiro.length);
  const pago = somaDe(cliente.entregue);
  const trocoCerto = pago - total;
  const naBandeja = somaDe(bandeja);

  function agendar(acao: () => void, espera: number) {
    temporizadores.current.push(window.setTimeout(acao, espera));
  }

  function falar(texto: TextoPorIdioma) {
    falarTexto(t(texto, idioma), idioma);
  }

  /** O cliente fala: balão por cima dele, lido pelo narrador. */
  function dizer(texto: TextoPorIdioma) {
    setBolha(texto);
    setFalas((n) => n + 1);
    falar(texto);
  }

  function perguntar(texto: TextoPorIdioma) {
    setPergunta(texto);
    falar(texto);
  }

  // chegada de cada cliente: entra a andar, cumprimenta e põe as compras na bancada
  useEffect(() => {
    const quantos = plano[rodada - 1].compras.length;
    agendar(() => setGrupoX(X_PARADO), 80);
    const cumprimento = 80 + TEMPO_ANDAR;
    agendar(() => {
      setFase('ola');
      dizer(plano[rodada - 1].saudacao);
    }, cumprimento);
    const pousar = cumprimento + 1700;
    agendar(() => {
      setBolha(null);
      setFase('descarregando');
    }, pousar);
    for (let i = 0; i < quantos; i++) {
      agendar(() => setOnde((o) => o.map((x, k) => (k === i ? 'esteira' : x))), pousar + 200 + i * TEMPO_POUSAR);
    }
    agendar(() => {
      setFase('passar');
      perguntar(TEXTOS.passar);
    }, pousar + 400 + quantos * TEMPO_POUSAR);
    const lista = temporizadores.current;
    return () => {
      lista.forEach((id) => window.clearTimeout(id));
      lista.length = 0;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rodada, plano]);

  function errar(texto: TextoPorIdioma, chave: string) {
    errou.current = true;
    setErradas((e) => [...e, chave]);
    setAviso(t(texto, idioma));
    somTentarDeNovo();
  }

  function acertar() {
    setAviso(t(TEXTOS_COMUNS.certo, idioma));
    somAcerto();
  }

  // ---------- passar os produtos no leitor ----------

  function pegar(e: EventoPonteiro<HTMLDivElement>, i: number) {
    if (fase !== 'passar' || onde[i] !== 'esteira' || arrastoAtual.current) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // sem captura, o arrasto só segue o dedo enquanto ele estiver sobre o produto
    }
    arrastoAtual.current = { i, ponteiro: e.pointerId, x0: e.clientX, y0: e.clientY };
    setArrasto({ i, dx: 0, dy: 0 });
  }

  function mover(e: EventoPonteiro<HTMLDivElement>) {
    const a = arrastoAtual.current;
    if (!a || a.ponteiro !== e.pointerId) return;
    setArrasto({ i: a.i, dx: e.clientX - a.x0, dy: e.clientY - a.y0 });
  }

  function largar(e: EventoPonteiro<HTMLDivElement>) {
    const a = arrastoAtual.current;
    if (!a || a.ponteiro !== e.pointerId) return;
    arrastoAtual.current = null;
    setArrasto(null);
    const r = leitor.current?.getBoundingClientRect();
    const folgaX = r ? r.width * 0.45 : 0;
    const folgaY = r ? r.height * 0.9 : 0;
    const noLeitor =
      r &&
      e.clientX >= r.left - folgaX &&
      e.clientX <= r.right + folgaX &&
      e.clientY >= r.top - folgaY &&
      e.clientY <= r.bottom + folgaY;
    if (noLeitor) passarProduto(a.i);
    else if (Math.hypot(e.clientX - a.x0, e.clientY - a.y0) < 12) setAviso(t(TEXTOS.passar, idioma));
  }

  function passarProduto(i: number) {
    const novo = onde.map((x, k) => (k === i ? 'saco' : x));
    setOnde(novo);
    setUltimo(i);
    setBipes((n) => n + 1);
    setAviso(null);
    bip();
    if (novo.every((x) => x === 'saco')) {
      setPergunta(null);
      agendar(pagar, 900);
    }
  }

  // ---------- pagamento ----------

  function pagar() {
    setFase('pagando');
    dizer(TEXTOS.aquiTens);
    setDinheiro(cliente.entregue.map(() => 'mao'));
    agendar(() => setDinheiro((d) => d.map(() => 'balcao')), 80);
    agendar(() => {
      setBolha(null);
      setFase('comparar');
      perguntar(TEXTOS.comparar);
    }, 2300);
  }

  function responderCaso(caso: Caso) {
    if (fase !== 'comparar' || erradas.includes(caso)) return;
    if (caso !== cliente.caso) return errar(TEXTOS_COMUNS.errado, caso);
    acertar();
    setErradas([]);
    if (caso === 'exato') return despedir();
    setFase(caso === 'menos' ? 'falta' : 'troco');
    perguntar(caso === 'menos' ? TEXTOS.quantoFalta : TEXTOS.quantoTroco);
  }

  function responderValor(valor: number) {
    if ((fase !== 'falta' && fase !== 'troco') || erradas.includes(String(valor))) return;
    if (valor !== Math.abs(trocoCerto)) return errar(TEXTOS_COMUNS.errado, String(valor));
    acertar();
    setErradas([]);
    setPergunta(null);
    if (fase === 'troco') {
      setFase('darTroco');
      perguntar(cliente.feminino ? TEXTOS.darTrocoA : TEXTOS.darTroco);
      return;
    }
    // o cliente junta o que falta
    setFase('completando');
    dizer(TEXTOS.resto);
    setDinheiro((d) => [...d, ...cliente.completa.map((): OndeDinheiro => 'mao')]);
    agendar(() => setDinheiro((d) => d.map(() => 'balcao')), 80);
    agendar(despedir, 2600);
  }

  function conferirTroco() {
    if (fase !== 'darTroco') return;
    if (naBandeja < trocoCerto) return errar(TEXTOS.faltaTroco, 'troco');
    if (naBandeja > trocoCerto) return errar(TEXTOS.trocoDemais, 'troco');
    acertar();
    setPergunta(null);
    setFase('tchau');
    // o dinheiro do cliente vai para a gaveta e o troco sai dela para a mão do cliente
    setDinheiro((d) => d.map(() => 'gaveta'));
    setTroco(bandeja.map(() => 'gaveta'));
    agendar(() => setTroco((tr) => tr.map(() => 'balcao')), 80);
    agendar(() => setTroco((tr) => tr.map(() => 'mao')), 1300);
    agendar(despedir, 1700);
  }

  function despedir() {
    setFase('tchau');
    setPergunta(null);
    setDinheiro((d) => d.map(() => 'gaveta'));
    setOndeSaco('mao');
    agendar(() => setOndeSaco('erguido'), TEMPO_SACO_NA_MAO);
    agendar(() => setOndeSaco('carrinho'), TEMPO_SACO_NA_MAO + TEMPO_ERGUER_SACO);
    dizer(cliente.despedida);
    if (!errou.current) setAcertos((n) => n + 1);
    agendar(() => {
      setBolha(null);
      setUltimo(null); // o visor limpa quando o cliente vai embora
      setFase('saindo');
      setGrupoX(X_SAIDA);
    }, 2200);
    agendar(proximo, 2200 + TEMPO_ANDAR + 200);
  }

  function proximo() {
    if (rodada >= CLIENTES) {
      setTerminou(true);
      return;
    }
    comecar(plano, rodada + 1);
  }

  function comecar(novoPlano: Cliente[], n: number) {
    errou.current = false;
    setPlano(novoPlano);
    setRodada(n);
    setFase('chegando');
    setGrupoX(X_ENTRADA);
    setOnde(novoPlano[n - 1].compras.map(() => 'carrinho'));
    setUltimo(null);
    setBolha(null);
    setPergunta(null);
    setDinheiro([]);
    setTroco([]);
    setBandeja([]);
    setOndeSaco('balcao');
    setErradas([]);
    setAviso(null);
  }

  function jogarDeNovo() {
    setAcertos(0);
    setTerminou(false);
    comecar(planejar(), 1);
  }

  // ---------- desenho ----------

  const andando = fase === 'chegando' || fase === 'saindo';
  const transicaoAndar = `left ${TEMPO_ANDAR}ms ease-in-out, top ${TEMPO_ANDAR}ms ease-in-out`;
  const transicaoProduto = andando
    ? transicaoAndar
    : 'left 0.55s ease-in-out, top 0.55s ease-in-out, transform 0.3s ease, opacity 0.5s ease';
  const saco: Pos = {
    balcao: POS_SACO_BALCAO,
    mao: cliente.maoSaco,
    erguido: { x: cliente.maoSaco.x, y: ALTURA_SACO_ERGUIDO },
    carrinho: { x: grupoX + 38, y: 49 },
  }[ondeSaco];
  const lugaresPagos = lugaresNoBalcao(valoresPagos);
  const lugaresTroco = lugaresNoBalcao(bandeja);

  // someNaMao: o troco desaparece ao chegar à mão do cliente (não fica parado quando ele sai);
  // o dinheiro do cliente parte visível da mão para o balcão
  const pecaNaCena = (valor: number, lugar: OndeDinheiro, pos: Pos, chave: string, someNaMao = false) => {
    const p = pecaDe(valor);
    const visivel = lugar === 'balcao' || (lugar === 'mao' && !someNaMao);
    const estilo: CSSProperties = {
      left: `${pos.x}%`,
      top: `${pos.y}%`,
      width: `${larguraPeca(valor)}%`,
      opacity: lugar === 'balcao' ? 1 : visivel ? 0.9 : 0,
      transform: lugar === 'balcao' ? 'none' : lugar === 'mao' && someNaMao ? 'scale(0.3)' : 'scale(0.5)',
    };
    return (
      <div key={chave} className="peca-cena" style={estilo}>
        <img src={imagemPeca(p)} alt="" draggable={false} />
        <span>{rotuloPeca(p)}</span>
      </div>
    );
  };

  return (
    <TelaPartida
      idioma={idioma}
      aoMudar={aoMudar}
      rodada={rodada}
      total={CLIENTES}
      aviso={aviso}
      podeAvancar={false}
      aoAvancar={proximo}
      terminou={terminou}
      acertos={acertos}
      aoJogarDeNovo={jogarDeNovo}
    >
      <div className="caixa-jogo">
        <div className="cena-caixa">
          <img
            className="mercado-fundo"
            src={`${import.meta.env.BASE_URL}imagens/mercado/mercado-fundo.jpg`}
            alt=""
            draggable={false}
          />

          <div
            key={`grupo-${rodada}`}
            className={`cliente-caixa${andando ? ' andando' : ''}`}
            style={{ left: `${grupoX}%`, transition: transicaoAndar }}
          >
            <img className="cliente-pessoa" src={caminho(cliente.imagem)} alt="" draggable={false} />
            <img className="cliente-carrinho" src={caminho(IMAGEM_CARRINHO)} alt="" draggable={false} />
          </div>

          {bolha && (
            <p key={falas} className="bolha-cliente">
              {t(bolha, idioma)}
            </p>
          )}

          <div className="balcao-caixa">
            <div className={`esteira-caixa${fase === 'descarregando' ? ' esteira-andando' : ''}`} />
          </div>

          <div className="registadora">
            <img src={caminho(IMAGEM_REGISTADORA)} alt="" draggable={false} />
            {/* SVG nas medidas do desenho (512×512): o texto escala com a caixa e nunca muda de linha */}
            <svg className="visor-caixa" viewBox="0 0 512 512">
              <g transform="matrix(0.995 -0.1425 0.197 0.987 125 116)">
                <rect className="visor-fundo" width="200" height="76" rx="7" />
                {ultimo !== null && (
                  <>
                    <text x="9" y="28" fontSize="20">
                      {t(cliente.compras[ultimo].produto.nome, idioma)}
                    </text>
                    <text x="191" y="28" fontSize="20" textAnchor="end">
                      {formatarDinheiro(cliente.compras[ultimo].preco)}
                    </text>
                  </>
                )}
                <text x="9" y="63" fontSize="18">
                  {t(TEXTOS.total, idioma)}
                </text>
                <text className="visor-total" x="191" y="64" fontSize="31" textAnchor="end">
                  {formatarDinheiro(fase === 'saindo' ? 0 : passado)}
                </text>
              </g>
            </svg>
          </div>

          <div
            ref={leitor}
            key={`leitor-${bipes}`}
            className={`leitor-caixa${fase === 'passar' ? ' leitor-ativo' : ''}${bipes > 0 ? ' leitor-bip' : ''}`}
          />

          <img
            key={`saco-${rodada}`}
            className={`saco-caixa${ondeSaco === 'carrinho' ? ' no-carrinho' : ''}`}
            src={caminho(IMAGEM_SACO)}
            alt=""
            draggable={false}
            style={{
              left: `${saco.x}%`,
              top: `${saco.y}%`,
              transition:
                fase === 'saindo'
                  ? transicaoAndar
                  : ondeSaco === 'erguido'
                    ? `top ${TEMPO_ERGUER_SACO}ms ease-out`
                    : 'left 0.7s ease-in-out, top 0.7s ease-in-out',
            }}
          />

          {cliente.compras.map((c, i) => {
            const pos = posProduto(i, onde[i], grupoX);
            const preso = arrasto?.i === i;
            const estilo: CSSProperties = {
              left: `${pos.x}%`,
              top: `${pos.y}%`,
              transition: preso ? 'none' : transicaoProduto,
              transform: preso
                ? `translate(${arrasto.dx}px, ${arrasto.dy}px) scale(1.15)`
                : onde[i] === 'saco'
                  ? 'scale(0.4)'
                  : onde[i] === 'carrinho'
                    ? 'scale(0.75)'
                    : 'none',
              opacity: onde[i] === 'saco' ? 0 : 1,
            };
            return (
              <div
                key={`${rodada}-${c.produto.arquivo}`}
                className={`produto-caixa${preso ? ' produto-preso' : ''}${
                  fase === 'passar' && onde[i] === 'esteira' ? ' produto-arrastavel' : ''
                }${onde[i] === 'carrinho' ? ' no-carrinho' : ''}`}
                style={estilo}
                onPointerDown={(e) => pegar(e, i)}
                onPointerMove={mover}
                onPointerUp={largar}
                onPointerCancel={() => {
                  arrastoAtual.current = null;
                  setArrasto(null);
                }}
              >
                <img src={caminho(`itens/${c.produto.arquivo}`)} alt="" draggable={false} />
                {onde[i] !== 'carrinho' && <span className="etiqueta-caixa">{formatarDinheiro(c.preco)}</span>}
              </div>
            );
          })}

          {dinheiro.map((lugar, i) =>
            pecaNaCena(
              valoresPagos[i] ?? cliente.entregue[0],
              lugar,
              posDinheiro(lugar, lugaresPagos[i] ?? cliente.maoDinheiro, cliente.maoDinheiro),
              `${rodada}-d${i}`,
            ),
          )}
          {troco.map((lugar, i) =>
            pecaNaCena(
              bandeja[i],
              lugar,
              posDinheiro(lugar, lugaresTroco[i] ?? cliente.maoDinheiro, cliente.maoDinheiro),
              `${rodada}-t${i}`,
              true,
            ),
          )}
        </div>

        <div className="painel-caixa">
          {pergunta && <p className="pergunta-dados">{t(pergunta, idioma)}</p>}

          {(fase === 'comparar' || fase === 'falta' || fase === 'troco' || fase === 'darTroco') && (
            <p className="entregue-loja">
              {t(cliente.feminino ? TEXTOS.clienteA : TEXTOS.cliente, idioma)}: <strong>{formatarDinheiro(pago)}</strong>
            </p>
          )}

          {fase === 'comparar' && (
            <div className="opcoes-caixa">
              {(['exato', 'menos', 'mais'] as Caso[]).map((caso) => (
                <button
                  key={caso}
                  className={`botao${erradas.includes(caso) ? ' opcao-errada' : ''}`}
                  disabled={erradas.includes(caso)}
                  onClick={() => responderCaso(caso)}
                >
                  {t(caso === 'exato' ? TEXTOS.certo : caso === 'menos' ? TEXTOS.falta : TEXTOS.sobra, idioma)}
                </button>
              ))}
            </div>
          )}

          {(fase === 'falta' || fase === 'troco') && (
            <div className="opcoes-dados">
              {cliente.opcoes.map((v) => (
                <button
                  key={v}
                  className={`botao opcao-numero opcao-dinheiro${erradas.includes(String(v)) ? ' opcao-errada' : ''}`}
                  disabled={erradas.includes(String(v))}
                  onClick={() => responderValor(v)}
                >
                  {formatarDinheiro(v)}
                </button>
              ))}
            </div>
          )}

          {fase === 'darTroco' && (
            <>
              <div className="bandeja-dinheiro" aria-label={t(TEXTOS.bandeja, idioma)}>
                {bandeja.map((v, i) => (
                  <PecaBotao
                    key={`${v}-${i}`}
                    peca={pecaDe(v)}
                    aoTocar={() => setBandeja((b) => b.filter((_, k) => k !== i))}
                  />
                ))}
                <span className="total-bandeja">{formatarDinheiro(naBandeja)}</span>
              </div>
              <div className="estoque-dinheiro">
                {PECAS.map((p) => (
                  <PecaBotao
                    key={p.valor}
                    peca={p}
                    desativado={bandeja.length >= 12}
                    aoTocar={() => {
                      setAviso(null);
                      setBandeja((b) => [...b, p.valor]);
                    }}
                  />
                ))}
              </div>
              <button className="botao" disabled={bandeja.length === 0} onClick={conferirTroco}>
                {t(TEXTOS.trocoBotao, idioma)}
              </button>
            </>
          )}
        </div>
      </div>
    </TelaPartida>
  );
}
