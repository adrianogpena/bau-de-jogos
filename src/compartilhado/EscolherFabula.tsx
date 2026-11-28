import { BarraJogo } from './BarraJogo';
import { type Idioma, type TextoPorIdioma, t } from './idioma';
import { COLECOES, type Fabula } from './historias';
import { comIcones } from '../compartilhado/icones';

const TEXTOS = {
  voltar: { 'pt-PT': 'Voltar', 'pt-BR': 'Voltar' },
  escolha: { 'pt-PT': 'Escolhe uma história!', 'pt-BR': 'Escolha uma história!' },
  paragrafos: { 'pt-PT': 'partes', 'pt-BR': 'partes' },
} satisfies Record<string, TextoPorIdioma>;

/** Tela para escolher a história, separada por coleção (usada nos jogos de escrita e de leitura). */
export function EscolherFabula({
  idioma,
  emoji,
  instrucao,
  aoEscolher,
  aoVoltar,
}: {
  idioma: Idioma;
  emoji: string;
  instrucao: string;
  aoEscolher: (fabula: Fabula) => void;
  aoVoltar: () => void;
}) {
  return (
    <main className="tela tela-centro">
      <BarraJogo
        idioma={idioma}
        aoVoltar={aoVoltar}
        titulo={
          <>
            {comIcones(emoji)} {t(TEXTOS.escolha, idioma)}
          </>
        }
        instrucao={instrucao}
      />

      {COLECOES.map((colecao) => (
        <section key={colecao.id} className="colecao-historias">
          <h2>{comIcones(t(colecao.titulo, idioma))}</h2>
          <div className="grade-jogos">
            {colecao.historias.map((fabula) => (
              <button key={fabula.id} className="cartao-jogo cartao-historia" onClick={() => aoEscolher(fabula)}>
                <span className="emoji-grande" aria-hidden="true">
                  {comIcones(fabula.emoji)}
                </span>
                <strong>{t(fabula.titulo, idioma)}</strong>
                <small>
                  {fabula.paragrafos.length} {t(TEXTOS.paragrafos, idioma)}
                </small>
              </button>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
