import { useState } from 'react';
import type { PropsJogo } from '../tipos';
import { type TextoPorIdioma, t } from '../../compartilhado/idioma';
import type { Fabula } from '../../compartilhado/historias';
import { EscolherFabula } from '../../compartilhado/EscolherFabula';
import { comIcones } from '../../compartilhado/icones';
import { EscritaFabula, NIVEIS, type Nivel } from './Escrita';
import { LeituraFabula } from './Leitura';

const TEXTOS = {
  escolha: {
    'pt-PT': 'Escolhe uma fábula e depois como queres jogar: ler as palavras ou escrevê-las!',
    'pt-BR': 'Escolha uma fábula e depois como você quer jogar: ler as palavras ou escrevê-las!',
  },
  escolhaModo: { 'pt-PT': 'Como queres jogar?', 'pt-BR': 'Como você quer jogar?' },
  voltar: { 'pt-PT': 'Voltar', 'pt-BR': 'Voltar' },
} satisfies Record<string, TextoPorIdioma>;

type Modo = 'ler' | Nivel;

const LER: { id: 'ler'; emoji: string; nome: TextoPorIdioma; resumo: TextoPorIdioma } = {
  id: 'ler',
  emoji: '📖',
  nome: { 'pt-PT': 'Ler palavras', 'pt-BR': 'Ler palavras' },
  resumo: { 'pt-PT': 'Escolhe a imagem da palavra.', 'pt-BR': 'Escolha a imagem da palavra.' },
};

const MODOS = [LER, ...NIVEIS];

/** Jogo de palavras: a criança escolhe uma fábula e depois o modo (ler, ou escrever em um dos níveis). */
export function Palavras({ idioma, aoVoltar }: PropsJogo) {
  const [fabula, setFabula] = useState<Fabula | null>(null);
  const [modo, setModo] = useState<Modo | null>(null);

  if (!fabula) {
    return (
      <EscolherFabula
        idioma={idioma}
        emoji="✏️"
        instrucao={t(TEXTOS.escolha, idioma)}
        aoEscolher={setFabula}
        aoVoltar={aoVoltar}
      />
    );
  }

  // volta à lista de histórias e esquece o modo: cada história pergunta de novo
  const sair = () => {
    setFabula(null);
    setModo(null);
  };

  if (!modo) {
    return (
      <main className="tela tela-centro">
        <header className="barra-jogo">
          <button className="botao botao-secundario" onClick={sair}>
            ← {t(TEXTOS.voltar, idioma)}
          </button>
        </header>
        <h1>
          {comIcones(fabula.emoji)} {t(fabula.titulo, idioma)}
        </h1>
        <p>{t(TEXTOS.escolhaModo, idioma)}</p>
        <div className="grade-jogos">
          {MODOS.map((m) => (
            <button key={m.id} className="cartao-jogo cartao-historia" onClick={() => setModo(m.id)}>
              <span className="emoji-grande" aria-hidden="true">
                {comIcones(m.emoji)}
              </span>
              <strong>{t(m.nome, idioma)}</strong>
              <small>{t(m.resumo, idioma)}</small>
            </button>
          ))}
        </div>
      </main>
    );
  }

  const aoMudar = () => setModo(null);
  if (modo === 'ler') {
    return <LeituraFabula key={`${fabula.id}-ler`} fabula={fabula} idioma={idioma} aoVoltar={sair} aoMudar={aoMudar} />;
  }
  return (
    <EscritaFabula
      key={`${fabula.id}-${modo}`}
      fabula={fabula}
      nivel={modo}
      idioma={idioma}
      aoVoltar={sair}
      aoMudar={aoMudar}
    />
  );
}
