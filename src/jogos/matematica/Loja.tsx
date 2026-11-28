import { useState } from 'react';
import type { PropsJogo } from '../tipos';
import { type Idioma, type TextoPorIdioma, preencher, t } from '../../compartilhado/idioma';
import { somAcerto, somTentarDeNovo } from '../../compartilhado/som';
import { comIcones } from '../../compartilhado/icones';
import { MenuNiveis, TEXTOS_COMUNS, TelaPartida, embaralhar, sortear } from './comum';

const TEXTOS = {
  titulo: { 'pt-PT': 'Loja de brinquedos', 'pt-BR': 'Loja de brinquedos' },
  instrucao: {
    'pt-PT': 'Compra os brinquedos com moedas e notas. Escolhe o nível!',
    'pt-BR': 'Compre os brinquedos com moedas e notas. Escolha o nível!',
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

type Nivel = 'exato' | 'jeitos' | 'troco';

const NIVEIS: { id: Nivel; emoji: string; nome: TextoPorIdioma; resumo: TextoPorIdioma }[] = [
  {
    id: 'exato',
    emoji: '🪙',
    nome: { 'pt-PT': 'Pagar certo', 'pt-BR': 'Pagar certo' },
    resumo: { 'pt-PT': 'Paga o valor exato.', 'pt-BR': 'Pague o valor exato.' },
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
    id: 'troco',
    emoji: '🛒',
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

function PecaBotao({ peca, desativado, aoTocar }: { peca: Peca; desativado: boolean; aoTocar: () => void }) {
  return (
    <button className={`peca-dinheiro ${peca.nota ? 'peca-nota' : 'peca-moeda'}`} disabled={desativado} onClick={aoTocar}>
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

const BRINQUEDOS = ['🧸', '🪁', '🚂', '🎈', '🧩', '🪀'];
const RODADAS = 8;

interface Rodada {
  brinquedo: string;
  preco: number;
  /** Peça que o cliente entrega (só no nível do troco). */
  entregue: number;
}

function sortearRodada(nivel: Nivel, anterior: string | undefined): Rodada {
  const brinquedo = embaralhar(BRINQUEDOS.filter((b) => b !== anterior))[0];
  if (nivel === 'exato') return { brinquedo, preco: sortear(2, 18) * 50, entregue: 0 };
  const preco = sortear(10, 99) * 10;
  if (nivel === 'jeitos') return { brinquedo, preco, entregue: 0 };
  const entregue = preco < 500 ? 500 : 1000;
  return { brinquedo, preco: Math.min(preco, entregue - 10), entregue };
}

/** Jeito de pagar como texto, para comparar dois pagamentos. */
const chaveDe = (pecas: number[]) => [...pecas].sort((a, b) => a - b).join(',');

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
  const [rodada, setRodada] = useState(1);
  const [dados, setDados] = useState<Rodada>(() => sortearRodada(nivel, undefined));
  const [bandeja, setBandeja] = useState<number[]>([]);
  const [primeiroJeito, setPrimeiroJeito] = useState<string | null>(null);
  const [errou, setErrou] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [feito, setFeito] = useState(false);
  const [acertos, setAcertos] = useState(0);
  const [terminou, setTerminou] = useState(false);

  const meta = nivel === 'troco' ? dados.entregue - dados.preco : dados.preco;
  const soma = bandeja.reduce((s, v) => s + v, 0);
  const pecas = PECAS;
  const dinheiro = formatarDinheiro;

  function errar(texto: TextoPorIdioma) {
    setErrou(true);
    setAviso(t(texto, idioma));
    somTentarDeNovo();
  }

  function conferir() {
    if (soma < meta) return errar(nivel === 'troco' ? TEXTOS.faltaTroco : TEXTOS.falta);
    if (soma > meta) return errar(nivel === 'troco' ? TEXTOS.trocoDemais : TEXTOS.passou);
    if (nivel === 'jeitos') {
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
    if (!errou) setAcertos((n) => n + 1);
    setAviso(t(TEXTOS_COMUNS.certo, idioma));
    setFeito(true);
    somAcerto();
  }

  function avancar() {
    if (rodada >= RODADAS) {
      setTerminou(true);
      return;
    }
    setRodada((r) => r + 1);
    recomecar(sortearRodada(nivel, dados.brinquedo));
  }

  function recomecar(nova: Rodada) {
    setDados(nova);
    setBandeja([]);
    setPrimeiroJeito(null);
    setErrou(false);
    setAviso(null);
    setFeito(false);
  }

  function jogarDeNovo() {
    setRodada(1);
    setAcertos(0);
    setTerminou(false);
    recomecar(sortearRodada(nivel, dados.brinquedo));
  }

  const enunciado =
    nivel === 'troco'
      ? TEXTOS.daTroco
      : primeiroJeito !== null
        ? TEXTOS.pagarOutro
        : TEXTOS.pagarExato;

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
      <div className="vitrine-loja">
        <span className="brinquedo-loja" aria-hidden="true">
          {comIcones(dados.brinquedo)}
        </span>
        <span className="preco-loja">{dinheiro(dados.preco)}</span>
        {nivel === 'troco' && (
          <span className="entregue-loja">
            {t(TEXTOS.cliente, idioma)}: <strong>{dinheiro(dados.entregue)}</strong>
          </span>
        )}
      </div>

      <p className="pergunta-dados">{preencher(t(enunciado, idioma), { valor: dinheiro(dados.preco) })}</p>

      <div className="bandeja-dinheiro" aria-label={t(TEXTOS.bandeja, idioma)}>
        {bandeja.map((v, i) => {
          const peca = pecas.find((p) => p.valor === v)!;
          return (
            <PecaBotao
              key={`${v}-${i}`}
              peca={peca}
              desativado={feito}
              aoTocar={() => setBandeja((b) => b.filter((_, k) => k !== i))}
            />
          );
        })}
        <span className="total-bandeja">{dinheiro(soma)}</span>
      </div>

      <div className="estoque-dinheiro">
        {pecas.map((p) => (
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
        {t(nivel === 'troco' ? TEXTOS.trocoBotao : TEXTOS.pagar, idioma)}
      </button>
    </TelaPartida>
  );
}
