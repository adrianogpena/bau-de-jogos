import { PalavrasDaPartida } from '../../compartilhado/PalavrasDaPartida';
import { BarraJogo } from '../../compartilhado/BarraJogo';
import { type CSSProperties, useEffect, useMemo, useState } from 'react';
import type { PropsJogo } from '../tipos';
import { type Idioma, type TextoPorIdioma, preencher, t } from '../../compartilhado/idioma';
import { somAcerto, somTentarDeNovo } from '../../compartilhado/som';
import { falarTexto } from '../../compartilhado/TextoNarrado';
import { cancelarFala, preCarregarFala } from '../../compartilhado/narradorAudio';
import { CENAS } from './cenas';
import type { Cena, ItemCena } from './tipos';
import { embaralhar, sortearPosicoes } from './sorteio';
import { Mudou } from './Mudou';
import { Icone, comIcones } from '../../compartilhado/icones';
import { AlternaPainel, usePainelRecolhivel } from '../../compartilhado/AlternaPainel';

const TEXTOS = {
  voltar: { 'pt-PT': 'Voltar', 'pt-BR': 'Voltar' },
  titulo: { 'pt-PT': 'Escolhe uma cena!', 'pt-BR': 'Escolha uma cena!' },
  instrucao: {
    'pt-PT': 'Lê as palavras e toca nas coisas escondidas na imagem.',
    'pt-BR': 'Leia as palavras e toque nas coisas escondidas na imagem.',
  },
  procura: { 'pt-PT': 'Procura:', 'pt-BR': 'Procure:' },
  dica: { 'pt-PT': '💡 Dica', 'pt-BR': '💡 Dica' },
  progresso: { 'pt-PT': 'Encontraste {n} de {total}', 'pt-BR': 'Você achou {n} de {total}' },
  naoEsta: {
    'pt-PT': 'Esse não é! Perdeste um coração. Continua a procurar.',
    'pt-BR': 'Esse não é! Você perdeu um coração. Continue procurando.',
  },
  vidas: { 'pt-PT': 'Corações', 'pt-BR': 'Corações' },
  perdeu: { 'pt-PT': 'Acabaram os corações! 💔', 'pt-BR': 'Acabaram os corações! 💔' },
  perdeuTexto: {
    'pt-PT': 'Não faz mal. Vamos começar do zero!',
    'pt-BR': 'Não tem problema. Vamos começar do zero!',
  },
  recomecar: { 'pt-PT': 'Começar de novo', 'pt-BR': 'Começar de novo' },
  nada: { 'pt-PT': 'Aqui não há nada. Tenta noutro sítio!', 'pt-BR': 'Aqui não tem nada. Tente em outro lugar!' },
  achou: { 'pt-PT': 'Encontraste: {palavra}! 🎉', 'pt-BR': 'Você achou: {palavra}! 🎉' },
  fim: { 'pt-PT': 'Encontraste tudo! 🎉', 'pt-BR': 'Você achou tudo! 🎉' },
  outraVez: { 'pt-PT': 'Jogar outra vez', 'pt-BR': 'Jogar de novo' },
  outraCena: { 'pt-PT': 'Escolher outra cena', 'pt-BR': 'Escolher outra cena' },
  modoLer: { 'pt-PT': 'Ler as palavras', 'pt-BR': 'Ler as palavras' },
  modoOuvir: { 'pt-PT': 'Ouvir e achar', 'pt-BR': 'Ouvir e achar' },
  instrucaoOuvir: {
    'pt-PT': 'Ouve o nome e toca na coisa escondida na imagem.',
    'pt-BR': 'Ouça o nome e toque na coisa escondida na imagem.',
  },
  ouvir: { 'pt-PT': 'Ouvir outra vez', 'pt-BR': 'Ouvir de novo' },
  modoSombra: { 'pt-PT': 'Achar pela sombra', 'pt-BR': 'Achar pela sombra' },
  modoMudou: { 'pt-PT': 'O que mudou?', 'pt-BR': 'O que mudou?' },
  instrucaoSombra: {
    'pt-PT': 'Vê a sombra e toca na coisa escondida na imagem.',
    'pt-BR': 'Veja a sombra e toque na coisa escondida na imagem.',
  },
  instrucaoMudou: {
    'pt-PT': 'Olha bem para a cena. Depois, descobre o que mudou.',
    'pt-BR': 'Olhe bem para a cena. Depois, descubra o que mudou.',
  },
  dicasUsadas: { 'pt-PT': 'Dicas usadas: {n}', 'pt-BR': 'Dicas usadas: {n}' },
} satisfies Record<string, TextoPorIdioma>;

/** Quantas palavras aparecem na lista ao mesmo tempo; ao achar uma, entra outra. */
const PALAVRAS_VISIVEIS = 3;

/** Quantos corações a criança tem; errar um objeto tira um. */
const VIDAS = 5;

const caminho = (arquivo: string) => `${import.meta.env.BASE_URL}${arquivo}`;

type ModoAchar = 'ler' | 'ouvir' | 'sombra' | 'mudou';

const MODOS: [ModoAchar, TextoPorIdioma, string][] = [
  ['ler', TEXTOS.modoLer, ''],
  ['ouvir', TEXTOS.modoOuvir, '🔊 '],
  ['sombra', TEXTOS.modoSombra, '🌑 '],
  ['mudou', TEXTOS.modoMudou, '🔍 '],
];

const INSTRUCOES: Record<ModoAchar, TextoPorIdioma> = {
  ler: TEXTOS.instrucao,
  ouvir: TEXTOS.instrucaoOuvir,
  sombra: TEXTOS.instrucaoSombra,
  mudou: TEXTOS.instrucaoMudou,
};

/** Jogo de achar itens escondidos em cenas. As cenas ficam em `cenas/`. */
export function Achar({ idioma, aoVoltar }: PropsJogo) {
  const [cena, setCena] = useState<Cena | null>(null);
  const [modo, setModo] = useState<ModoAchar>('ler');

  if (cena && modo === 'mudou') return <Mudou key={cena.id} cena={cena} idioma={idioma} aoSair={() => setCena(null)} />;
  if (cena) return <CenaJogavel key={cena.id} cena={cena} idioma={idioma} modo={modo} aoSair={() => setCena(null)} />;

  return (
    <main className="tela tela-centro">
      <BarraJogo
        idioma={idioma}
        aoVoltar={aoVoltar}
        titulo={
          <>
            <Icone id="menu/jogo-achar" /> {t(TEXTOS.titulo, idioma)}
          </>
        }
      />
      <div className="barra-modos">
        {MODOS.map(([id, texto, icone]) => (
          <button key={id} className={`botao ${modo === id ? '' : 'botao-secundario'}`} aria-pressed={modo === id} onClick={() => setModo(id)}>
            {icone}{t(texto, idioma)}
          </button>
        ))}
      </div>
      <p className="instrucao">{t(INSTRUCOES[modo], idioma)}</p>
      <div className="grade-jogos">
        {CENAS.map((c) => (
          <button key={c.id} className="cartao-jogo cartao-historia" onClick={() => setCena(c)}>
            <span className="emoji-grande" aria-hidden="true">
              {comIcones(c.emoji)}
            </span>
            <strong>{t(c.titulo, idioma)}</strong>
            <small>{t(c.resumo, idioma)}</small>
          </button>
        ))}
      </div>
    </main>
  );
}

function CenaJogavel({ cena, idioma, modo, aoSair }: { cena: Cena; idioma: Idioma; modo: ModoAchar; aoSair: () => void }) {
  const ouvindo = modo === 'ouvir';
  const sombra = modo === 'sombra';
  const [rodada, setRodada] = useState(0);
  const [painelRecolhido, alternarPainel] = usePainelRecolhivel('achar');
  const [achados, setAchados] = useState<string[]>([]);
  const [dica, setDica] = useState<string | null>(null);
  const [dicas, setDicas] = useState(0);
  const [aviso, setAviso] = useState<string | null>(null);
  const [vidas, setVidas] = useState(VIDAS);
  /** Posição do coração que acabou de quebrar (animação), ou null. */
  const [quebrando, setQuebrando] = useState<number | null>(null);

  // Itens procurados nesta rodada (sorteados de novo a cada "jogar de novo").
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const sorteio = useMemo(() => {
    const ordem = embaralhar(cena.itens);
    const alvos = ordem.slice(0, cena.alvos);
    const total = cena.itensPorRodada ?? cena.itens.length;
    const naCena = ordem.slice(0, Math.max(total, cena.alvos));
    return { alvos, postos: sortearPosicoes(naCena, alvos, cena.areaLivre) };
  }, [cena, rodada]);
  const { alvos, postos } = sorteio;
  // Só as próximas palavras ainda não achadas aparecem na lista.
  const visiveis = alvos.filter((a) => !achados.includes(a.id)).slice(0, ouvindo ? 1 : PALAVRAS_VISIVEIS);
  const idsAlvo = visiveis.map((a) => a.id);
  const terminou = alvos.every((a) => achados.includes(a.id));
  const perdeu = vidas <= 0 && !terminou;

  // ouvindo: o narrador diz o item procurado quando ele muda
  const procurado = ouvindo && !perdeu ? (visiveis[0] ?? null) : null;
  useEffect(() => {
    if (!procurado) return;
    const espera = window.setTimeout(() => falarTexto(t(procurado.palavra, idioma), idioma), achados.length === 0 ? 200 : 900);
    return () => window.clearTimeout(espera);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [procurado?.id, rodada, idioma]);
  useEffect(() => () => cancelarFala(), []);
  useEffect(() => {
    if (!ouvindo) for (const a of alvos) preCarregarFala(t(a.palavra, idioma), idioma);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alvos, idioma]);

  function tocarItem(item: ItemCena) {
    if (achados.includes(item.id)) return;
    if (idsAlvo.includes(item.id)) {
      setAchados((a) => [...a, item.id]);
      if (dica === item.id) setDica(null);
      setAviso(preencher(t(TEXTOS.achou, idioma), { palavra: t(item.palavra, idioma) }));
      somAcerto();
      if (!ouvindo) window.setTimeout(() => falarTexto(t(item.palavra, idioma), idioma), 350);
    } else {
      setQuebrando(vidas - 1);
      setVidas((v) => Math.max(0, v - 1));
      setAviso(t(TEXTOS.naoEsta, idioma));
      somTentarDeNovo();
    }
  }

  function tocarFundo() {
    setAviso(t(TEXTOS.nada, idioma));
    somTentarDeNovo();
  }

  function pedirDica() {
    if (visiveis.length === 0) return;
    setDica(visiveis[Math.floor(Math.random() * visiveis.length)].id);
    setDicas((d) => d + 1);
  }

  function jogarDeNovo() {
    setAchados([]);
    setDica(null);
    setDicas(0);
    setAviso(null);
    setVidas(VIDAS);
    setQuebrando(null);
    setRodada((r) => r + 1);
  }

  const estiloCena: CSSProperties = {
    background: cena.fundo ? `center / cover url(${caminho(cena.fundo)}), ${cena.fundoCss}` : cena.fundoCss,
  };

  return (
    <main className={`tela tela-achar${painelRecolhido ? ' painel-recolhido' : ''}`}>
      <header className="barra-sala">
        <button className="botao botao-secundario" onClick={aoSair}>
          ← {t(TEXTOS.voltar, idioma)}
        </button>
        <span className="progresso-achar">
          {preencher(t(TEXTOS.progresso, idioma), { n: achados.length, total: alvos.length })}
        </span>
        <span className="vidas-achar" role="img" aria-label={`${t(TEXTOS.vidas, idioma)}: ${vidas}`}>
          {Array.from({ length: VIDAS }, (_, i) => (
            <span key={i} className="coracao">
              {i < vidas ? <Icone id="interface/coracao" /> : <span className="coracao-vazio"><Icone id="interface/coracao-vazio" /></span>}
              {quebrando === i && i >= vidas && (
                <>
                  <span className="metade metade-esq" aria-hidden="true">
                    <Icone id="interface/coracao" />
                  </span>
                  <span
                    className="metade metade-dir"
                    aria-hidden="true"
                    onAnimationEnd={() => setQuebrando(null)}
                  >
                    <Icone id="interface/coracao" />
                  </span>
                </>
              )}
            </span>
          ))}
        </span>
        <button className="botao botao-secundario" onClick={pedirDica} disabled={terminou || perdeu}>
          {comIcones(t(TEXTOS.dica, idioma))}
        </button>
      </header>

      <section className="lista-achar" aria-label={t(TEXTOS.procura, idioma)}>
        <AlternaPainel
          recolhido={painelRecolhido}
          aoAlternar={alternarPainel}
          icone="🔍"
          resumo={`${achados.length}/${alvos.length}`}
          rotulo={t(TEXTOS.procura, idioma)}
        />
        <b>{t(TEXTOS.procura, idioma)}</b>
        {ouvindo && procurado && (
          <button className="botao" onClick={() => falarTexto(t(procurado.palavra, idioma), idioma)}>
            🔊 {t(TEXTOS.ouvir, idioma)}
          </button>
        )}
        {sombra && visiveis.map((a) => (
          <span key={a.id} className="palavra-achar sombra-achar" role="img" aria-label={t(TEXTOS.modoSombra, idioma)}>
            <img src={caminho(a.imagem)} alt="" draggable={false} />
          </span>
        ))}
        {!ouvindo && !sombra && visiveis.map((a) => (
          <span key={a.id} className="palavra-achar">
            {t(a.palavra, idioma)}
          </span>
        ))}
      </section>

      <div className="cena cena-achar" style={estiloCena} onClick={tocarFundo} data-sem-leitura>
        {[...postos]
          .sort((a, b) => a.pos.camada - b.pos.camada || a.pos.y - b.pos.y)
          .map(({ item, pos }) => {
            const achado = achados.includes(item.id);
            const estilo = {
              left: `${pos.x}%`,
              top: `${pos.y}%`,
              '--largura': `${item.largura}%`,
              zIndex: pos.camada,
              '--giro': `${pos.giro}deg`,
              transform: `translate(-50%, -50%) rotate(${pos.giro}deg)`,
            } as CSSProperties;
            return (
              <button
                key={item.id}
                className={`item-achar${achado ? ' item-achado' : ''}${dica === item.id ? ' item-dica' : ''}`}
                style={estilo}
                onClick={(e) => {
                  e.stopPropagation();
                  tocarItem(item);
                }}
                aria-label={t(item.palavra, idioma)}
              >
                <img src={caminho(item.imagem)} alt="" draggable={false} />
                {achado && <span className="rotulo-achado">{t(item.palavra, idioma)}</span>}
              </button>
            );
          })}
      </div>

      <p className={`mensagem-sala${aviso ? '' : ' mensagem-vazia'}`} role="status">
        {aviso ? comIcones(aviso) : ' '}
      </p>

      {perdeu && (
        <div className="fundo-modal">
          <div className="modal-enigma">
            <h2>{comIcones(t(TEXTOS.perdeu, idioma))}</h2>
            <p>{t(TEXTOS.perdeuTexto, idioma)}</p>
            <button className="botao" onClick={jogarDeNovo}>
              {t(TEXTOS.recomecar, idioma)}
            </button>
            <button className="botao botao-secundario" onClick={aoSair}>
              {t(TEXTOS.outraCena, idioma)}
            </button>
          </div>
        </div>
      )}

      {terminou && (
        <div className="fundo-modal">
          <div className="modal-enigma">
            <h2>{comIcones(t(TEXTOS.fim, idioma))}</h2>
            <PalavrasDaPartida
              idioma={idioma}
              palavras={alvos.map((a) => ({ chave: a.id, imagem: caminho(a.imagem), texto: t(a.palavra, idioma) }))}
            />
            {dicas > 0 && <p>{preencher(t(TEXTOS.dicasUsadas, idioma), { n: dicas })}</p>}
            <button className="botao" onClick={jogarDeNovo}>
              {t(TEXTOS.outraVez, idioma)}
            </button>
            <button className="botao botao-secundario" onClick={aoSair}>
              {t(TEXTOS.outraCena, idioma)}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
