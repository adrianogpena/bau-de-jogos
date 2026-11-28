import { useState } from 'react';
import type { PropsJogo } from '../tipos';
import type { TextoPorIdioma } from '../../compartilhado/idioma';
import { Dados } from '../dados/Dados';
import { Loja } from './Loja';
import { Balanca } from './Balanca';
import { Relogio } from './Relogio';
import { MenuNiveis } from './comum';

type Id = 'dados' | 'loja' | 'balanca' | 'relogio';

const TITULO: TextoPorIdioma = { 'pt-PT': 'Matemática', 'pt-BR': 'Matemática' };

const JOGOS_MATEMATICA: { id: Id; emoji: string; nome: TextoPorIdioma; resumo: TextoPorIdioma }[] = [
  {
    id: 'dados',
    emoji: '🎲',
    nome: { 'pt-PT': 'Dados e contas', 'pt-BR': 'Dados e contas' },
    resumo: { 'pt-PT': 'Rola os dados e faz somas e subtrações!', 'pt-BR': 'Role os dados e faça somas e subtrações!' },
  },
  {
    id: 'loja',
    emoji: '🛒',
    nome: { 'pt-PT': 'Loja de brinquedos', 'pt-BR': 'Loja de brinquedos' },
    resumo: { 'pt-PT': 'Paga com moedas e notas e dá o troco.', 'pt-BR': 'Pague com moedas e notas e dê o troco.' },
  },
  {
    id: 'balanca',
    emoji: '⚖',
    nome: { 'pt-PT': 'Balança dos números', 'pt-BR': 'Balança dos números' },
    resumo: { 'pt-PT': 'Põe os pesos e equilibra a balança.', 'pt-BR': 'Ponha os pesos e equilibre a balança.' },
  },
  {
    id: 'relogio',
    emoji: '🕒',
    nome: { 'pt-PT': 'Relógio', 'pt-BR': 'Relógio' },
    resumo: { 'pt-PT': 'Lê as horas e acerta os ponteiros.', 'pt-BR': 'Leia as horas e acerte os ponteiros.' },
  },
];

const ESCOLHA: TextoPorIdioma = {
  'pt-PT': 'Escolhe um jogo de números!',
  'pt-BR': 'Escolha um jogo de números!',
};

/** Matemática: menu com os jogos de números e contas. */
export function Matematica({ idioma, aoVoltar }: PropsJogo) {
  const [jogo, setJogo] = useState<Id | null>(null);
  const voltarAoMenu = () => setJogo(null);

  if (jogo === 'dados') return <Dados idioma={idioma} aoVoltar={voltarAoMenu} />;
  if (jogo === 'loja') return <Loja idioma={idioma} aoVoltar={voltarAoMenu} />;
  if (jogo === 'balanca') return <Balanca idioma={idioma} aoVoltar={voltarAoMenu} />;
  if (jogo === 'relogio') return <Relogio idioma={idioma} aoVoltar={voltarAoMenu} />;

  return (
    <MenuNiveis
      idioma={idioma}
      aoVoltar={aoVoltar}
      titulo={`📐 ${TITULO[idioma]}`}
      instrucao={ESCOLHA}
      niveis={JOGOS_MATEMATICA}
      aoEscolher={setJogo}
    />
  );
}
