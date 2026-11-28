import type { ReactNode } from 'react';
import { type Idioma, type TextoPorIdioma, preencher, t } from '../../compartilhado/idioma';
import { comIcones } from '../../compartilhado/icones';

export const TEXTOS_COMUNS = {
  voltar: { 'pt-PT': 'Voltar', 'pt-BR': 'Voltar' },
  progresso: { 'pt-PT': '{n} de {total}', 'pt-BR': '{n} de {total}' },
  certo: { 'pt-PT': 'Isso mesmo! ✅', 'pt-BR': 'Isso mesmo! ✅' },
  errado: { 'pt-PT': 'Quase! Tenta outra vez.', 'pt-BR': 'Quase! Tente de novo.' },
  proxima: { 'pt-PT': 'Próxima', 'pt-BR': 'Próxima' },
  fim: { 'pt-PT': 'Chegaste ao fim! 🎉', 'pt-BR': 'Você chegou ao fim! 🎉' },
  resultado: {
    'pt-PT': 'Acertaste à primeira em {n} de {total}.',
    'pt-BR': 'Você acertou de primeira em {n} de {total}.',
  },
  outraVez: { 'pt-PT': 'Jogar outra vez', 'pt-BR': 'Jogar de novo' },
  mudar: { 'pt-PT': 'Mudar o nível', 'pt-BR': 'Mudar o nível' },
} satisfies Record<string, TextoPorIdioma>;

export function embaralhar<T>(lista: T[]): T[] {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

export const sortear = (minimo: number, maximo: number) => minimo + Math.floor(Math.random() * (maximo - minimo + 1));

/** Escolha de nível de um jogo: título, instrução e um cartão por nível. */
export function MenuNiveis<N extends string>({
  idioma,
  aoVoltar,
  titulo,
  instrucao,
  niveis,
  aoEscolher,
}: {
  idioma: Idioma;
  aoVoltar: () => void;
  titulo: string;
  instrucao: TextoPorIdioma;
  niveis: { id: N; emoji: string; nome: TextoPorIdioma; resumo: TextoPorIdioma }[];
  aoEscolher: (nivel: N) => void;
}) {
  return (
    <main className="tela tela-centro">
      <header className="barra-jogo">
        <button className="botao botao-secundario" onClick={aoVoltar}>
          ← {t(TEXTOS_COMUNS.voltar, idioma)}
        </button>
      </header>
      <h1>{comIcones(titulo)}</h1>
      <p>{t(instrucao, idioma)}</p>
      <div className="grade-jogos">
        {niveis.map((n) => (
          <button key={n.id} className="cartao-jogo cartao-historia" onClick={() => aoEscolher(n.id)}>
            <span className="emoji-grande" aria-hidden="true">
              {comIcones(n.emoji)}
            </span>
            <strong>{t(n.nome, idioma)}</strong>
            <small>{t(n.resumo, idioma)}</small>
          </button>
        ))}
      </div>
    </main>
  );
}

/** Tela de uma partida: barra com voltar e progresso, o conteúdo, a mensagem e o botão de próxima. */
export function TelaPartida({
  idioma,
  aoMudar,
  rodada,
  total,
  aviso,
  podeAvancar,
  aoAvancar,
  terminou,
  acertos,
  aoJogarDeNovo,
  children,
}: {
  idioma: Idioma;
  aoMudar: () => void;
  rodada: number;
  total: number;
  aviso: string | null;
  podeAvancar: boolean;
  aoAvancar: () => void;
  terminou: boolean;
  acertos: number;
  aoJogarDeNovo: () => void;
  children: ReactNode;
}) {
  return (
    <main className="tela tela-dados">
      <header className="barra-sala">
        <button className="botao botao-secundario" onClick={aoMudar}>
          ← {t(TEXTOS_COMUNS.voltar, idioma)}
        </button>
        <span className="progresso-achar">{preencher(t(TEXTOS_COMUNS.progresso, idioma), { n: rodada, total })}</span>
      </header>

      <div className="mesa-dados mesa-matematica">
        {children}

        <p className="mensagem-sala" role="status">
          {aviso ? comIcones(aviso) : ' '}
        </p>

        <div className="zona-proxima">
          {podeAvancar && (
            <button className="botao" onClick={aoAvancar}>
              {comIcones(`${t(TEXTOS_COMUNS.proxima, idioma)} ➜`)}
            </button>
          )}
        </div>
      </div>

      {terminou && (
        <div className="fundo-modal">
          <div className="modal-enigma">
            <h2>{comIcones(t(TEXTOS_COMUNS.fim, idioma))}</h2>
            <p>{preencher(t(TEXTOS_COMUNS.resultado, idioma), { n: acertos, total })}</p>
            <button className="botao" onClick={aoJogarDeNovo}>
              {t(TEXTOS_COMUNS.outraVez, idioma)}
            </button>
            <button className="botao botao-secundario" onClick={aoMudar}>
              {t(TEXTOS_COMUNS.mudar, idioma)}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
