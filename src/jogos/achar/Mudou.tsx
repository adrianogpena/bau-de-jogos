import { type CSSProperties, useEffect, useMemo, useState } from 'react';
import { type Idioma, type TextoPorIdioma, preencher, t } from '../../compartilhado/idioma';
import { somAcerto, somTentarDeNovo } from '../../compartilhado/som';
import { Icone, comIcones } from '../../compartilhado/icones';
import type { Cena } from './tipos';
import { type ItemPosto, embaralhar, lugarLivre, sortearPosicoes } from './sorteio';

const TEXTOS = {
  voltar: { 'pt-PT': 'Voltar', 'pt-BR': 'Voltar' },
  olhar: { 'pt-PT': 'Olha bem para a cena!', 'pt-BR': 'Olhe bem para a cena!' },
  jaOlhei: { 'pt-PT': 'Já olhei!', 'pt-BR': 'Já olhei!' },
  tapando: { 'pt-PT': 'Será que mudou alguma coisa?', 'pt-BR': 'Será que mudou alguma coisa?' },
  procura: { 'pt-PT': 'Toca no que mudou.', 'pt-BR': 'Toque no que mudou.' },
  progresso: { 'pt-PT': 'Encontraste {n} de {total}', 'pt-BR': 'Você achou {n} de {total}' },
  mudou: { 'pt-PT': 'Isso mudou! 🎉', 'pt-BR': 'Isso mudou! 🎉' },
  naoMudou: {
    'pt-PT': 'Esse não mudou! Perdeste um coração. Continua a procurar.',
    'pt-BR': 'Esse não mudou! Você perdeu um coração. Continue procurando.',
  },
  vidas: { 'pt-PT': 'Corações', 'pt-BR': 'Corações' },
  perdeu: { 'pt-PT': 'Acabaram os corações! 💔', 'pt-BR': 'Acabaram os corações! 💔' },
  perdeuTexto: {
    'pt-PT': 'Não faz mal. Vamos começar do zero!',
    'pt-BR': 'Não tem problema. Vamos começar do zero!',
  },
  recomecar: { 'pt-PT': 'Começar de novo', 'pt-BR': 'Começar de novo' },
  fim: { 'pt-PT': 'Encontraste tudo! 🎉', 'pt-BR': 'Você achou tudo! 🎉' },
  outraVez: { 'pt-PT': 'Jogar outra vez', 'pt-BR': 'Jogar de novo' },
  outraCena: { 'pt-PT': 'Escolher outra cena', 'pt-BR': 'Escolher outra cena' },
  sumiu: { 'pt-PT': 'Aqui havia uma coisa', 'pt-BR': 'Aqui tinha uma coisa' },
} satisfies Record<string, TextoPorIdioma>;

const VIDAS = 5;
/** Segundos da contagem regressiva com a cena tapada, entre o "antes" e o "depois". */
const SEGUNDOS_TAPADA = 5;

const caminho = (arquivo: string) => `${import.meta.env.BASE_URL}${arquivo}`;

/** Sorteia a cena de antes e a de depois, com um item sumido, um que mudou de lugar e um que apareceu. */
function sortearMudancas(cena: Cena) {
  const ordem = embaralhar(cena.itens);
  const total = Math.max(cena.itensPorRodada ?? cena.itens.length, 3);
  const naCena = ordem.slice(0, total);
  const extras = ordem.slice(total);
  const antes = sortearPosicoes(naCena, [], cena.areaLivre);

  const candidatos = embaralhar(antes);
  const sumido = candidatos.pop()!;
  const depois = antes.filter((p) => p !== sumido);

  let movido: ItemPosto | null = null;
  let movidoPara: ItemPosto | null = null;
  for (const c of candidatos) {
    const outros = depois.filter((p) => p !== c);
    const longe = c.item.posicoes.filter((p) => Math.hypot(p.x - c.pos.x, p.y - c.pos.y) > 12);
    const novo = lugarLivre({ ...c.item, posicoes: longe }, outros);
    if (novo) {
      movido = c;
      movidoPara = { item: c.item, pos: novo };
      break;
    }
  }

  const resultado = depois.map((p) => (p === movido ? movidoPara! : p));
  const mudancas: string[] = [sumido.item.id];
  if (movido) mudancas.push(movido.item.id);
  for (const extra of embaralhar(extras)) {
    const pos = lugarLivre(extra, resultado, cena.areaLivre);
    if (pos) {
      resultado.push({ item: extra, pos });
      mudancas.push(extra.id);
      break;
    }
  }
  return { antes, depois: resultado, sumido, mudancas };
}

/** "O que mudou?": a cena aparece, fica tapada um instante e volta com coisas diferentes. */
export function Mudou({ cena, idioma, aoSair }: { cena: Cena; idioma: Idioma; aoSair: () => void }) {
  const [rodada, setRodada] = useState(0);
  const [fase, setFase] = useState<'olhar' | 'tapada' | 'achar'>('olhar');
  const [achados, setAchados] = useState<string[]>([]);
  const [aviso, setAviso] = useState<string | null>(null);
  const [vidas, setVidas] = useState(VIDAS);
  const [contagem, setContagem] = useState(SEGUNDOS_TAPADA);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const sorteio = useMemo(() => sortearMudancas(cena), [cena, rodada]);
  const { antes, depois, sumido, mudancas } = sorteio;
  const terminou = mudancas.every((id) => achados.includes(id));
  const perdeu = vidas <= 0 && !terminou;

  useEffect(() => {
    if (fase !== 'tapada') return;
    if (contagem <= 0) {
      setFase('achar');
      return;
    }
    const espera = window.setTimeout(() => setContagem((c) => c - 1), 1000);
    return () => window.clearTimeout(espera);
  }, [fase, contagem]);

  function tocar(id: string) {
    if (fase !== 'achar' || achados.includes(id)) return;
    if (mudancas.includes(id)) {
      setAchados((a) => [...a, id]);
      setAviso(t(TEXTOS.mudou, idioma));
      somAcerto();
    } else {
      setVidas((v) => Math.max(0, v - 1));
      setAviso(t(TEXTOS.naoMudou, idioma));
      somTentarDeNovo();
    }
  }

  function jogarDeNovo() {
    setAchados([]);
    setAviso(null);
    setVidas(VIDAS);
    setFase('olhar');
    setRodada((r) => r + 1);
  }

  const estiloCena: CSSProperties = {
    background: cena.fundo ? `center / cover url(${caminho(cena.fundo)}), ${cena.fundoCss}` : cena.fundoCss,
  };
  const postos = fase === 'olhar' ? antes : depois;
  const achouSumido = achados.includes(sumido.item.id);

  return (
    <main className="tela tela-achar">
      <header className="barra-sala">
        <button className="botao botao-secundario" onClick={aoSair}>
          ← {t(TEXTOS.voltar, idioma)}
        </button>
        <span className="progresso-achar">
          {preencher(t(TEXTOS.progresso, idioma), { n: achados.length, total: mudancas.length })}
        </span>
        <span className="vidas-achar" role="img" aria-label={`${t(TEXTOS.vidas, idioma)}: ${vidas}`}>
          {Array.from({ length: VIDAS }, (_, i) => (
            <span key={i} className="coracao">
              {i < vidas ? <Icone id="interface/coracao" /> : <span className="coracao-vazio"><Icone id="interface/coracao-vazio" /></span>}
            </span>
          ))}
        </span>
      </header>

      <section className="lista-achar" aria-live="polite">
        <b>{t(fase === 'olhar' ? TEXTOS.olhar : fase === 'tapada' ? TEXTOS.tapando : TEXTOS.procura, idioma)}</b>
        {fase === 'olhar' && (
          <button className="botao" onClick={() => { setContagem(SEGUNDOS_TAPADA); setFase('tapada'); }}>
            {t(TEXTOS.jaOlhei, idioma)}
          </button>
        )}
      </section>

      <div className="cena cena-achar" style={estiloCena} data-sem-leitura>
        {fase !== 'tapada' &&
          [...postos]
            .sort((a, b) => a.pos.camada - b.pos.camada || a.pos.y - b.pos.y)
            .map(({ item, pos }) => (
              <button
                key={item.id}
                className={`item-achar${achados.includes(item.id) ? ' item-achado' : ''}`}
                style={
                  {
                    left: `${pos.x}%`,
                    top: `${pos.y}%`,
                    '--largura': `${item.largura}%`,
                    zIndex: pos.camada,
                    transform: `translate(-50%, -50%) rotate(${pos.giro}deg)`,
                  } as CSSProperties
                }
                onClick={() => tocar(item.id)}
                aria-label={t(item.palavra, idioma)}
                disabled={fase === 'olhar'}
              >
                <img src={caminho(item.imagem)} alt="" draggable={false} />
              </button>
            ))}
        {fase === 'achar' && (
          <button
            className={`item-achar marca-mudou${achouSumido ? ' item-achado' : ''}`}
            style={
              {
                left: `${sumido.pos.x}%`,
                top: `${sumido.pos.y}%`,
                '--largura': `${sumido.item.largura}%`,
                zIndex: 50,
                transform: 'translate(-50%, -50%)',
              } as CSSProperties
            }
            onClick={() => tocar(sumido.item.id)}
            aria-label={t(TEXTOS.sumiu, idioma)}
          >
            {achouSumido ? <img src={caminho(sumido.item.imagem)} alt="" draggable={false} /> : <span aria-hidden="true">?</span>}
          </button>
        )}
        {fase === 'tapada' && (
          <div className="cena-tapada" aria-hidden="true">
            {contagem}
          </div>
        )}
      </div>

      <p className="mensagem-sala" role="status">
        {aviso ? comIcones(aviso) : ' '}
      </p>

      {(perdeu || terminou) && (
        <div className="fundo-modal">
          <div className="modal-enigma">
            <h2>{comIcones(t(perdeu ? TEXTOS.perdeu : TEXTOS.fim, idioma))}</h2>
            {perdeu && <p>{t(TEXTOS.perdeuTexto, idioma)}</p>}
            <button className="botao" onClick={jogarDeNovo}>
              {t(perdeu ? TEXTOS.recomecar : TEXTOS.outraVez, idioma)}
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
