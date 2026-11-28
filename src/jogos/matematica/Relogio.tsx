import { useRef, useState, type PointerEvent } from 'react';
import type { PropsJogo } from '../tipos';
import { type TextoPorIdioma, preencher, t } from '../../compartilhado/idioma';
import { somAcerto, somTentarDeNovo } from '../../compartilhado/som';
import { MenuNiveis, TEXTOS_COMUNS, TelaPartida, embaralhar, sortear } from './comum';

const TEXTOS = {
  titulo: { 'pt-PT': 'Relógio', 'pt-BR': 'Relógio' },
  instrucao: {
    'pt-PT': 'Lê as horas no relógio e acerta os ponteiros. Escolhe o nível!',
    'pt-BR': 'Leia as horas no relógio e acerte os ponteiros. Escolha o nível!',
  },
  perguntaLer: { 'pt-PT': 'Que horas o relógio marca?', 'pt-BR': 'Que horas o relógio marca?' },
  perguntaAcertar: {
    'pt-PT': 'Põe os ponteiros às {valor}. Arrasta o ponteiro pequeno e o grande.',
    'pt-BR': 'Ponha os ponteiros às {valor}. Arraste o ponteiro pequeno e o grande.',
  },
  conferir: { 'pt-PT': 'Conferir', 'pt-BR': 'Conferir' },
  relogio: { 'pt-PT': 'Relógio', 'pt-BR': 'Relógio' },
} satisfies Record<string, TextoPorIdioma>;

type Nivel = 'cheia' | 'meia' | 'quartos' | 'minutos';

const NIVEIS: { id: Nivel; emoji: string; nome: TextoPorIdioma; resumo: TextoPorIdioma }[] = [
  {
    id: 'cheia',
    emoji: '🕐',
    nome: { 'pt-PT': 'Horas certas', 'pt-BR': 'Horas certas' },
    resumo: { 'pt-PT': '1:00, 2:00, 3:00...', 'pt-BR': '1:00, 2:00, 3:00...' },
  },
  {
    id: 'meia',
    emoji: '🕟',
    nome: { 'pt-PT': 'Meias horas', 'pt-BR': 'Meias horas' },
    resumo: { 'pt-PT': '1:00 e 1:30, 2:00 e 2:30...', 'pt-BR': '1:00 e 1:30, 2:00 e 2:30...' },
  },
  {
    id: 'quartos',
    emoji: '🕒',
    nome: { 'pt-PT': 'Quartos de hora', 'pt-BR': 'Quartos de hora' },
    resumo: { 'pt-PT': '3:15, 3:30, 3:45...', 'pt-BR': '3:15, 3:30, 3:45...' },
  },
  {
    id: 'minutos',
    emoji: '🕓',
    nome: { 'pt-PT': 'Minutos', 'pt-BR': 'Minutos' },
    resumo: { 'pt-PT': 'De 5 em 5 minutos.', 'pt-BR': 'De 5 em 5 minutos.' },
  },
];

const MINUTOS: Record<Nivel, number[]> = {
  cheia: [0],
  meia: [0, 30],
  quartos: [0, 15, 30, 45],
  minutos: Array.from({ length: 12 }, (_, i) => i * 5),
};

const RODADAS = 8;

interface Hora {
  hora: number;
  minuto: number;
}

const texto = (h: Hora) => `${h.hora}:${String(h.minuto).padStart(2, '0')}`;
const igual = (a: Hora, b: Hora) => a.hora === b.hora && a.minuto === b.minuto;

function sortearHora(nivel: Nivel): Hora {
  return { hora: sortear(1, 12), minuto: MINUTOS[nivel][sortear(0, MINUTOS[nivel].length - 1)] };
}

function sortearOpcoes(certa: Hora, nivel: Nivel): Hora[] {
  const todas: Hora[] = [];
  for (let hora = 1; hora <= 12; hora++) for (const minuto of MINUTOS[nivel]) todas.push({ hora, minuto });
  const outras = embaralhar(todas.filter((h) => !igual(h, certa)));
  // uma que troca os ponteiros (o erro mais comum) e o resto ao acaso
  const trocada = outras.find((h) => h.minuto === (certa.hora % 12) * 5 && h.hora === (Math.round(certa.minuto / 5) || 12));
  const escolhidas = [...(trocada ? [trocada] : []), ...outras.filter((h) => h !== trocada)].slice(0, 3);
  return embaralhar([certa, ...escolhidas]);
}

const PONTO = (graus: number, raio: number) => {
  const rad = (graus * Math.PI) / 180;
  return { x: 100 + raio * Math.sin(rad), y: 100 - raio * Math.cos(rad) };
};

function Ponteiros({ h, selecionado }: { h: Hora; selecionado?: 'hora' | 'minuto' | null }) {
  const grausHora = (h.hora % 12) * 30 + h.minuto * 0.5;
  const grausMinuto = h.minuto * 6;
  const ph = PONTO(grausHora, 50);
  const pm = PONTO(grausMinuto, 76);
  return (
    <>
      <line x1="100" y1="100" x2={ph.x} y2={ph.y} className={`ponteiro-hora${selecionado === 'hora' ? ' ponteiro-ativo' : ''}`} />
      <line x1="100" y1="100" x2={pm.x} y2={pm.y} className={`ponteiro-minuto${selecionado === 'minuto' ? ' ponteiro-ativo' : ''}`} />
      <circle cx="100" cy="100" r="6" className="ponteiro-centro" />
    </>
  );
}

function Mostrador() {
  return (
    <>
      <circle cx="100" cy="100" r="96" className="mostrador" />
      {Array.from({ length: 60 }, (_, i) => {
        const a = PONTO(i * 6, i % 5 === 0 ? 84 : 89);
        const b = PONTO(i * 6, 93);
        return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className={i % 5 === 0 ? 'marca-grande' : 'marca-pequena'} />;
      })}
      {Array.from({ length: 12 }, (_, i) => {
        const p = PONTO((i + 1) * 30, 70);
        return (
          <text key={i} x={p.x} y={p.y} className="numero-relogio" textAnchor="middle" dominantBaseline="central">
            {i + 1}
          </text>
        );
      })}
    </>
  );
}

export function Relogio({ idioma, aoVoltar }: PropsJogo) {
  const [nivel, setNivel] = useState<Nivel | null>(null);
  if (!nivel) {
    return (
      <MenuNiveis
        idioma={idioma}
        aoVoltar={aoVoltar}
        titulo={`🕒 ${t(TEXTOS.titulo, idioma)}`}
        instrucao={TEXTOS.instrucao}
        niveis={NIVEIS}
        aoEscolher={setNivel}
      />
    );
  }
  return <Partida nivel={nivel} idioma={idioma} aoMudar={() => setNivel(null)} />;
}

interface Rodada {
  /** Rodadas ímpares: ler a hora e escolher; pares: acertar os ponteiros. */
  tipo: 'ler' | 'acertar';
  alvo: Hora;
  opcoes: Hora[];
}

const INICIO: Hora = { hora: 12, minuto: 0 };

function sortearRodada(nivel: Nivel, numero: number): Rodada {
  const tipo = numero % 2 === 1 ? 'ler' : 'acertar';
  let alvo = sortearHora(nivel);
  while (tipo === 'acertar' && igual(alvo, INICIO)) alvo = sortearHora(nivel);
  return { tipo, alvo, opcoes: tipo === 'ler' ? sortearOpcoes(alvo, nivel) : [] };
}

function Partida({ nivel, idioma, aoMudar }: { nivel: Nivel; idioma: PropsJogo['idioma']; aoMudar: () => void }) {
  const [rodada, setRodada] = useState(1);
  const [dados, setDados] = useState<Rodada>(() => sortearRodada(nivel, 1));
  const [mao, setMao] = useState<Hora>(INICIO);
  const [errosHoras, setErrosHoras] = useState<string[]>([]);
  const [aviso, setAviso] = useState<string | null>(null);
  const [feito, setFeito] = useState(false);
  const [errou, setErrou] = useState(false);
  const [acertos, setAcertos] = useState(0);
  const [terminou, setTerminou] = useState(false);
  const [pegado, setPegado] = useState<'hora' | 'minuto' | null>(null);
  const svg = useRef<SVGSVGElement>(null);

  function acertou() {
    if (!errou) setAcertos((n) => n + 1);
    setAviso(t(TEXTOS_COMUNS.certo, idioma));
    setFeito(true);
    somAcerto();
  }

  function errar(chave: string) {
    setErrou(true);
    setErrosHoras((e) => [...e, chave]);
    setAviso(t(TEXTOS_COMUNS.errado, idioma));
    somTentarDeNovo();
  }

  function escolher(h: Hora) {
    if (feito || errosHoras.includes(texto(h))) return;
    if (igual(h, dados.alvo)) acertou();
    else errar(texto(h));
  }

  function conferir() {
    if (feito) return;
    if (igual(mao, dados.alvo)) acertou();
    else errar(texto(mao));
  }

  /** Ângulo (0 a 360, 0 em cima, horário) e distância do dedo ao centro do relógio. */
  function posicao(e: PointerEvent<SVGSVGElement>) {
    const caixa = svg.current!.getBoundingClientRect();
    const escala = 200 / caixa.width;
    const dx = (e.clientX - caixa.left) * escala - 100;
    const dy = (e.clientY - caixa.top) * escala - 100;
    return { graus: (Math.atan2(dx, -dy) * 180) / Math.PI + 360, raio: Math.hypot(dx, dy) };
  }

  function mover(e: PointerEvent<SVGSVGElement>, qual: 'hora' | 'minuto') {
    const { graus } = posicao(e);
    if (qual === 'minuto') {
      setMao((m) => ({ ...m, minuto: Math.round((graus % 360) / 30) % 12 * 5 }));
    } else {
      setMao((m) => {
        const base = (graus - m.minuto * 0.5 + 720) % 360;
        return { ...m, hora: Math.round(base / 30) % 12 || 12 };
      });
    }
  }

  function aoPressionar(e: PointerEvent<SVGSVGElement>) {
    if (feito || dados.tipo !== 'acertar') return;
    const { graus, raio } = posicao(e);
    const diferenca = (a: number, b: number) => {
      const d = Math.abs(((a - b) % 360) + 360) % 360;
      return Math.min(d, 360 - d);
    };
    const grausHora = (mao.hora % 12) * 30 + mao.minuto * 0.5;
    const qual = raio > 52 || diferenca(graus, mao.minuto * 6) <= diferenca(graus, grausHora) - 10 ? 'minuto' : 'hora';
    e.currentTarget.setPointerCapture(e.pointerId);
    setPegado(qual);
    setAviso(null);
    mover(e, qual);
  }

  function recomecar(numero: number) {
    setDados(sortearRodada(nivel, numero));
    setMao(INICIO);
    setErrosHoras([]);
    setAviso(null);
    setFeito(false);
    setErrou(false);
  }

  const mostrada = dados.tipo === 'ler' ? dados.alvo : mao;

  return (
    <TelaPartida
      idioma={idioma}
      aoMudar={aoMudar}
      rodada={rodada}
      total={RODADAS}
      aviso={aviso}
      podeAvancar={feito}
      aoAvancar={() => {
        if (rodada >= RODADAS) return setTerminou(true);
        setRodada(rodada + 1);
        recomecar(rodada + 1);
      }}
      terminou={terminou}
      acertos={acertos}
      aoJogarDeNovo={() => {
        setRodada(1);
        setAcertos(0);
        setTerminou(false);
        recomecar(1);
      }}
    >
      <p className="pergunta-dados">
        {dados.tipo === 'ler'
          ? t(TEXTOS.perguntaLer, idioma)
          : preencher(t(TEXTOS.perguntaAcertar, idioma), { valor: texto(dados.alvo) })}
      </p>

      <svg
        ref={svg}
        viewBox="0 0 200 200"
        className={`relogio${dados.tipo === 'acertar' ? ' relogio-arrastavel' : ''}`}
        role="img"
        aria-label={t(TEXTOS.relogio, idioma)}
        onPointerDown={aoPressionar}
        onPointerMove={(e) => pegado && mover(e, pegado)}
        onPointerUp={() => setPegado(null)}
        onPointerCancel={() => setPegado(null)}
      >
        <Mostrador />
        <Ponteiros h={mostrada} selecionado={pegado} />
      </svg>

      {dados.tipo === 'ler' ? (
        <div className="opcoes-dados">
          {dados.opcoes.map((h) => (
            <button
              key={texto(h)}
              className={`botao opcao-numero${errosHoras.includes(texto(h)) ? ' opcao-errada' : ''}${
                feito && igual(h, dados.alvo) ? ' opcao-certa' : ''
              }`}
              onClick={() => escolher(h)}
            >
              {texto(h)}
            </button>
          ))}
        </div>
      ) : (
        <button className="botao" disabled={feito} onClick={conferir}>
          {t(TEXTOS.conferir, idioma)}
        </button>
      )}
    </TelaPartida>
  );
}
