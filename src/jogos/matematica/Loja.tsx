import { useState } from 'react';
import type { PropsJogo } from '../tipos';
import { type Idioma, type TextoPorIdioma, preencher, t } from '../../compartilhado/idioma';
import { somAcerto, somTentarDeNovo } from '../../compartilhado/som';
import { MenuNiveis, TEXTOS_COMUNS, TelaPartida, embaralhar, sortear } from './comum';

const TEXTOS = {
  titulo: { 'pt-PT': 'Mercado', 'pt-BR': 'Mercado' },
  instrucao: {
    'pt-PT': 'Faz compras no mercado com moedas e notas. Escolhe como queres jogar!',
    'pt-BR': 'Faça compras no mercado com moedas e notas. Escolha como você quer jogar!',
  },
  compras: {
    'pt-PT': 'Compra tudo o que está na banca. Soma os preços e paga o total.',
    'pt-BR': 'Compre tudo o que está na banca. Some os preços e pague o total.',
  },
  contar: { 'pt-PT': 'Quanto dinheiro há aqui?', 'pt-BR': 'Quanto dinheiro tem aqui?' },
  escolher: {
    'pt-PT': 'Tens {valor}. Toca na única coisa que consegues comprar.',
    'pt-BR': 'Você tem {valor}. Toque na única coisa que dá para comprar.',
  },
  caro: {
    'pt-PT': 'Esse preço é maior do que o teu dinheiro.',
    'pt-BR': 'Esse preço é maior do que o seu dinheiro.',
  },
  pagarMenos: {
    'pt-PT': 'Paga {valor} com o menor número de moedas e notas.',
    'pt-BR': 'Pague {valor} com o menor número de moedas e notas.',
  },
  muitasPecas: {
    'pt-PT': 'O valor está certo, mas dá para usar menos peças!',
    'pt-BR': 'O valor está certo, mas dá para usar menos peças!',
  },
  pagarExato: {
    'pt-PT': 'Paga {valor} com as moedas e notas.',
    'pt-BR': 'Pague {valor} com as moedas e notas.',
  },
  pagarOutro: {
    'pt-PT': 'Agora paga {valor} de outro jeito, com moedas e notas diferentes.',
    'pt-BR': 'Agora pague {valor} de outro jeito, com moedas e notas diferentes.',
  },
  daTroco: {
    'pt-PT': 'Custa {valor}. Dá o troco ao cliente com as moedas e notas.',
    'pt-BR': 'Custa {valor}. Dê o troco ao cliente com as moedas e notas.',
  },
  pagar: { 'pt-PT': 'Pagar', 'pt-BR': 'Pagar' },
  trocoBotao: { 'pt-PT': 'Dar o troco', 'pt-BR': 'Dar o troco' },
  falta: { 'pt-PT': 'Ainda falta dinheiro.', 'pt-BR': 'Ainda falta dinheiro.' },
  passou: { 'pt-PT': 'Passou do valor. Tira uma peça.', 'pt-BR': 'Passou do valor. Tire uma peça.' },
  mesmoJeito: {
    'pt-PT': 'Esse é o mesmo jeito. Tenta com outras peças!',
    'pt-BR': 'Esse é o mesmo jeito. Tente com outras peças!',
  },
  outroJeito: { 'pt-PT': 'Muito bem! Agora, outro jeito.', 'pt-BR': 'Muito bem! Agora, outro jeito.' },
  faltaTroco: { 'pt-PT': 'Falta troco.', 'pt-BR': 'Falta troco.' },
  trocoDemais: { 'pt-PT': 'Troco a mais. Tira uma peça.', 'pt-BR': 'Troco a mais. Tire uma peça.' },
  bandeja: { 'pt-PT': 'Bandeja', 'pt-BR': 'Bandeja' },
  cliente: { 'pt-PT': 'O cliente deu', 'pt-BR': 'O cliente deu' },
} satisfies Record<string, TextoPorIdioma>;

type Tipo = 'exato' | 'jeitos' | 'troco' | 'compras' | 'contar' | 'escolher' | 'menos';
type Nivel = Tipo | 'surpresa';

const TIPOS: Tipo[] = ['exato', 'jeitos', 'troco', 'compras', 'contar', 'escolher', 'menos'];

const NIVEIS: { id: Nivel; emoji: string; nome: TextoPorIdioma; resumo: TextoPorIdioma }[] = [
  {
    id: 'surpresa',
    emoji: '🎉',
    nome: { 'pt-PT': 'Dia de mercado', 'pt-BR': 'Dia de mercado' },
    resumo: { 'pt-PT': 'Os desafios vão mudando!', 'pt-BR': 'Os desafios vão mudando!' },
  },
  {
    id: 'contar',
    emoji: '🪙',
    nome: { 'pt-PT': 'Contar o dinheiro', 'pt-BR': 'Contar o dinheiro' },
    resumo: { 'pt-PT': 'Descobre quanto há na bandeja.', 'pt-BR': 'Descubra quanto tem na bandeja.' },
  },
  {
    id: 'escolher',
    emoji: '🏷',
    nome: { 'pt-PT': 'O que dá para comprar?', 'pt-BR': 'O que dá para comprar?' },
    resumo: { 'pt-PT': 'Compara os preços com o teu dinheiro.', 'pt-BR': 'Compare os preços com o seu dinheiro.' },
  },
  {
    id: 'exato',
    emoji: '🛒',
    nome: { 'pt-PT': 'Pagar certo', 'pt-BR': 'Pagar certo' },
    resumo: { 'pt-PT': 'Paga o valor exato.', 'pt-BR': 'Pague o valor exato.' },
  },
  {
    id: 'compras',
    emoji: '📦',
    nome: { 'pt-PT': 'Lista de compras', 'pt-BR': 'Lista de compras' },
    resumo: { 'pt-PT': 'Soma os preços e paga o total.', 'pt-BR': 'Some os preços e pague o total.' },
  },
  {
    id: 'jeitos',
    emoji: '💰',
    nome: { 'pt-PT': 'Dois jeitos de pagar', 'pt-BR': 'Dois jeitos de pagar' },
    resumo: {
      'pt-PT': 'Paga o mesmo valor com moedas diferentes.',
      'pt-BR': 'Pague o mesmo valor com moedas diferentes.',
    },
  },
  {
    id: 'menos',
    emoji: '🎯',
    nome: { 'pt-PT': 'Poucas moedas', 'pt-BR': 'Poucas moedas' },
    resumo: { 'pt-PT': 'Paga com o menor número de peças.', 'pt-BR': 'Pague com o menor número de peças.' },
  },
  {
    id: 'troco',
    emoji: '💳',
    nome: { 'pt-PT': 'Dar o troco', 'pt-BR': 'Dar o troco' },
    resumo: { 'pt-PT': 'Tu és o vendedor!', 'pt-BR': 'Você é o vendedor!' },
  },
];

/** Peça de dinheiro: valor em cêntimos, se é moeda ou nota, a imagem e o tamanho do desenho (px). */
interface Peca {
  valor: number;
  nota: boolean;
  imagem: string;
  tamanho: number;
}

/** Dinheiro sempre em euros, nas duas variantes (moedas de 5 cêntimos a 2 euros e notas de 5 e 10 euros). */
const PECAS: Peca[] = [
  { valor: 5, nota: false, imagem: 'dinheiro-5c', tamanho: 54 },
  { valor: 10, nota: false, imagem: 'dinheiro-10c', tamanho: 60 },
  { valor: 20, nota: false, imagem: 'dinheiro-20c', tamanho: 68 },
  { valor: 50, nota: false, imagem: 'dinheiro-50c', tamanho: 76 },
  { valor: 100, nota: false, imagem: 'dinheiro-1e', tamanho: 82 },
  { valor: 200, nota: false, imagem: 'dinheiro-2e', tamanho: 90 },
  { valor: 500, nota: true, imagem: 'dinheiro-nota-5e', tamanho: 120 },
  { valor: 1000, nota: true, imagem: 'dinheiro-nota-10e', tamanho: 132 },
];

export function formatarDinheiro(centavos: number): string {
  const inteiro = Math.floor(centavos / 100);
  const resto = centavos % 100;
  const numero = resto === 0 ? String(inteiro) : `${inteiro},${String(resto).padStart(2, '0')}`;
  return `${numero} €`;
}

function rotuloPeca(p: Peca): string {
  return p.valor < 100 ? `${p.valor}c` : formatarDinheiro(p.valor);
}

function PecaBotao({ peca, desativado, aoTocar }: { peca: Peca; desativado?: boolean; aoTocar?: () => void }) {
  return (
    <button
      className={`peca-dinheiro ${peca.nota ? 'peca-nota' : 'peca-moeda'}${aoTocar ? '' : ' peca-parada'}`}
      disabled={desativado || !aoTocar}
      onClick={aoTocar}
    >
      <img
        src={`${import.meta.env.BASE_URL}imagens/icones/dinheiro/${peca.imagem}.png`}
        style={{ width: peca.tamanho, height: peca.tamanho }}
        alt=""
        draggable={false}
      />
      <span className="valor-peca">{rotuloPeca(peca)}</span>
    </button>
  );
}

interface Produto {
  /** Nome do arquivo em public/imagens/itens/ (sem .png). */
  arquivo: string;
  nome: TextoPorIdioma;
}

const PRODUTOS: Produto[] = [
  { arquivo: 'bola', nome: { 'pt-PT': 'bola', 'pt-BR': 'bola' } },
  { arquivo: 'boneca', nome: { 'pt-PT': 'boneca', 'pt-BR': 'boneca' } },
  { arquivo: 'ursinho', nome: { 'pt-PT': 'ursinho', 'pt-BR': 'ursinho' } },
  { arquivo: 'piao', nome: { 'pt-PT': 'pião', 'pt-BR': 'pião' } },
  { arquivo: 'pipa', nome: { 'pt-PT': 'papagaio', 'pt-BR': 'pipa' } },
  { arquivo: 'carro', nome: { 'pt-PT': 'carro', 'pt-BR': 'carro' } },
  { arquivo: 'barco', nome: { 'pt-PT': 'barco', 'pt-BR': 'barco' } },
  { arquivo: 'aviao', nome: { 'pt-PT': 'avião', 'pt-BR': 'avião' } },
  { arquivo: 'tambor-vermelho', nome: { 'pt-PT': 'tambor', 'pt-BR': 'tambor' } },
  { arquivo: 'violino', nome: { 'pt-PT': 'violino', 'pt-BR': 'violino' } },
  { arquivo: 'bicicleta', nome: { 'pt-PT': 'bicicleta', 'pt-BR': 'bicicleta' } },
  { arquivo: 'livro', nome: { 'pt-PT': 'livro', 'pt-BR': 'livro' } },
  { arquivo: 'lapis', nome: { 'pt-PT': 'lápis', 'pt-BR': 'lápis' } },
  { arquivo: 'mochila', nome: { 'pt-PT': 'mochila', 'pt-BR': 'mochila' } },
  { arquivo: 'chapeu', nome: { 'pt-PT': 'chapéu', 'pt-BR': 'chapéu' } },
  { arquivo: 'sapato', nome: { 'pt-PT': 'sapato', 'pt-BR': 'sapato' } },
  { arquivo: 'oculos', nome: { 'pt-PT': 'óculos', 'pt-BR': 'óculos' } },
  { arquivo: 'guarda-chuva', nome: { 'pt-PT': 'guarda-chuva', 'pt-BR': 'guarda-chuva' } },
  { arquivo: 'relogio-parede', nome: { 'pt-PT': 'relógio', 'pt-BR': 'relógio' } },
  { arquivo: 'maca', nome: { 'pt-PT': 'maçã', 'pt-BR': 'maçã' } },
  { arquivo: 'banana', nome: { 'pt-PT': 'banana', 'pt-BR': 'banana' } },
  { arquivo: 'laranja', nome: { 'pt-PT': 'laranja', 'pt-BR': 'laranja' } },
  { arquivo: 'pera', nome: { 'pt-PT': 'pera', 'pt-BR': 'pera' } },
  { arquivo: 'morango', nome: { 'pt-PT': 'morango', 'pt-BR': 'morango' } },
  { arquivo: 'uva', nome: { 'pt-PT': 'uvas', 'pt-BR': 'uvas' } },
  { arquivo: 'tomate', nome: { 'pt-PT': 'tomate', 'pt-BR': 'tomate' } },
  { arquivo: 'cenoura', nome: { 'pt-PT': 'cenoura', 'pt-BR': 'cenoura' } },
  { arquivo: 'pao', nome: { 'pt-PT': 'pão', 'pt-BR': 'pão' } },
  { arquivo: 'queijo', nome: { 'pt-PT': 'queijo', 'pt-BR': 'queijo' } },
  { arquivo: 'leite', nome: { 'pt-PT': 'leite', 'pt-BR': 'leite' } },
  { arquivo: 'ovo', nome: { 'pt-PT': 'ovo', 'pt-BR': 'ovo' } },
  { arquivo: 'bolo', nome: { 'pt-PT': 'bolo', 'pt-BR': 'bolo' } },
  { arquivo: 'chocolate', nome: { 'pt-PT': 'chocolate', 'pt-BR': 'chocolate' } },
  { arquivo: 'sorvete', nome: { 'pt-PT': 'gelado', 'pt-BR': 'sorvete' } },
  { arquivo: 'suco', nome: { 'pt-PT': 'sumo', 'pt-BR': 'suco' } },
  { arquivo: 'sanduiche', nome: { 'pt-PT': 'sandes', 'pt-BR': 'sanduíche' } },
];

const RODADAS = 8;
/** Produtos reservados para cada rodada: nenhum se repete numa partida. */
const PRODUTOS_POR_RODADA = 3;
const OPCOES = 4;

interface Rodada {
  tipo: Tipo;
  /** O que está à venda, com o preço de cada coisa (vazio em "contar"). */
  ofertas: { produto: Produto; preco: number }[];
  /** No troco, a peça que o cliente entrega; em "escolher", o dinheiro que se tem. */
  entregue: number;
  /** Em "contar": as peças na bandeja e os valores para escolher. */
  moedas: number[];
  opcoes: number[];
}

const somaDe = (valores: number[]) => valores.reduce((s, v) => s + v, 0);

/** Menor número de peças que paga `valor` (com as peças do euro, basta usar sempre a maior que couber). */
function minimoDePecas(valor: number): number {
  let resto = valor;
  let quantas = 0;
  for (const p of [...PECAS].reverse()) {
    quantas += Math.floor(resto / p.valor);
    resto %= p.valor;
  }
  return quantas;
}

/** A ordem dos desafios de uma partida. No "dia de mercado" aparecem todos, sem dois iguais seguidos. */
function sortearTipos(nivel: Nivel): Tipo[] {
  if (nivel !== 'surpresa') return Array.from({ length: RODADAS }, () => nivel);
  const tipos = embaralhar(TIPOS);
  while (tipos.length < RODADAS) tipos.push(embaralhar(TIPOS.filter((x) => x !== tipos[tipos.length - 1]))[0]);
  return tipos;
}

function sortearRodada(tipo: Tipo, produtos: Produto[]): Rodada {
  const base: Rodada = { tipo, ofertas: [], entregue: 0, moedas: [], opcoes: [] };
  const ofertar = (precos: number[]) => precos.map((preco, i) => ({ produto: produtos[i], preco }));
  // preços falados: de 1 € a 9,90 €, de 10 em 10 cêntimos
  const preco = () => sortear(10, 99) * 10;

  if (tipo === 'contar') {
    // de 3 a 6 moedas, às vezes com uma nota de 5 €
    const moedas = Array.from({ length: sortear(3, 6) }, () => PECAS[sortear(0, 5)].valor);
    if (sortear(0, 1) === 1) moedas[0] = 500;
    moedas.sort((a, b) => b - a);
    const certa = somaDe(moedas);
    const perto = [-100, -50, -20, -10, 10, 20, 50, 100].map((d) => certa + d).filter((v) => v > 0);
    return { ...base, moedas, opcoes: embaralhar([certa, ...embaralhar(perto).slice(0, OPCOES - 1)]) };
  }
  if (tipo === 'compras') {
    // de 50 em 50 cêntimos para a soma ser fácil; o total não passa de 15 €
    const quantas = sortear(2, 3);
    return { ...base, ofertas: ofertar(Array.from({ length: quantas }, () => sortear(1, 10) * 50)) };
  }
  if (tipo === 'escolher') {
    // só uma das três coisas cabe no dinheiro
    const dinheiro = sortear(4, 14) * 50;
    const barato = dinheiro - sortear(0, 3) * 50;
    const caros = embaralhar([1, 2, 3, 4, 5, 6]).slice(0, 2).map((d) => dinheiro + d * 50);
    return { ...base, entregue: dinheiro, ofertas: embaralhar(ofertar([barato, ...caros])) };
  }
  if (tipo === 'troco') {
    const valor = Math.min(preco(), 980);
    const notas = [200, 500, 1000].filter((n) => n > valor);
    return { ...base, entregue: notas[sortear(0, Math.min(1, notas.length - 1))], ofertas: ofertar([valor]) };
  }
  return { ...base, ofertas: ofertar([preco()]) };
}

/** Jeito de pagar como texto, para comparar dois pagamentos. */
const chaveDe = (pecas: number[]) => [...pecas].sort((a, b) => a - b).join(',');

const pecaDe = (valor: number) => PECAS.find((p) => p.valor === valor)!;

/** As rodadas de uma partida inteira, cada uma com produtos diferentes. */
function planejar(nivel: Nivel): Rodada[] {
  const fila = embaralhar(PRODUTOS);
  return sortearTipos(nivel).map((tipo, i) =>
    sortearRodada(tipo, fila.slice(i * PRODUTOS_POR_RODADA, (i + 1) * PRODUTOS_POR_RODADA)),
  );
}

export function Loja({ idioma, aoVoltar }: PropsJogo) {
  const [nivel, setNivel] = useState<Nivel | null>(null);
  if (!nivel) {
    return (
      <MenuNiveis
        idioma={idioma}
        aoVoltar={aoVoltar}
        titulo={`🛒 ${t(TEXTOS.titulo, idioma)}`}
        instrucao={TEXTOS.instrucao}
        niveis={NIVEIS}
        aoEscolher={setNivel}
      />
    );
  }
  return <Partida nivel={nivel} idioma={idioma} aoMudar={() => setNivel(null)} />;
}

function Partida({ nivel, idioma, aoMudar }: { nivel: Nivel; idioma: Idioma; aoMudar: () => void }) {
  const [plano, setPlano] = useState(() => planejar(nivel));
  const [rodada, setRodada] = useState(1);
  const [bandeja, setBandeja] = useState<number[]>([]);
  const [primeiroJeito, setPrimeiroJeito] = useState<string | null>(null);
  /** Respostas erradas já tocadas (posição do produto em "escolher", valor em "contar"). */
  const [erradas, setErradas] = useState<number[]>([]);
  const [errou, setErrou] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [feito, setFeito] = useState(false);
  const [acertos, setAcertos] = useState(0);
  const [terminou, setTerminou] = useState(false);

  const dados = plano[rodada - 1];
  const { tipo, ofertas } = dados;
  const total = somaDe(ofertas.map((o) => o.preco));
  const meta = tipo === 'troco' ? dados.entregue - total : total;
  const soma = somaDe(bandeja);
  const naBandeja = somaDe(dados.moedas);
  const dinheiro = formatarDinheiro;

  function errar(texto: TextoPorIdioma) {
    setErrou(true);
    setAviso(t(texto, idioma));
    somTentarDeNovo();
  }

  function conferir() {
    if (soma < meta) return errar(tipo === 'troco' ? TEXTOS.faltaTroco : TEXTOS.falta);
    if (soma > meta) return errar(tipo === 'troco' ? TEXTOS.trocoDemais : TEXTOS.passou);
    if (tipo === 'menos' && bandeja.length > minimoDePecas(meta)) return errar(TEXTOS.muitasPecas);
    if (tipo === 'jeitos') {
      const chave = chaveDe(bandeja);
      if (primeiroJeito === null) {
        setPrimeiroJeito(chave);
        setBandeja([]);
        setAviso(t(TEXTOS.outroJeito, idioma));
        somAcerto();
        return;
      }
      if (chave === primeiroJeito) return errar(TEXTOS.mesmoJeito);
    }
    acertar();
  }

  function acertar() {
    if (!errou) setAcertos((n) => n + 1);
    setAviso(t(TEXTOS_COMUNS.certo, idioma));
    setFeito(true);
    somAcerto();
  }

  /** Toque numa resposta de "escolher" ou "contar". */
  function responder(chave: number, certa: boolean, textoErro: TextoPorIdioma) {
    if (feito || erradas.includes(chave)) return;
    if (certa) return acertar();
    setErradas((e) => [...e, chave]);
    errar(textoErro);
  }

  function avancar() {
    if (rodada >= RODADAS) {
      setTerminou(true);
      return;
    }
    setRodada((r) => r + 1);
    limpar();
  }

  function limpar() {
    setBandeja([]);
    setPrimeiroJeito(null);
    setErradas([]);
    setErrou(false);
    setAviso(null);
    setFeito(false);
  }

  function jogarDeNovo() {
    setPlano(planejar(nivel));
    setRodada(1);
    setAcertos(0);
    setTerminou(false);
    limpar();
  }

  const enunciados: Record<Tipo, TextoPorIdioma> = {
    exato: TEXTOS.pagarExato,
    jeitos: primeiroJeito !== null ? TEXTOS.pagarOutro : TEXTOS.pagarExato,
    troco: TEXTOS.daTroco,
    compras: TEXTOS.compras,
    contar: TEXTOS.contar,
    escolher: TEXTOS.escolher,
    menos: TEXTOS.pagarMenos,
  };
  const enunciado = preencher(t(enunciados[tipo], idioma), {
    valor: dinheiro(tipo === 'escolher' ? dados.entregue : total),
  });

  return (
    <TelaPartida
      idioma={idioma}
      aoMudar={aoMudar}
      rodada={rodada}
      total={RODADAS}
      aviso={aviso}
      podeAvancar={feito}
      aoAvancar={avancar}
      terminou={terminou}
      acertos={acertos}
      aoJogarDeNovo={jogarDeNovo}
    >
      {tipo !== 'contar' && (
        <div className="vitrine-loja">
          {ofertas.map((o, i) => {
            const conteudo = (
              <>
                <img src={`${import.meta.env.BASE_URL}imagens/itens/${o.produto.arquivo}.png`} alt="" draggable={false} />
                <span className="nome-produto">{t(o.produto.nome, idioma)}</span>
                <span className="preco-loja">{dinheiro(o.preco)}</span>
              </>
            );
            if (tipo !== 'escolher') {
              return (
                <div key={o.produto.arquivo} className="produto-loja">
                  {conteudo}
                </div>
              );
            }
            const cabe = o.preco <= dados.entregue;
            return (
              <button
                key={o.produto.arquivo}
                className={`produto-loja produto-tocavel${erradas.includes(i) ? ' produto-errado' : ''}${
                  feito && cabe ? ' produto-certo' : ''
                }`}
                onClick={() => responder(i, cabe, TEXTOS.caro)}
              >
                {conteudo}
              </button>
            );
          })}
          {tipo === 'troco' && (
            <span className="entregue-loja">
              {t(TEXTOS.cliente, idioma)}: <strong>{dinheiro(dados.entregue)}</strong>
            </span>
          )}
        </div>
      )}

      <p className="pergunta-dados">{enunciado}</p>

      {tipo === 'contar' && (
        <>
          <div className="bandeja-dinheiro" aria-label={t(TEXTOS.bandeja, idioma)}>
            {dados.moedas.map((v, i) => (
              <PecaBotao key={`${rodada}-${i}`} peca={pecaDe(v)} />
            ))}
          </div>
          <div className="opcoes-dados">
            {dados.opcoes.map((v) => (
              <button
                key={v}
                className={`botao opcao-numero${erradas.includes(v) ? ' opcao-errada' : ''}${
                  feito && v === naBandeja ? ' opcao-certa' : ''
                }`}
                onClick={() => responder(v, v === naBandeja, TEXTOS_COMUNS.errado)}
              >
                {dinheiro(v)}
              </button>
            ))}
          </div>
        </>
      )}

      {tipo !== 'contar' && tipo !== 'escolher' && (
        <>
          <div className="bandeja-dinheiro" aria-label={t(TEXTOS.bandeja, idioma)}>
            {bandeja.map((v, i) => (
              <PecaBotao
                key={`${v}-${i}`}
                peca={pecaDe(v)}
                desativado={feito}
                aoTocar={() => setBandeja((b) => b.filter((_, k) => k !== i))}
              />
            ))}
            <span className="total-bandeja">{dinheiro(soma)}</span>
          </div>

          <div className="estoque-dinheiro">
            {PECAS.map((p) => (
              <PecaBotao
                key={p.valor}
                peca={p}
                desativado={feito || bandeja.length >= 14}
                aoTocar={() => {
                  setAviso(null);
                  setBandeja((b) => [...b, p.valor]);
                }}
              />
            ))}
          </div>

          <button className="botao" disabled={feito || bandeja.length === 0} onClick={conferir}>
            {t(tipo === 'troco' ? TEXTOS.trocoBotao : TEXTOS.pagar, idioma)}
          </button>
        </>
      )}
    </TelaPartida>
  );
}
