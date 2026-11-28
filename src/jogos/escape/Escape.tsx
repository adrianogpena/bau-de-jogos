import { BarraJogo } from '../../compartilhado/BarraJogo';
import { useState } from 'react';
import type { PropsJogo } from '../tipos';
import { type TextoPorIdioma, t } from '../../compartilhado/idioma';
import { MotorSala, TEXTOS_NIVEL } from './MotorSala';
import { chaveEstrelas, lerEstrelas } from './progresso';
import { SALAS } from './salas';
import { NIVEIS, type Sala } from './tipos';
import { Icone, comIcones } from '../../compartilhado/icones';

const TEXTOS = {
  voltar: { 'pt-PT': 'Voltar', 'pt-BR': 'Voltar' },
  titulo: { 'pt-PT': 'Escolhe uma sala!', 'pt-BR': 'Escolha uma sala!' },
  instrucao: {
    'pt-PT': 'Vê o cadeado da saída, descobre que objetos escondem os números e escapa. Cada vez que jogas, o código muda!',
    'pt-BR': 'Veja o cadeado da saída, descubra quais objetos escondem os números e escape. Cada vez que você joga, o código muda!',
  },
} satisfies Record<string, TextoPorIdioma>;

/** Saída Secreta (jogo de fuga): escolher a sala e jogar. As salas ficam em `salas/`. */
export function Escape({ idioma, aoVoltar }: PropsJogo) {
  const [sala, setSala] = useState<Sala | null>(null);
  const estrelas = lerEstrelas();

  if (sala) return <MotorSala key={sala.id} sala={sala} idioma={idioma} aoSair={() => setSala(null)} />;

  return (
    <main className="tela tela-centro">
      <BarraJogo
        idioma={idioma}
        aoVoltar={aoVoltar}
        titulo={
          <>
            <Icone id="menu/jogo-escape" /> {t(TEXTOS.titulo, idioma)}
          </>
        }
        instrucao={t(TEXTOS.instrucao, idioma)}
      />
      <div className="grade-jogos">
        {SALAS.map((s) => (
          <button key={s.id} className="cartao-jogo cartao-historia" onClick={() => setSala(s)}>
            <span className="emoji-grande" aria-hidden="true">
              {comIcones(s.emoji)}
            </span>
            <strong>{t(s.titulo, idioma)}</strong>
            <small>{t(s.resumo, idioma)}</small>
            {NIVEIS.filter((n) => estrelas[chaveEstrelas(s.id, n)]).map((n) => (
              <small key={n}>
                {t(TEXTOS_NIVEL[n].nome, idioma)} {comIcones('⭐'.repeat(estrelas[chaveEstrelas(s.id, n)]))}
              </small>
            ))}
          </button>
        ))}
      </div>
    </main>
  );
}
