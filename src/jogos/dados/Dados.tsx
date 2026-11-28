import { useEffect, useRef, useState } from 'react';
import type { PropsJogo } from '../tipos';
import { type Idioma, type TextoPorIdioma, preencher, t } from '../../compartilhado/idioma';
import { somAcerto, somTentarDeNovo } from '../../compartilhado/som';
import { cancelarFala } from '../../compartilhado/narradorAudio';
import { comIcones } from '../../compartilhado/icones';
import { rolarDado } from '../../compartilhado/dados';

const TEXTOS = {
  voltar: { 'pt-PT': 'Voltar', 'pt-BR': 'Voltar' },
  titulo: { 'pt-PT': 'Dados e contas', 'pt-BR': 'Dados e contas' },
  instrucao: {
    'pt-PT': 'Rola os dados e escolhe o resultado certo. Escolhe a conta que queres treinar!',
    'pt-BR': 'Role os dados e escolha o resultado certo. Escolha a conta que você quer treinar!',
  },
  progresso: { 'pt-PT': '{n} de {total}', 'pt-BR': '{n} de {total}' },
  rolarVarios: { 'pt-PT': 'Rolar os dados', 'pt-BR': 'Rolar os dados' },
  dado: { 'pt-PT': 'Dado, {n}', 'pt-BR': 'Dado, {n}' },
  certo: { 'pt-PT': 'Isso mesmo! ✅', 'pt-BR': 'Isso mesmo! ✅' },
  errado: { 'pt-PT': 'Quase! Tenta outra vez.', 'pt-BR': 'Quase! Tente de novo.' },
  proxima: { 'pt-PT': 'Próxima', 'pt-BR': 'Próxima' },
  fim: {
    'pt-PT': 'Chegaste ao fim! 🎉',
    'pt-BR': 'Você chegou ao fim! 🎉',
  },
  resultado: {
    'pt-PT': 'Acertaste à primeira em {n} de {total}.',
    'pt-BR': 'Você acertou de primeira em {n} de {total}.',
  },
  outraVez: { 'pt-PT': 'Jogar outra vez', 'pt-BR': 'Jogar de novo' },
  mudar: { 'pt-PT': 'Mudar a conta', 'pt-BR': 'Mudar a conta' },
} satisfies Record<string, TextoPorIdioma>;

type Modo = 'somar2' | 'somar3' | 'subtrair';

const MODOS: {
  id: Modo;
  emoji: string;
  nome: TextoPorIdioma;
  resumo: TextoPorIdioma;
  pergunta: TextoPorIdioma;
  dados: number;
}[] = [
  {
    id: 'somar2',
    emoji: '🎲',
    nome: { 'pt-PT': 'Somar dois dados', 'pt-BR': 'Somar dois dados' },
    resumo: { 'pt-PT': 'Soma os números dos dois dados.', 'pt-BR': 'Some os números dos dois dados.' },
    pergunta: { 'pt-PT': 'Quanto dá a soma dos dois dados?', 'pt-BR': 'Quanto dá a soma dos dois dados?' },
    dados: 2,
  },
  {
    id: 'somar3',
    emoji: '🎲',
    nome: { 'pt-PT': 'Somar três dados', 'pt-BR': 'Somar três dados' },
    resumo: { 'pt-PT': 'Soma os números dos três dados.', 'pt-BR': 'Some os números dos três dados.' },
    pergunta: { 'pt-PT': 'Quanto dá a soma dos três dados?', 'pt-BR': 'Quanto dá a soma dos três dados?' },
    dados: 3,
  },
  {
    id: 'subtrair',
    emoji: '🎲',
    nome: { 'pt-PT': 'Subtrair dois dados', 'pt-BR': 'Subtrair dois dados' },
    resumo: {
      'pt-PT': 'Tira o número do segundo dado ao do primeiro.',
      'pt-BR': 'Tire o número do segundo dado do primeiro.',
    },
    pergunta: {
      'pt-PT': 'Quanto sobra se tirares o segundo dado do primeiro?',
      'pt-BR': 'Quanto sobra se você tirar o segundo dado do primeiro?',
    },
    dados: 2,
  },
];

const RODADAS = 10;
const OPCOES = 4;
const TEMPO_ROLAGEM = 750;

/** Dado de 40 faces (D40) usado em todas as contas. */
const LADOS = 40;

function embaralhar<T>(lista: T[]): T[] {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

function sortearDados(modo: Modo, quantidade: number): number[] {
  const faces = Array.from({ length: quantidade }, () => rolarDado(LADOS));
  if (modo !== 'subtrair') return faces;
  while (faces[0] === faces[1]) faces[1] = rolarDado(LADOS);
  return faces[0] > faces[1] ? faces : [faces[1], faces[0]];
}

function resultado(modo: Modo, faces: number[]): number {
  return modo === 'subtrair' ? faces[0] - faces[1] : faces.reduce((total, f) => total + f, 0);
}

/** A resposta certa e outras três perto dela, embaralhadas. */
function montarOpcoes(certa: number, minimo: number): number[] {
  const perto: number[] = [];
  for (let d = 1; d <= 4; d++) {
    for (const n of [certa - d, certa + d]) if (n >= minimo) perto.push(n);
  }
  return embaralhar([certa, ...embaralhar(perto).slice(0, OPCOES - 1)]);
}

function FaceDado({ valor, idioma }: { valor: number | null; idioma: Idioma }) {
  return (
    <div
      className="face-dado"
      role={valor === null ? undefined : 'img'}
      aria-label={valor === null ? undefined : preencher(t(TEXTOS.dado, idioma), { n: valor })}
    >
      <span>{valor}</span>
    </div>
  );
}

/** Dados e contas: rolar dados e tocar no resultado da conta (contar, somar, subtrair). */
export function Dados({ idioma, aoVoltar }: PropsJogo) {
  const [modo, setModo] = useState<Modo | null>(null);

  if (modo) return <Partida modo={modo} idioma={idioma} aoMudar={() => setModo(null)} />;

  return (
    <main className="tela tela-centro">
      <header className="barra-jogo">
        <button className="botao botao-secundario" onClick={aoVoltar}>
          ← {t(TEXTOS.voltar, idioma)}
        </button>
      </header>
      <h1>{comIcones(`🎲 ${t(TEXTOS.titulo, idioma)}`)}</h1>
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
    </main>
  );
}

type Fase = 'espera' | 'rolando' | 'pergunta' | 'certo';

function Partida({ modo, idioma, aoMudar }: { modo: Modo; idioma: Idioma; aoMudar: () => void }) {
  const config = MODOS.find((m) => m.id === modo)!;
  const [rodada, setRodada] = useState(1);
  const [fase, setFase] = useState<Fase>('espera');
  const [faces, setFaces] = useState<number[]>(() => Array.from({ length: config.dados }, () => rolarDado(LADOS)));
  const [opcoes, setOpcoes] = useState<number[]>([]);
  const [erradas, setErradas] = useState<number[]>([]);
  const [primeira, setPrimeira] = useState(0);
  const [terminou, setTerminou] = useState(false);
  const relogio = useRef<number | undefined>(undefined);

  useEffect(
    () => () => {
      window.clearInterval(relogio.current);
      cancelarFala();
    },
    [],
  );

  const certa = resultado(modo, faces);

  function rolar() {
    setFase('rolando');
    setErradas([]);
    const finais = sortearDados(modo, config.dados);
    const inicio = performance.now();
    window.clearInterval(relogio.current);
    relogio.current = window.setInterval(() => {
      if (performance.now() - inicio >= TEMPO_ROLAGEM) {
        window.clearInterval(relogio.current);
        setFaces(finais);
        setOpcoes(montarOpcoes(resultado(modo, finais), 0));
        setFase('pergunta');
      } else {
        setFaces(Array.from({ length: config.dados }, () => rolarDado(LADOS)));
      }
    }, 80);
  }

  function escolher(valor: number) {
    if (fase !== 'pergunta' || erradas.includes(valor)) return;
    if (valor === certa) {
      if (erradas.length === 0) setPrimeira((n) => n + 1);
      setFase('certo');
      somAcerto();
    } else {
      setErradas((e) => [...e, valor]);
      somTentarDeNovo();
    }
  }

  function proxima() {
    if (rodada >= RODADAS) {
      setTerminou(true);
      return;
    }
    setRodada((r) => r + 1);
    setFase('espera');
  }

  function jogarDeNovo() {
    window.clearInterval(relogio.current);
    setRodada(1);
    setPrimeira(0);
    setErradas([]);
    setTerminou(false);
    setFase('espera');
  }

  const aviso = fase === 'certo' ? t(TEXTOS.certo, idioma) : erradas.length > 0 ? t(TEXTOS.errado, idioma) : null;

  return (
    <main className="tela tela-dados">
      <header className="barra-sala">
        <button className="botao botao-secundario" onClick={aoMudar}>
          ← {t(TEXTOS.voltar, idioma)}
        </button>
        <span className="progresso-achar">
          {preencher(t(TEXTOS.progresso, idioma), { n: rodada, total: RODADAS })}
        </span>
      </header>

      <div className="mesa-dados">
        <div className={`dados-mesa${fase === 'rolando' ? ' dados-rolando' : ''}`}>
          {faces.map((f, i) => (
            <div key={i} className="dado-e-sinal">
              {i > 0 && <span className="sinal-conta">{modo === 'subtrair' ? '−' : '+'}</span>}
              <FaceDado valor={fase === 'espera' ? null : f} idioma={idioma} />
            </div>
          ))}
        </div>

        <div className="zona-acao">
          {fase === 'espera' && (
            <button className="botao" onClick={rolar}>
              {comIcones('🎲 ')}
              {t(TEXTOS.rolarVarios, idioma)}
            </button>
          )}

          {(fase === 'pergunta' || fase === 'certo') && (
            <>
              <p className="pergunta-dados">{t(config.pergunta, idioma)}</p>
              <div className="opcoes-dados">
                {opcoes.map((valor) => (
                  <button
                    key={valor}
                    className={`botao opcao-numero${erradas.includes(valor) ? ' opcao-errada' : ''}${
                      fase === 'certo' && valor === certa ? ' opcao-certa' : ''
                    }`}
                    onClick={() => escolher(valor)}
                  >
                    {valor}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        <p className="mensagem-sala" role="status">
          {aviso ? comIcones(aviso) : ' '}
        </p>

        <div className="zona-proxima">
          {fase === 'certo' && (
            <button className="botao" onClick={proxima}>
              {comIcones(`${t(TEXTOS.proxima, idioma)} ➜`)}
            </button>
          )}
        </div>
      </div>

      {terminou && (
        <div className="fundo-modal">
          <div className="modal-enigma">
            <h2>{comIcones(t(TEXTOS.fim, idioma))}</h2>
            <p>{preencher(t(TEXTOS.resultado, idioma), { n: primeira, total: RODADAS })}</p>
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
