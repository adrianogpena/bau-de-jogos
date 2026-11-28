import { type CSSProperties, useEffect, useMemo, useRef, useState } from 'react';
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
  carta: { 'pt-PT': 'Carta virada para baixo', 'pt-BR': 'Carta virada para baixo' },
  som: { 'pt-PT': 'Carta com som', 'pt-BR': 'Carta com som' },
  par: { 'pt-PT': 'Par certo! ✅', 'pt-BR': 'Par certo! ✅' },
  naoPar: { 'pt-PT': 'Não é par. Tenta outra vez!', 'pt-BR': 'Não é par. Tente de novo!' },
  fim: { 'pt-PT': 'Encontraste todos os pares! 🎉', 'pt-BR': 'Você achou todos os pares! 🎉' },
  outraVez: { 'pt-PT': 'Jogar outra vez', 'pt-BR': 'Jogar de novo' },
  mudar: { 'pt-PT': 'Mudar o jogo', 'pt-BR': 'Mudar o jogo' },
} satisfies Record<string, TextoPorIdioma>;

type Modo = 'figuras' | 'palavras' | 'sons';
type TipoCarta = 'imagem' | 'palavra' | 'som';

const MODOS: { id: Modo; emoji: string; nome: TextoPorIdioma; resumo: TextoPorIdioma }[] = [
  {
    id: 'figuras',
    emoji: '🃏',
    nome: { 'pt-PT': 'Figuras iguais', 'pt-BR': 'Figuras iguais' },
    resumo: { 'pt-PT': 'Acha as duas figuras iguais.', 'pt-BR': 'Ache as duas figuras iguais.' },
  },
  {
    id: 'palavras',
    emoji: '🔤',
    nome: { 'pt-PT': 'Figura e palavra', 'pt-BR': 'Figura e palavra' },
    resumo: { 'pt-PT': 'Lê a palavra e acha a figura dela.', 'pt-BR': 'Leia a palavra e ache a figura dela.' },
  },
  {
    id: 'sons',
    emoji: '🔊',
    nome: { 'pt-PT': 'Palavra e som', 'pt-BR': 'Palavra e som' },
    resumo: { 'pt-PT': 'Ouve o som e acha a palavra.', 'pt-BR': 'Ouça o som e ache a palavra.' },
  },
];

const TAMANHOS: { pares: number; colunas: number; linhas: number; nome: TextoPorIdioma; resumo: TextoPorIdioma }[] = [
  { pares: 3, colunas: 3, linhas: 2, nome: { 'pt-PT': 'Pequeno', 'pt-BR': 'Pequeno' }, resumo: { 'pt-PT': '3 pares', 'pt-BR': '3 pares' } },
  { pares: 6, colunas: 4, linhas: 3, nome: { 'pt-PT': 'Médio', 'pt-BR': 'Médio' }, resumo: { 'pt-PT': '6 pares', 'pt-BR': '6 pares' } },
  { pares: 8, colunas: 4, linhas: 4, nome: { 'pt-PT': 'Grande', 'pt-BR': 'Grande' }, resumo: { 'pt-PT': '8 pares', 'pt-BR': '8 pares' } },
];
type Tamanho = (typeof TAMANHOS)[number];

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

function montarCartas(modo: Modo, pares: number, idioma: Idioma): Carta[] {
  const vistas = new Set<string>();
  const escolhidas = embaralhar(PALAVRAS).filter((p) => {
    const chave = p.palavra[idioma];
    if (vistas.has(chave)) return false;
    vistas.add(chave);
    return true;
  });
  const tipos: [TipoCarta, TipoCarta] = modo === 'figuras' ? ['imagem', 'imagem'] : modo === 'palavras' ? ['imagem', 'palavra'] : ['palavra', 'som'];
  const cartas = escolhidas.slice(0, pares).flatMap((palavra, par): Carta[] => [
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
    return (
      <Partida
        modo={modo}
        tamanho={tamanho}
        idioma={idioma}
        aoMudar={() => {
          setModo(null);
          setTamanho(null);
        }}
      />
    );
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
                <strong>{t(tam.nome, idioma)}</strong>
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
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const cartas = useMemo(() => montarCartas(modo, tamanho.pares, idioma), [modo, tamanho, idioma, rodada]);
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
      if (modo !== 'sons') {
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

  const estilo = { '--colunas': tamanho.colunas, '--linhas': tamanho.linhas } as CSSProperties;

  return (
    <main className="tela tela-memoria">
      <header className="barra-sala">
        <button className="botao botao-secundario" onClick={aoMudar}>
          ← {t(TEXTOS.voltar, idioma)}
        </button>
        <span className="progresso-achar">
          {preencher(t(TEXTOS.progresso, idioma), { n: achados.length, total: tamanho.pares })}
        </span>
      </header>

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
              {aberta && c.tipo === 'palavra' && <span className="palavra-carta">{palavra}</span>}
              {aberta && c.tipo === 'som' && <span className="som-carta">{comIcones('🔊')}</span>}
            </button>
          );
        })}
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
