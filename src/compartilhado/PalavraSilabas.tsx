import { useEffect, useRef, useState } from 'react';
import type { Idioma } from './idioma';
import { falarTexto } from './TextoNarrado';
import { silabasDe } from './silabas';

const MS_POR_SILABA = 450;

/** Palavra-alvo grande, em sílabas. Ao tocar, o narrador a lê e as sílabas acendem em sequência. */
export function PalavraSilabas({ palavra, idioma }: { palavra: string; idioma: Idioma }) {
  const [acesa, setAcesa] = useState(-1);
  const temporizadores = useRef<number[]>([]);
  const silabas = silabasDe(palavra);

  function limpar() {
    temporizadores.current.forEach(clearTimeout);
    temporizadores.current = [];
  }

  useEffect(() => limpar, []);
  useEffect(() => {
    limpar();
    setAcesa(-1);
  }, [palavra]);

  function ler() {
    limpar();
    falarTexto(palavra, idioma);
    silabas.forEach((_, i) => {
      temporizadores.current.push(window.setTimeout(() => setAcesa(i), i * MS_POR_SILABA));
    });
    temporizadores.current.push(window.setTimeout(() => setAcesa(-1), silabas.length * MS_POR_SILABA + 200));
  }

  return (
    <button type="button" className="palavra-silabas" lang={idioma} aria-label={palavra} onClick={ler}>
      {silabas.map((s, i) => (
        <span key={i} className={`silaba ${i === acesa ? 'silaba-acesa' : ''}`}>
          {s}
        </span>
      ))}
    </button>
  );
}
