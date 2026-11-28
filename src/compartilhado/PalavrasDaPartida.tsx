import type { Idioma } from './idioma';
import { falarTexto } from './TextoNarrado';

export interface PalavraDaPartida {
  chave: string;
  /** Endereço completo da imagem. */
  imagem: string;
  texto: string;
}

/** Palavras da partida com a imagem, no ecrã final: tocar numa palavra a lê em voz alta. */
export function PalavrasDaPartida({ palavras, idioma }: { palavras: PalavraDaPartida[]; idioma: Idioma }) {
  return (
    <ul className="palavras-partida" lang={idioma}>
      {palavras.map((p) => (
        <li key={p.chave}>
          <button className="palavra-partida" onClick={() => falarTexto(p.texto, idioma)} aria-label={p.texto}>
            <img src={p.imagem} alt="" draggable={false} />
            <span>{p.texto}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
