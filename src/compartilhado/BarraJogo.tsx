import type { ReactNode } from 'react';
import { type Idioma, t } from './idioma';

const VOLTAR = { 'pt-PT': 'Voltar', 'pt-BR': 'Voltar' };

/**
 * Barra de topo igual em todos os jogos: voltar, título e (à direita) progresso ou ações.
 * A instrução, quando existe, vem logo abaixo em destaque; tocar nela a narra (leitura global).
 */
export function BarraJogo({
  idioma,
  aoVoltar,
  titulo,
  instrucao,
  direita,
}: {
  idioma: Idioma;
  aoVoltar: () => void;
  titulo?: ReactNode;
  instrucao?: string;
  /** Progresso (ex.: "3 / 10"), estrelas ou botões de ação. */
  direita?: ReactNode;
}) {
  return (
    <>
      <header className="barra-jogo">
        <button className="botao botao-secundario" onClick={aoVoltar}>
          ← {t(VOLTAR, idioma)}
        </button>
        {titulo ? <h1 className="barra-titulo">{titulo}</h1> : <span className="barra-titulo" />}
        {direita ? <div className="barra-direita">{direita}</div> : <span className="barra-direita" />}
      </header>
      {instrucao ? <p className="instrucao">{instrucao}</p> : null}
    </>
  );
}
