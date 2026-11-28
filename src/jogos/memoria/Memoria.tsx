import { type CSSProperties, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { PropsJogo } from '../tipos';
import { type Idioma, type TextoPorIdioma, preencher, t } from '../../compartilhado/idioma';
import { somAcerto, somTentarDeNovo } from '../../compartilhado/som';
import { falarTexto } from '../../compartilhado/TextoNarrado';
import { cancelarFala } from '../../compartilhado/narradorAudio';
import { comIcones } from '../../compartilhado/icones';
import { PALAVRAS, type PalavraIlustrada, caminhoImagem } from '../../compartilhado/palavras';

const TEXTOS = {
  voltar: { 'pt-PT': 'Voltar', 'pt-BR': 'Voltar' },
  titulo: { 'pt-PT': 'Jogo da memória', 'pt-BR': 'Jogo da memória' },
  instrucao: {
    'pt-PT': 'Vira duas cartas de cada vez e encontra os pares. Escolhe como queres jogar!',
    'pt-BR': 'Vire duas cartas de cada vez e ache os pares. Escolha como você quer jogar!',
  },
  escolhaTamanho: { 'pt-PT': 'Quantas cartas?', 'pt-BR': 'Quantas cartas?' },
  progresso: { 'pt-PT': '{n} de {total}', 'pt-BR': '{n} de {total}' },
  carta: {
    'pt-PT': 'Carta virada para baixo',
    'pt-BR': 'Carta virada para baixo',
  },
  som: { 'pt-PT': 'Carta com som', 'pt-BR': 'Carta com som' },
  par: { 'pt-PT': 'Par certo! ✅', 'pt-BR': 'Par certo! ✅' },
  naoPar: {
    'pt-PT': 'Não é par. Tenta outra vez!',
    'pt-BR': 'Não é par. Tente de novo!',
  },
  fim: {
    'pt-PT': 'Encontraste todos os pares! 🎉',
    'pt-BR': 'Você achou todos os pares! 🎉',
  },
  outraVez: { 'pt-PT': 'Jogar outra vez', 'pt-BR': 'Jogar de novo' },
  mudar: { 'pt-PT': 'Mudar o jogo', 'pt-BR': 'Mudar o jogo' },
} satisfies Record<string, TextoPorIdioma>;

type Modo = 'figuras' | 'palavras' | 'sons' | 'somFigura' | 'iguais' | 'maiusculas';
type TipoCarta = 'imagem' | 'palavra' | 'som' | 'maiuscula';

const MODOS: {
  id: Modo;
  emoji: string;
  nome: TextoPorIdioma;
  resumo: TextoPorIdioma;
}[] = [
  {
    id: 'figuras',
    emoji: '🃏',
    nome: { 'pt-PT': 'Figuras iguais', 'pt-BR': 'Figuras iguais' },
    resumo: {
      'pt-PT': 'Acha as duas figuras iguais.',
      'pt-BR': 'Ache as duas figuras iguais.',
    },
  },
  {
    id: 'palavras',
    emoji: '🔤',
    nome: { 'pt-PT': 'Figura e palavra', 'pt-BR': 'Figura e palavra' },
    resumo: {
      'pt-PT': 'Lê a palavra e acha a figura dela.',
      'pt-BR': 'Leia a palavra e ache a figura dela.',
    },
  },
  {
    id: 'sons',
    emoji: '🔊',
    nome: { 'pt-PT': 'Palavra e som', 'pt-BR': 'Palavra e som' },
    resumo: {
      'pt-PT': 'Ouve o som e acha a palavra.',
      'pt-BR': 'Ouça o som e ache a palavra.',
    },
  },
  {
    id: 'somFigura',
    emoji: '🎧',
    nome: { 'pt-PT': 'Som e figura', 'pt-BR': 'Som e figura' },
    resumo: {
      'pt-PT': 'Ouve o som e acha a figura.',
      'pt-BR': 'Ouça o som e ache a figura.',
    },
  },
  {
    id: 'iguais',
    emoji: '📖',
    nome: { 'pt-PT': 'Palavras iguais', 'pt-BR': 'Palavras iguais' },
    resumo: {
      'pt-PT': 'Lê e acha as duas palavras iguais.',
      'pt-BR': 'Leia e ache as duas palavras iguais.',
    },
  },
  {
    id: 'maiusculas',
    emoji: '🔠',
    nome: {
      'pt-PT': 'Letras grandes e pequenas',
      'pt-BR': 'Letras grandes e pequenas',
    },
    resumo: {
      'pt-PT': 'Acha a palavra em letras grandes e pequenas.',
      'pt-BR': 'Ache a palavra em letras grandes e pequenas.',
    },
  },
];

const TIPOS_DO_MODO: Record<Modo, [TipoCarta, TipoCarta]> = {
  figuras: ['imagem', 'imagem'],
  palavras: ['imagem', 'palavra'],
  sons: ['palavra', 'som'],
  somFigura: ['imagem', 'som'],
  iguais: ['palavra', 'palavra'],
  maiusculas: ['palavra', 'maiuscula'],
};

const TAMANHOS: { pares: number; colunas: number; linhas: number; resumo: TextoPorIdioma }[] = [
  { pares: 8, colunas: 4, linhas: 4, resumo: { 'pt-PT': '8 pares', 'pt-BR': '8 pares' } },
  { pares: 12, colunas: 6, linhas: 4, resumo: { 'pt-PT': '12 pares', 'pt-BR': '12 pares' } },
  { pares: 15, colunas: 6, linhas: 5, resumo: { 'pt-PT': '15 pares', 'pt-BR': '15 pares' } },
  { pares: 18, colunas: 6, linhas: 6, resumo: { 'pt-PT': '18 pares', 'pt-BR': '18 pares' } },
  { pares: 24, colunas: 8, linhas: 6, resumo: { 'pt-PT': '24 pares', 'pt-BR': '24 pares' } },
  { pares: 32, colunas: 8, linhas: 8, resumo: { 'pt-PT': '32 pares', 'pt-BR': '32 pares' } },
];
type Tamanho = (typeof TAMANHOS)[number];

const ESPACO = 10;
/** Margem interna da carta (borda + padding) que a palavra não pode ocupar. */
const MARGEM_CARTA = 22;
const FONTE_MINIMA = 14;
const FONTE_MAXIMA = 26;

let contexto: CanvasRenderingContext2D | null = null;
/** Largura (px) do texto em negrito com 100 px de fonte, na fonte do app. */
function larguraPor100(texto: string): number {
  contexto ??= document.createElement('canvas').getContext('2d');
  if (!contexto) return texto.length * 72;
  contexto.font = `700 100px ${getComputedStyle(document.body).fontFamily}`;
  return contexto.measureText(texto).width;
}

function textoDaCarta(tipo: TipoCarta, palavra: string, idioma: Idioma, modo: Modo): string {
  if (tipo === 'maiuscula') return palavra.toLocaleUpperCase(idioma);
  return modo === 'maiusculas' ? palavra.toLocaleLowerCase(idioma) : palavra;
}

/** Tempo (ms) que o par errado fica à vista antes de virar de novo. */
const TEMPO_ERRO = 1100;

interface Carta {
  id: number;
  par: number;
  tipo: TipoCarta;
  palavra: PalavraIlustrada;
}

function embaralhar<T>(lista: T[]): T[] {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

function montarCartas(modo: Modo, pares: number, idioma: Idioma, lado: number): Carta[] {
  const vistas = new Set<string>();
  const escolhidas = embaralhar(PALAVRAS).filter((p) => {
    const chave = p.palavra[idioma];
    if (vistas.has(chave)) return false;
    vistas.add(chave);
    return true;
  });
  const tipos = TIPOS_DO_MODO[modo];
  const comTexto = tipos.some((x) => x === 'palavra' || x === 'maiuscula');
  const cabe = (p: PalavraIlustrada) =>
    tipos.every(
      (x) =>
        (x !== 'palavra' && x !== 'maiuscula') ||
        (larguraPor100(textoDaCarta(x, p.palavra[idioma], idioma, modo)) * FONTE_MINIMA) / 100 <= lado - MARGEM_CARTA,
    );
  const que = comTexto ? escolhidas.filter(cabe) : escolhidas;
  const base = que.length >= pares ? que : escolhidas;
  const cartas = base.slice(0, pares).flatMap((palavra, par): Carta[] => [
    { id: par * 2, par, tipo: tipos[0], palavra },
    { id: par * 2 + 1, par, tipo: tipos[1], palavra },
  ]);
  return embaralhar(cartas);
}

/** Jogo da memória: virar cartas e achar os pares (figura-figura, figura-palavra ou palavra-som). */
export function Memoria({ idioma, aoVoltar }: PropsJogo) {
  const [modo, setModo] = useState<Modo | null>(null);
  const [tamanho, setTamanho] = useState<Tamanho | null>(null);

  if (modo && tamanho) {
    return <Partida modo={modo} tamanho={tamanho} idioma={idioma} aoMudar={() => setTamanho(null)} />;
  }

  return (
    <main className="tela tela-centro">
      <header className="barra-jogo">
        <button className="botao botao-secundario" onClick={modo ? () => setModo(null) : aoVoltar}>
          ← {t(TEXTOS.voltar, idioma)}
        </button>
      </header>
      <h1>{comIcones(`🃏 ${t(TEXTOS.titulo, idioma)}`)}</h1>
      {modo ? (
        <>
          <p>{t(TEXTOS.escolhaTamanho, idioma)}</p>
          <div className="grade-jogos">
            {TAMANHOS.map((tam) => (
              <button key={tam.pares} className="cartao-jogo cartao-historia" onClick={() => setTamanho(tam)}>
                <strong>
                  {tam.colunas} × {tam.linhas}
                </strong>
                <small>{t(tam.resumo, idioma)}</small>
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <p>{t(TEXTOS.instrucao, idioma)}</p>
          <div className="grade-jogos">
            {MODOS.map((m) => (
              <button key={m.id} className="cartao-jogo cartao-historia" onClick={() => setModo(m.id)}>
                <span className="emoji-grande" aria-hidden="true">
                  {comIcones(m.emoji)}
                </span>
                <strong>{t(m.nome, idioma)}</strong>
                <small>{t(m.resumo, idioma)}</small>
              </button>
            ))}
          </div>
        </>
      )}
    </main>
  );
}

function Partida({ modo, tamanho, idioma, aoMudar }: { modo: Modo; tamanho: Tamanho; idioma: Idioma; aoMudar: () => void }) {
  const [rodada, setRodada] = useState(0);
  const area = useRef<HTMLDivElement>(null);
  const [lado, setLado] = useState(0);
  const [ladoInicial, setLadoInicial] = useState(0);

  useLayoutEffect(() => {
    const el = area.current;
    if (!el) return;
    const medir = () => {
      const l = Math.floor(
        Math.min(
          (el.clientWidth - (tamanho.colunas - 1) * ESPACO) / tamanho.colunas,
          (el.clientHeight - (tamanho.linhas - 1) * ESPACO) / tamanho.linhas,
        ),
      );
      if (l > 0) {
        setLado(l);
        setLadoInicial((x) => x || l);
      }
    };
    medir();
    const obs = new ResizeObserver(medir);
    obs.observe(el);
    return () => obs.disconnect();
  }, [tamanho]);

  const cartas = useMemo(
    () => (ladoInicial ? montarCartas(modo, tamanho.pares, idioma, ladoInicial) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [modo, tamanho, idioma, rodada, ladoInicial],
  );
  const [viradas, setViradas] = useState<number[]>([]);
  const [achados, setAchados] = useState<number[]>([]);
  const [aviso, setAviso] = useState<string | null>(null);
  const trava = useRef(false);
  const relogio = useRef<number | undefined>(undefined);

  useEffect(
    () => () => {
      window.clearTimeout(relogio.current);
      cancelarFala();
    },
    [],
  );

  const terminou = achados.length === tamanho.pares;

  function virar(carta: Carta) {
    if (trava.current || viradas.includes(carta.id) || achados.includes(carta.par)) return;
    if (carta.tipo === 'som') falarTexto(carta.palavra.palavra[idioma], idioma);
    const novas = [...viradas, carta.id];
    setViradas(novas);
    if (novas.length < 2) {
      setAviso(null);
      return;
    }
    const [a, b] = novas.map((id) => cartas.find((c) => c.id === id)!);
    if (a.par === b.par) {
      setAchados((x) => [...x, a.par]);
      setViradas([]);
      setAviso(t(TEXTOS.par, idioma));
      somAcerto();
      if (!TIPOS_DO_MODO[modo].includes('som')) {
        window.clearTimeout(relogio.current);
        relogio.current = window.setTimeout(() => falarTexto(a.palavra.palavra[idioma], idioma), 450);
      }
    } else {
      trava.current = true;
      setAviso(t(TEXTOS.naoPar, idioma));
      somTentarDeNovo();
      relogio.current = window.setTimeout(() => {
        setViradas([]);
        trava.current = false;
      }, TEMPO_ERRO);
    }
  }

  function jogarDeNovo() {
    window.clearTimeout(relogio.current);
    cancelarFala();
    trava.current = false;
    setViradas([]);
    setAchados([]);
    setAviso(null);
    setRodada((r) => r + 1);
  }

  const larguraMaxima = Math.max(
    1,
    ...cartas
      .filter((c) => c.tipo === 'palavra' || c.tipo === 'maiuscula')
      .map((c) => larguraPor100(textoDaCarta(c.tipo, c.palavra.palavra[idioma], idioma, modo))),
  );
  const fonte = Math.max(8, Math.min(FONTE_MAXIMA, lado * 0.3, ((lado - MARGEM_CARTA) * 100) / larguraMaxima));
  const estilo = {
    '--colunas': tamanho.colunas,
    '--lado': `${lado}px`,
    '--fonte-carta': `${fonte}px`,
  } as CSSProperties;

  return (
    <main className="tela tela-memoria">
      <header className="barra-sala">
        <button className="botao botao-secundario" onClick={aoMudar}>
          ← {t(TEXTOS.voltar, idioma)}
        </button>
        <span className="progresso-achar">
          {preencher(t(TEXTOS.progresso, idioma), {
            n: achados.length,
            total: tamanho.pares,
          })}
        </span>
      </header>

      <div className="area-memoria" ref={area}>
        <div className="grade-memoria" style={estilo} data-sem-leitura>
          {cartas.map((c) => {
            const aberta = viradas.includes(c.id) || achados.includes(c.par);
            const palavra = c.palavra.palavra[idioma];
            return (
              <button
                key={c.id}
                className={`carta-memoria${aberta ? ' carta-aberta' : ''}${achados.includes(c.par) ? ' carta-par' : ''}`}
                onClick={() => virar(c)}
                aria-label={aberta ? (c.tipo === 'som' ? t(TEXTOS.som, idioma) : palavra) : t(TEXTOS.carta, idioma)}
              >
                {aberta && c.tipo === 'imagem' && <img src={caminhoImagem(c.palavra.imagem)} alt="" draggable={false} />}
                {aberta && c.tipo === 'palavra' && (
                  <span className="palavra-carta">{textoDaCarta('palavra', palavra, idioma, modo)}</span>
                )}
                {aberta && c.tipo === 'maiuscula' && (
                  <span className="palavra-carta">{textoDaCarta('maiuscula', palavra, idioma, modo)}</span>
                )}
                {aberta && c.tipo === 'som' && <span className="som-carta">{comIcones('🔊')}</span>}
              </button>
            );
          })}
        </div>
      </div>

      <p className="mensagem-sala" role="status">
        {aviso ? comIcones(aviso) : ' '}
      </p>

      {terminou && (
        <div className="fundo-modal">
          <div className="modal-enigma">
            <h2>{comIcones(t(TEXTOS.fim, idioma))}</h2>
            <button className="botao" onClick={jogarDeNovo}>
              {t(TEXTOS.outraVez, idioma)}
            </button>
            <button className="botao botao-secundario" onClick={aoMudar}>
              {t(TEXTOS.mudar, idioma)}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
