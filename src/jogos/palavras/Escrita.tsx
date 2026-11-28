import { BarraJogo } from '../../compartilhado/BarraJogo';
import { useMemo, useState } from 'react';
import type { PropsJogo } from '../tipos';
import { type TextoPorIdioma, preencher, t } from '../../compartilhado/idioma';
import { caminhoImagem, normalizar, palavraDe } from '../../compartilhado/palavras';
import { type Fabula, paragrafoCompleto, segmentosDoParagrafo } from '../../compartilhado/historias';
import { TextoNarrado } from '../../compartilhado/TextoNarrado';
import { PalavrasDaPartida } from '../../compartilhado/PalavrasDaPartida';
import { somAcerto, somTentarDeNovo } from '../../compartilhado/som';
import { Icone, comIcones } from '../../compartilhado/icones';

const TEXTOS = {
  instrucao: {
    'pt-PT': 'Que palavra falta? Escreve o que vês na imagem.',
    'pt-BR': 'Que palavra está faltando? Escreva o que você vê na imagem.',
  },
  placeholder: { 'pt-PT': 'Escreve aqui', 'pt-BR': 'Escreva aqui' },
  verificar: { 'pt-PT': 'Verificar', 'pt-BR': 'Verificar' },
  proxima: { 'pt-PT': 'Continuar', 'pt-BR': 'Continuar' },
  voltar: { 'pt-PT': 'Voltar', 'pt-BR': 'Voltar' },
  outraHistoria: { 'pt-PT': 'Escolher outra história', 'pt-BR': 'Escolher outra história' },
  jogarDeNovo: { 'pt-PT': 'Jogar outra vez', 'pt-BR': 'Jogar de novo' },
  muitoBem: { 'pt-PT': 'Muito bem! 🎉', 'pt-BR': 'Muito bem! 🎉' },
  quase: { 'pt-PT': 'Quase! Tenta outra vez.', 'pt-BR': 'Quase! Tente de novo.' },
  ajuda: { 'pt-PT': 'Ajuda: mostrar uma letra', 'pt-BR': 'Ajuda: mostrar uma letra' },
  fim: { 'pt-PT': 'Acabaste a história! 🏆', 'pt-BR': 'Você terminou a história! 🏆' },
  mudar: { 'pt-PT': 'Mudar o jogo', 'pt-BR': 'Mudar o jogo' },
  instrucaoBuraco: {
    'pt-PT': 'Que letra falta? Toca na letra certa.',
    'pt-BR': 'Que letra está faltando? Toque na letra certa.',
  },
  instrucaoOrdem: {
    'pt-PT': 'Toca nas letras, uma a uma, para formar a palavra.',
    'pt-BR': 'Toque nas letras, uma por uma, para formar a palavra.',
  },
  historiaToda: { 'pt-PT': 'Aqui está a história toda:', 'pt-BR': 'Aqui está a história inteira:' },
} satisfies Record<string, TextoPorIdioma>;

/**
 * Acertou sem os acentos: o elogio e a escrita certa num texto só, para o narrador ter um áudio da frase inteira
 * (`{escrita}` é cada palavra de PALAVRAS: ver nomesParaPreencher em scripts/frases-narradas.mjs).
 */
const MUITO_BEM_ESCREVE_SE: TextoPorIdioma = {
  'pt-PT': 'Muito bem! 🎉 Escreve-se: {escrita}',
  'pt-BR': 'Muito bem! 🎉 Escreve-se assim: {escrita}',
};

export type Nivel = 'buraco' | 'ordem' | 'intrusas' | 'teclado';

export const NIVEIS: { id: Nivel; emoji: string; nome: TextoPorIdioma; resumo: TextoPorIdioma }[] = [
  {
    id: 'buraco',
    emoji: '🕳️',
    nome: { 'pt-PT': 'Letra que falta', 'pt-BR': 'Letra que falta' },
    resumo: { 'pt-PT': 'Falta só uma letra.', 'pt-BR': 'Falta só uma letra.' },
  },
  {
    id: 'ordem',
    emoji: '🔤',
    nome: { 'pt-PT': 'Letras na ordem', 'pt-BR': 'Letras na ordem' },
    resumo: { 'pt-PT': 'Põe as letras na ordem.', 'pt-BR': 'Ponha as letras na ordem.' },
  },
  {
    id: 'intrusas',
    emoji: '🕵️',
    nome: { 'pt-PT': 'Letras intrusas', 'pt-BR': 'Letras intrusas' },
    resumo: { 'pt-PT': 'Há letras a mais. Cuidado!', 'pt-BR': 'Tem letras a mais. Cuidado!' },
  },
  {
    id: 'teclado',
    emoji: '⌨️',
    nome: { 'pt-PT': 'Escrever tudo', 'pt-BR': 'Escrever tudo' },
    resumo: { 'pt-PT': 'Escreve com o teclado.', 'pt-BR': 'Escreva com o teclado.' },
  },
];

const ALFABETO = [...'abcdefghijlmnopqrstuvxz'];

/** Letras que a criança confunde com cada uma (som ou forma); a letra certa pode ser acentuada. */
const PARECIDAS: Record<string, string> = {
  t: 'd', d: 't', p: 'b', b: 'p', m: 'n', n: 'm', c: 's', s: 'c', f: 'v', v: 'f', g: 'j', j: 'g', q: 'g', z: 's', r: 'l', l: 'r',
  a: 'o', o: 'a', e: 'i', i: 'e', u: 'o', ã: 'a', á: 'a', â: 'a', é: 'e', ê: 'e', í: 'i', ó: 'o', ô: 'o', ú: 'u', ç: 'c', õ: 'o',
};

function embaralhar<T>(lista: T[]): T[] {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

/** Letras fora da palavra (sem repetir), das mais parecidas com as dela às sorteadas. */
function intrusas(letras: string[], quantas: number): string[] {
  const dela = new Set(letras);
  const preferidas = embaralhar(letras.map((l) => PARECIDAS[l]).filter((l): l is string => !!l));
  const outras = embaralhar(ALFABETO);
  const achadas: string[] = [];
  for (const l of [...preferidas, ...outras]) {
    if (achadas.length >= quantas) break;
    if (!dela.has(l) && !achadas.includes(l)) achadas.push(l);
  }
  return achadas;
}

interface Bandeja {
  /** letras da bandeja, na ordem sorteada */
  letras: string[];
  /** posição do buraco (nível "letra que falta") */
  buraco: number;
}

function montarBandeja(certa: string, nivel: Nivel): Bandeja {
  const letras = [...certa];
  if (nivel === 'buraco') {
    const buraco = Math.floor(Math.random() * letras.length);
    return { letras: embaralhar([letras[buraco], ...intrusas([letras[buraco]], 2)]), buraco };
  }
  const todas = nivel === 'intrusas' ? [...letras, ...intrusas(letras, letras.length <= 4 ? 2 : 3)] : letras;
  let sorteadas = embaralhar(todas);
  for (let i = 0; i < 5 && nivel === 'ordem' && sorteadas.join('') === certa && new Set(letras).size > 1; i++) {
    sorteadas = embaralhar(todas);
  }
  return { letras: sorteadas, buraco: -1 };
}

/** Escrever palavras: em cada parte da fábula, a criança escreve (ou monta) a palavra da imagem. */
export function EscritaFabula({
  fabula,
  nivel,
  idioma,
  aoVoltar,
  aoMudar,
}: PropsJogo & { fabula: Fabula; nivel: Nivel; aoMudar: () => void }) {
  const [indice, setIndice] = useState(0);
  const [resposta, setResposta] = useState('');
  const [estado, setEstado] = useState<'digitando' | 'errou' | 'acertou'>('digitando');
  const [acertos, setAcertos] = useState(0);
  // quantas letras a lâmpada já mostrou na palavra atual
  const [dicas, setDicas] = useState(0);
  const [usouAjuda, setUsouAjuda] = useState(false);

  const rodada = fabula.rodadas[indice];
  const paragrafo = rodada?.paragrafo;
  const segmentos = useMemo(() => (paragrafo ? segmentosDoParagrafo(paragrafo, idioma) : null), [paragrafo, idioma]);
  const certa = rodada ? palavraDe(rodada.palavra, idioma) : '';
  const letras = useMemo(() => [...certa], [certa]);
  const bandeja = useMemo(() => montarBandeja(certa, nivel), [certa, nivel]);
  const porToque = nivel !== 'teclado';
  // posições da bandeja já tocadas, na ordem (níveis "na ordem" e "intrusas")
  const [postas, setPostas] = useState<number[]>([]);

  function verificar() {
    if (!resposta.trim()) return;
    // aceita sem acentos, mas mostra a escrita correta
    if (normalizar(resposta) === normalizar(certa)) {
      somAcerto();
      setEstado('acertou');
      // estrela só quando acerta sem a ajuda da lâmpada
      if (!usouAjuda) setAcertos((n) => n + 1);
    } else {
      somTentarDeNovo();
      setEstado('errou');
    }
  }

  function acertar() {
    somAcerto();
    setEstado('acertou');
    if (!usouAjuda) setAcertos((n) => n + 1);
  }

  function tocarLetra(posicao: number) {
    if (estado === 'acertou') return;
    const letra = bandeja.letras[posicao];
    const esperada = nivel === 'buraco' ? letras[bandeja.buraco] : letras[postas.length];
    if (letra !== esperada) {
      somTentarDeNovo();
      setEstado('errou');
      return;
    }
    setEstado('digitando');
    if (nivel === 'buraco') {
      acertar();
      return;
    }
    const novas = [...postas, posicao];
    setPostas(novas);
    if (novas.length === letras.length) acertar();
  }

  function mostrarLetra() {
    setDicas((n) => Math.min(n + 1, letras.length));
    setUsouAjuda(true);
  }

  function proxima() {
    setIndice((i) => i + 1);
    setPostas([]);
    setResposta('');
    setEstado('digitando');
    setDicas(0);
    setUsouAjuda(false);
  }

  function reiniciar() {
    setIndice(0);
    setPostas([]);
    setResposta('');
    setEstado('digitando');
    setAcertos(0);
    setDicas(0);
    setUsouAjuda(false);
  }

  if (!rodada || !paragrafo || !segmentos) {
    return (
      <main className="tela tela-centro">
        <h1>{comIcones(t(TEXTOS.fim, idioma))}</h1>
        <p className="texto-grande">
          <Icone id="interface/estrela" /> {acertos} / {fabula.rodadas.length}
        </p>
        <PalavrasDaPartida
          idioma={idioma}
          palavras={fabula.rodadas.map((r, i) => ({
            chave: `${i}`,
            imagem: caminhoImagem(r.palavra.imagem),
            texto: palavraDe(r.palavra, idioma),
          }))}
        />
        <p>{t(TEXTOS.historiaToda, idioma)}</p>
        <TextoNarrado
          className="texto-historia"
          idioma={idioma}
          texto={fabula.paragrafos.map((p) => paragrafoCompleto(p, idioma)).join('\n')}
        />
        <div className="acoes">
          <button className="botao" onClick={reiniciar}>
            {t(TEXTOS.jogarDeNovo, idioma)}
          </button>
          <button className="botao botao-secundario" onClick={aoVoltar}>
            {t(TEXTOS.outraHistoria, idioma)}
          </button>
        </div>
      </main>
    );
  }

  const acertou = estado === 'acertou';

  return (
    <main className="tela tela-centro">
      <BarraJogo
        idioma={idioma}
        aoVoltar={aoVoltar}
        titulo={
          <>
            {comIcones(fabula.emoji)} {t(fabula.titulo, idioma)}
          </>
        }
        direita={
          <span className="progresso">
            {indice + 1} / {fabula.rodadas.length}
          </span>
        }
      />

      {acertou && rodada.ultima ? (
        // depois de acertar, o parágrafo completo aparece; a criança toca nele para ouvir
        <TextoNarrado
          key={indice}
          className="texto-historia"
          idioma={idioma}
          texto={paragrafoCompleto(paragrafo, idioma)}
          destacar={certa}
        />
      ) : (
        // sem leitura até a criança acertar a palavra; depois pode ouvir quantas vezes quiser
        <p className="texto-historia" lang={idioma} data-sem-leitura>
          {segmentos.map((segmento, i) => {
            if (segmento.tipo === 'texto') return segmento.texto;
            // palavras já acertadas aparecem escritas; a atual e as próximas ficam em branco
            if (segmento.posicao < rodada.alvo) return segmento.texto;
            if (segmento.posicao === rodada.alvo && acertou) {
              return (
                <span key={i} className="palavra-destacada">
                  {segmento.texto}
                </span>
              );
            }
            const atual = segmento.posicao === rodada.alvo;
            const letrasDela = atual ? letras : [...segmento.texto];
            return (
              <span key={i} className="lacuna" aria-label={t(TEXTOS.instrucao, idioma)}>
                {letrasDela.map((letra, j) => (atual && j < dicas ? letra : '_')).join(' ')}
              </span>
            );
          })}
        </p>
      )}

      <img
        className={`imagem-jogo ${acertou ? 'imagem-acerto' : ''}`}
        src={caminhoImagem(rodada.palavra.imagem)}
        alt=""
        draggable={false}
      />

      {!acertou && (
        <p>
          {t(nivel === 'buraco' ? TEXTOS.instrucaoBuraco : porToque ? TEXTOS.instrucaoOrdem : TEXTOS.instrucao, idioma)}
        </p>
      )}
      {/* um traço por letra, como na forca; a lâmpada mostra as letras aos poucos */}
      <div className="letras-palavra" lang={idioma} aria-label={`${letras.length}`}>
        {letras.map((letra, i) => {
          const mostra =
            acertou ||
            (nivel === 'buraco' ? i !== bandeja.buraco : nivel === 'teclado' ? i < dicas : i < postas.length);
          return (
            <span key={i} className="letra-palavra">
              {mostra ? letra : ''}
            </span>
          );
        })}
        {!acertou && !porToque && (
          <button
            type="button"
            className="botao-lampada"
            onClick={mostrarLetra}
            disabled={dicas >= letras.length}
            aria-label={t(TEXTOS.ajuda, idioma)}
          >
            <Icone id="interface/lampada-dica" />
          </button>
        )}
      </div>

      {!acertou && porToque && (
        <div className="letras-palavra letras-bandeja" lang={idioma}>
          {bandeja.letras.map((letra, i) => (
            <button
              key={i}
              type="button"
              className="botao letra-botao"
              disabled={postas.includes(i)}
              onClick={() => tocarLetra(i)}
            >
              {letra}
            </button>
          ))}
        </div>
      )}

      <form
        className="formulario-resposta"
        onSubmit={(e) => {
          e.preventDefault();
          if (acertou) proxima();
          else verificar();
        }}
      >
        {!acertou && !porToque && (
          <input
            className="campo-resposta"
            value={resposta}
            onChange={(e) => {
              setResposta(e.target.value);
              if (estado === 'errou') setEstado('digitando');
            }}
            placeholder={t(TEXTOS.placeholder, idioma)}
            autoCapitalize="none"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            lang={idioma}
            aria-label={t(TEXTOS.instrucao, idioma)}
          />
        )}

        {acertou && (
          <p className="mensagem mensagem-acerto">
            {comIcones(
              !porToque && resposta.trim().toLocaleLowerCase('pt') !== certa
                ? preencher(t(MUITO_BEM_ESCREVE_SE, idioma), { escrita: certa })
                : t(TEXTOS.muitoBem, idioma),
            )}
          </p>
        )}
        {estado === 'errou' && <p className="mensagem">{t(TEXTOS.quase, idioma)}</p>}

        <div className="acoes">
          {(acertou || !porToque) && (
            <button type="submit" className="botao">
              {acertou ? `${t(TEXTOS.proxima, idioma)} →` : t(TEXTOS.verificar, idioma)}
            </button>
          )}
          <button type="button" className="botao botao-secundario" onClick={aoMudar}>
            {t(TEXTOS.mudar, idioma)}
          </button>
        </div>
      </form>
    </main>
  );
}
