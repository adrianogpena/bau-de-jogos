import type { ReactNode } from 'react';

/** Cartão horizontal de menu: ícone à esquerda; etiqueta, título e descrição à direita. A cor vem de `--cor`. */
export function CartaoMenu({
  icone,
  etiqueta,
  titulo,
  descricao,
  extra,
  pequeno,
  aoClicar,
}: {
  icone: ReactNode;
  etiqueta?: string;
  titulo: ReactNode;
  descricao?: ReactNode;
  extra?: ReactNode;
  pequeno?: boolean;
  aoClicar: () => void;
}) {
  return (
    <button className={`cartao-jogo cartao-menu${pequeno ? ' cartao-menu-pequeno' : ''}`} onClick={aoClicar}>
      <span className="icone-jogo" aria-hidden="true">
        {icone}
      </span>
      <span className="cartao-menu-texto">
        {etiqueta && <span className="etiqueta">{etiqueta}</span>}
        <strong>{titulo}</strong>
        {descricao && <span className="cartao-menu-descricao">{descricao}</span>}
        {extra}
      </span>
    </button>
  );
}
