import { CartaoMenu } from '../../compartilhado/CartaoMenu';
import { BarraJogo } from '../../compartilhado/BarraJogo';
import { type PointerEvent as EventoPonteiro, useEffect, useRef, useState } from 'react';
import type { PropsJogo } from '../tipos';
import { type Idioma, type TextoPorIdioma, preencher, t } from '../../compartilhado/idioma';
import { somAcerto, somTentarDeNovo } from '../../compartilhado/som';
import { comIcones } from '../../compartilhado/icones';
import { type Nivel, NIVEIS, TEXTOS_NIVEL } from '../../compartilhado/niveis';
import { CENAS } from '../achar/cenas';
import { SALAS } from '../escape/salas';

const TEXTOS = {
  voltar: { 'pt-PT': 'Voltar', 'pt-BR': 'Voltar' },
  titulo: { 'pt-PT': 'Quebra-cabeça', 'pt-BR': 'Quebra-cabeça' },
  instrucao: {
    'pt-PT': 'Escolhe uma imagem e monta-a: arrasta cada peça para o lugar dela.',
    'pt-BR': 'Escolha uma imagem e monte: arraste cada peça para o lugar dela.',
  },
  escolhaNivel: { 'pt-PT': 'Quantas peças?', 'pt-BR': 'Quantas peças?' },
  progresso: { 'pt-PT': '{n} de {total}', 'pt-BR': '{n} de {total}' },
  pecas: { 'pt-PT': 'Peças', 'pt-BR': 'Peças' },
  quadro: { 'pt-PT': 'Quadro do quebra-cabeça', 'pt-BR': 'Quadro do quebra-cabeça' },
  errou: { 'pt-PT': 'Ainda não é aí. Tenta outra vez!', 'pt-BR': 'Ainda não é aí. Tente de novo!' },
  certo: { 'pt-PT': 'Encaixou! ✅', 'pt-BR': 'Encaixou! ✅' },
  fim: { 'pt-PT': 'Imagem completa! 🎉', 'pt-BR': 'Imagem completa! 🎉' },
  outraVez: { 'pt-PT': 'Jogar outra vez', 'pt-BR': 'Jogar de novo' },
  outraImagem: { 'pt-PT': 'Escolher outra imagem', 'pt-BR': 'Escolher outra imagem' },
} satisfies Record<string, TextoPorIdioma>;

/** Grade de cada nível (colunas × linhas) e quantas peças ela tem. */
const GRADES: Record<Nivel, { colunas: number; linhas: number; resumo: TextoPorIdioma }> = {
  facil: { colunas: 5, linhas: 4, resumo: { 'pt-PT': '20 peças', 'pt-BR': '20 peças' } },
  medio: { colunas: 8, linhas: 6, resumo: { 'pt-PT': '48 peças', 'pt-BR': '48 peças' } },
  dificil: { colunas: 10, linhas: 7, resumo: { 'pt-PT': '70 peças', 'pt-BR': '70 peças' } },
};

/** Quantas peças ficam à espera ao mesmo tempo, cada uma na sua zona fixa; ao encaixar uma, entra outra no lugar. */
const ZONAS = 6;
/** O dedo tem de andar isto (px) para começar o arrasto. */
const DISTANCIA_ARRASTO = 8;
/** No toque, a peça fica acima do dedo (px) para a criança ver onde a está a pôr. */
const ALTURA_DO_DEDO = 56;
/** A peça encaixa se o centro dela for solto a esta distância do lugar certo (em partes do tamanho da peça). */
const FOLGA = 0.6;

interface Imagem {
  id: string;
  fundo: string;
  titulo: TextoPorIdioma;
}

/** As imagens que já temos: fundos das cenas de achar itens e das salas da Saída Secreta. */
const IMAGENS: Imagem[] = [
  ...CENAS.flatMap((c) => (c.fundo ? [{ id: `cena-${c.id}`, fundo: c.fundo, titulo: c.titulo }] : [])),
  ...SALAS.flatMap((s) => (s.fundo ? [{ id: `sala-${s.id}`, fundo: s.fundo, titulo: s.titulo }] : [])),
];

/** Imagem desenhada num sistema de 400 × 300 (4:3); as peças são calculadas nele e o SVG escala. */
const LARGURA = 400;
const ALTURA = 300;
/** Quanto um pino sai da peça, em partes do lado dela (ver `lado()`). */
const SAIDA_PINO = 0.24;

/** Um lado da peça de `(x0, y0)` a `(x1, y1)`, com pino (`sentido` 1, para fora), furo (-1) ou reto (0). */
function lado(x0: number, y0: number, x1: number, y1: number, sentido: number): string {
  if (sentido === 0) return `L ${x1} ${y1}`;
  const comprimento = Math.hypot(x1 - x0, y1 - y0);
  const dx = (x1 - x0) / comprimento;
  const dy = (y1 - y0) / comprimento;
  // normal para fora da peça (as peças são percorridas no sentido horário, com y para baixo)
  const nx = dy * sentido;
  const ny = -dx * sentido;
  const ponto = (u: number, v: number) =>
    `${(x0 + dx * u * comprimento + nx * v * comprimento).toFixed(2)} ${(y0 + dy * u * comprimento + ny * v * comprimento).toFixed(2)}`;
  return [
    `L ${ponto(0.4, 0)}`,
    `C ${ponto(0.4, 0.07)} ${ponto(0.33, 0.08)} ${ponto(0.33, 0.16)}`,
    `C ${ponto(0.33, 0.26)} ${ponto(0.67, 0.26)} ${ponto(0.67, 0.16)}`,
    `C ${ponto(0.67, 0.08)} ${ponto(0.6, 0.07)} ${ponto(0.6, 0)}`,
    `L ${x1} ${y1}`,
  ].join(' ');
}

/** Contorno de cada peça (linha por linha). Lados vizinhos se encaixam: o pino de uma é o furo da outra. */
function contornos(colunas: number, linhas: number): string[] {
  const sorteio = () => (Math.random() < 0.5 ? 1 : -1);
  // horizontais[l][c]: lado de baixo da peça (l, c); verticais[l][c]: lado direito. 1 = pino para fora.
  const horizontais = Array.from({ length: linhas }, (_, l) => Array.from({ length: colunas }, () => (l === linhas - 1 ? 0 : sorteio())));
  const verticais = Array.from({ length: linhas }, () => Array.from({ length: colunas }, (_, c) => (c === colunas - 1 ? 0 : sorteio())));
  const w = LARGURA / colunas;
  const h = ALTURA / linhas;
  return Array.from({ length: colunas * linhas }, (_, i) => {
    const c = i % colunas;
    const l = Math.floor(i / colunas);
    const x = c * w;
    const y = l * h;
    const cima = l === 0 ? 0 : -horizontais[l - 1][c];
    const direita = verticais[l][c];
    const baixo = horizontais[l][c];
    const esquerda = c === 0 ? 0 : -verticais[l][c - 1];
    return [
      `M ${x} ${y}`,
      lado(x, y, x + w, y, cima),
      lado(x + w, y, x + w, y + h, direita),
      lado(x + w, y + h, x, y + h, baixo),
      lado(x, y + h, x, y, esquerda),
      'Z',
    ].join(' ');
  });
}

const caminho = (arquivo: string) => `${import.meta.env.BASE_URL}${arquivo}`;

function embaralhar<T>(lista: T[]): T[] {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

/** Jogo de quebra-cabeça: monta em peças as imagens que o projeto já tem. */
export function Quebra({ idioma, aoVoltar }: PropsJogo) {
  const [imagem, setImagem] = useState<Imagem | null>(null);
  const [nivel, setNivel] = useState<Nivel | null>(null);

  if (imagem && nivel) {
    return (
      <Montagem
        key={`${imagem.id}-${nivel}`}
        imagem={imagem}
        nivel={nivel}
        idioma={idioma}
        aoSair={() => {
          setImagem(null);
          setNivel(null);
        }}
      />
    );
  }

  return (
    <main className="tela tela-centro">
      <BarraJogo
        idioma={idioma}
        aoVoltar={imagem ? () => setImagem(null) : aoVoltar}
        titulo={comIcones(`🧩 ${t(TEXTOS.titulo, idioma)}`)}
      />
      {imagem ? (
        <>
          <p className="instrucao">{t(TEXTOS.escolhaNivel, idioma)}</p>
          <div className="grade-jogos">
            {NIVEIS.map((n) => (
              <CartaoMenu
                key={n}
                icone={comIcones('🧩')}
                titulo={t(TEXTOS_NIVEL[n].nome, idioma)}
                descricao={t(GRADES[n].resumo, idioma)}
                aoClicar={() => setNivel(n)}
              />
            ))}
          </div>
        </>
      ) : (
        <>
          <p className="instrucao">{t(TEXTOS.instrucao, idioma)}</p>
          <div className="grade-jogos">
            {IMAGENS.map((im) => (
              <CartaoMenu
                key={im.id}
                icone={<img className="miniatura-quebra" src={caminho(im.fundo)} alt="" draggable={false} />}
                titulo={t(im.titulo, idioma)}
                aoClicar={() => setImagem(im)}
              />
            ))}
          </div>
        </>
      )}
    </main>
  );
}

/** Peça que o dedo está a segurar. Vira arrasto quando o dedo anda. */
interface Arrasto {
  peca: number;
  ponteiro: number;
  inicioX: number;
  inicioY: number;
  x: number;
  y: number;
  altura: number;
  ativo: boolean;
}

function Montagem({ imagem, nivel, idioma, aoSair }: { imagem: Imagem; nivel: Nivel; idioma: Idioma; aoSair: () => void }) {
  const { colunas, linhas } = GRADES[nivel];
  const total = colunas * linhas;
  const [formas] = useState(() => contornos(colunas, linhas));
  const [colocadas, setColocadas] = useState<number[]>([]);
  const [bandeja, setBandeja] = useState(() => {
    const ordem = embaralhar(Array.from({ length: total }, (_, i) => i));
    return { zonas: Array.from({ length: ZONAS }, (_, i): number | null => ordem[i] ?? null), fila: ordem.slice(ZONAS) };
  });
  const [arrastando, setArrastando] = useState<number | null>(null);
  const [voltando, setVoltando] = useState<number | null>(null);
  const [recente, setRecente] = useState<number | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const quadro = useRef<SVGSVGElement>(null);
  const flutuanteSvg = useRef<SVGSVGElement>(null);
  const arrasto = useRef<Arrasto | null>(null);
  const tamanhoPeca = useRef({ w: 0, h: 0, escala: 1 });

  const terminou = colocadas.length === total;
  const url = caminho(imagem.fundo);

  const largCelula = LARGURA / colunas;
  const altCelula = ALTURA / linhas;
  /** Folga em volta da célula para caber os pinos. */
  const folga = SAIDA_PINO * Math.max(largCelula, altCelula);
  const idRecorte = (i: number) => `quebra-${imagem.id}-${i}`;

  /** A peça `i`: a imagem recortada pelo contorno. `escala` (px por unidade) só vale para a peça que flutua. */
  function desenharPeca(i: number, classe: string, escala?: number) {
    const c = i % colunas;
    const l = Math.floor(i / colunas);
    const x = c * largCelula - folga;
    const y = l * altCelula - folga;
    const w = largCelula + 2 * folga;
    const h = altCelula + 2 * folga;
    return (
      <svg
        ref={escala !== undefined ? flutuanteSvg : undefined}
        className={classe}
        viewBox={`${x} ${y} ${w} ${h}`}
        width={escala !== undefined ? w * escala : undefined}
        height={escala !== undefined ? h * escala : undefined}
        aria-hidden="true"
      >
        <g clipPath={`url(#${idRecorte(i)})`}>
          <image href={url} width={LARGURA} height={ALTURA} preserveAspectRatio="none" />
        </g>
        <path d={formas[i]} className="contorno-quebra" />
      </svg>
    );
  }

  function moverFlutuante() {
    const a = arrasto.current;
    const el = flutuanteSvg.current;
    if (a && el) {
      const { w, h, escala } = tamanhoPeca.current;
      const margem = folga * escala;
      el.style.transform = `translate(${a.x - w / 2 - margem}px, ${a.y - a.altura - h / 2 - margem}px)`;
    }
  }
  useEffect(moverFlutuante, [arrastando]);

  function pegar(e: EventoPonteiro<HTMLDivElement>, peca: number) {
    if (arrasto.current || terminou) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // sem captura, o arrasto só segue o dedo enquanto ele estiver sobre a zona
    }
    arrasto.current = {
      peca,
      ponteiro: e.pointerId,
      inicioX: e.clientX,
      inicioY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      altura: e.pointerType === 'mouse' ? 0 : ALTURA_DO_DEDO,
      ativo: false,
    };
  }

  function mover(e: EventoPonteiro<HTMLDivElement>) {
    const a = arrasto.current;
    if (!a || a.ponteiro !== e.pointerId) return;
    a.x = e.clientX;
    a.y = e.clientY;
    if (!a.ativo) {
      if (Math.hypot(a.x - a.inicioX, a.y - a.inicioY) < DISTANCIA_ARRASTO) return;
      a.ativo = true;
      const r = quadro.current?.getBoundingClientRect();
      const escala = (r?.width ?? LARGURA) / LARGURA;
      tamanhoPeca.current = { w: largCelula * escala, h: altCelula * escala, escala };
      setAviso(null);
      setArrastando(a.peca);
    }
    moverFlutuante();
  }

  function largar(e: EventoPonteiro<HTMLDivElement>) {
    const a = arrasto.current;
    if (!a || a.ponteiro !== e.pointerId) return;
    arrasto.current = null;
    if (!a.ativo) return;
    setArrastando(null);
    const r = quadro.current?.getBoundingClientRect();
    if (!r) return;
    const { w, h } = tamanhoPeca.current;
    const x = e.clientX;
    const y = e.clientY - a.altura;
    const alvoX = r.left + ((a.peca % colunas) + 0.5) * w;
    const alvoY = r.top + (Math.floor(a.peca / colunas) + 0.5) * h;
    if (Math.abs(x - alvoX) <= FOLGA * w && Math.abs(y - alvoY) <= FOLGA * h) {
      encaixar(a.peca);
    } else if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) {
      setAviso(t(TEXTOS.errou, idioma));
      setVoltando(a.peca);
      somTentarDeNovo();
    }
  }

  function encaixar(peca: number) {
    setColocadas((c) => [...c, peca]);
    setBandeja(({ zonas, fila }) => ({
      zonas: zonas.map((p) => (p === peca ? (fila[0] ?? null) : p)),
      fila: fila.slice(1),
    }));
    setRecente(peca);
    setAviso(t(TEXTOS.certo, idioma));
    somAcerto();
  }

  function jogarDeNovo() {
    const ordem = embaralhar(Array.from({ length: total }, (_, i) => i));
    setColocadas([]);
    setBandeja({ zonas: Array.from({ length: ZONAS }, (_, i) => ordem[i] ?? null), fila: ordem.slice(ZONAS) });
    setRecente(null);
    setAviso(null);
  }

  return (
    <main className="tela tela-quebra">
      <header className="barra-sala">
        <button className="botao botao-secundario" onClick={aoSair}>
          ← {t(TEXTOS.voltar, idioma)}
        </button>
        <span className="progresso-achar">{preencher(t(TEXTOS.progresso, idioma), { n: colocadas.length, total })}</span>
      </header>

      <svg
        ref={quadro}
        className="quadro-quebra"
        viewBox={`0 0 ${LARGURA} ${ALTURA}`}
        role="img"
        aria-label={t(TEXTOS.quadro, idioma)}
        data-sem-leitura
      >
        <defs>
          {formas.map((d, i) => (
            <clipPath key={i} id={idRecorte(i)}>
              <path d={d} />
            </clipPath>
          ))}
        </defs>
        <rect width={LARGURA} height={ALTURA} className="fundo-quebra" />
        {nivel !== 'dificil' && <image href={url} width={LARGURA} height={ALTURA} preserveAspectRatio="none" opacity="0.18" />}
        {formas.map((d, i) =>
          colocadas.includes(i) ? (
            <g key={i} className={recente === i ? 'peca-recente' : undefined}>
              <g clipPath={`url(#${idRecorte(i)})`}>
                <image href={url} width={LARGURA} height={ALTURA} preserveAspectRatio="none" />
              </g>
              <path d={d} className="contorno-quebra" />
            </g>
          ) : (
            <path key={i} d={d} className="lugar-quebra" />
          ),
        )}
      </svg>

      <section className="bandeja-quebra" aria-label={t(TEXTOS.pecas, idioma)} data-sem-leitura>
        {bandeja.zonas.map((peca, i) =>
          peca === null ? (
            <div key={i} className="zona-quebra zona-vazia" />
          ) : (
            <div
              key={i}
              className={`zona-quebra${arrastando === peca ? ' zona-na-mao' : ''}${voltando === peca ? ' zona-voltando' : ''}`}
              onPointerDown={(e) => pegar(e, peca)}
              onPointerMove={mover}
              onPointerUp={largar}
              onPointerCancel={() => {
                arrasto.current = null;
                setArrastando(null);
              }}
              onAnimationEnd={() => setVoltando(null)}
            >
              {desenharPeca(peca, 'peca-quebra')}
            </div>
          ),
        )}
      </section>

      <p className="mensagem-sala" role="status">
        {aviso ? comIcones(aviso) : ' '}
      </p>

      {arrastando !== null && desenharPeca(arrastando, 'peca-quebra peca-flutuante-quebra', tamanhoPeca.current.escala)}

      {terminou && (
        <div className="fundo-modal">
          <div className="modal-enigma">
            <h2>{comIcones(t(TEXTOS.fim, idioma))}</h2>
            <button className="botao" onClick={jogarDeNovo}>
              {t(TEXTOS.outraVez, idioma)}
            </button>
            <button className="botao botao-secundario" onClick={aoSair}>
              {t(TEXTOS.outraImagem, idioma)}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
