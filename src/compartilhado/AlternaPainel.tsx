import { useState } from 'react';
import { comIcones } from './icones';

export function usePainelRecolhivel(chave: string): [boolean, () => void] {
  const [recolhido, setRecolhido] = useState(() => {
    try {
      return localStorage.getItem(`painel-recolhido:${chave}`) === '1';
    } catch {
      return false;
    }
  });
  function alternar() {
    setRecolhido((atual) => {
      try {
        localStorage.setItem(`painel-recolhido:${chave}`, atual ? '0' : '1');
      } catch {
        /* sem armazenamento: vale só nesta partida */
      }
      return !atual;
    });
  }
  return [recolhido, alternar];
}

type Props = {
  recolhido: boolean;
  aoAlternar: () => void;
  icone: string;
  resumo: string;
  rotulo: string;
};

/** Botão da faixa lateral (só aparece na paisagem): recolhido mostra ícone e contador; aberto mostra a seta. */
export function AlternaPainel({ recolhido, aoAlternar, icone, resumo, rotulo }: Props) {
  return (
    <button
      type="button"
      className="alterna-painel"
      onClick={aoAlternar}
      aria-expanded={!recolhido}
      aria-label={rotulo}
    >
      {recolhido ? (
        <>
          <span className="alterna-icone">{comIcones(icone)}</span>
          <span className="alterna-resumo">{resumo}</span>
        </>
      ) : (
        <span className="alterna-seta">›</span>
      )}
    </button>
  );
}
