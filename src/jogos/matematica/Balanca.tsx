import { useState } from 'react';
import type { PropsJogo } from '../tipos';
import { type TextoPorIdioma, t } from '../../compartilhado/idioma';
import { somAcerto, somTentarDeNovo } from '../../compartilhado/som';
import { MenuNiveis, TEXTOS_COMUNS, TelaPartida, embaralhar, sortear } from './comum';

const TEXTOS = {
  titulo: { 'pt-PT': 'Balança dos números', 'pt-BR': 'Balança dos números' },
  instrucao: {
    'pt-PT': 'Põe pesos de um lado até a balança ficar equilibrada. Escolhe o nível!',
    'pt-BR': 'Ponha pesos de um lado até a balança ficar equilibrada. Escolha o nível!',
  },
  pergunta: {
    'pt-PT': 'Equilibra a balança: põe pesos até o outro lado valer o mesmo.',
    'pt-BR': 'Equilibre a balança: ponha pesos até o outro lado valer o mesmo.',
  },
  pesado: { 'pt-PT': 'Ficou pesado demais deste lado.', 'pt-BR': 'Ficou pesado demais deste lado.' },
  leve: { 'pt-PT': 'Ainda falta peso deste lado.', 'pt-BR': 'Ainda falta peso deste lado.' },
  equilibrar: { 'pt-PT': 'Equilibrar', 'pt-BR': 'Equilibrar' },
} satisfies Record<string, TextoPorIdioma>;

type Nivel = 'facil' | 'medio' | 'dificil';

const NIVEIS: { id: Nivel; emoji: string; nome: TextoPorIdioma; resumo: TextoPorIdioma }[] = [
  {
    id: 'facil',
    emoji: '⚖',
    nome: { 'pt-PT': 'Até 10', 'pt-BR': 'Até 10' },
    resumo: { 'pt-PT': 'Pesos pequenos, números até 10.', 'pt-BR': 'Pesos pequenos, números até 10.' },
  },
  {
    id: 'medio',
    emoji: '⚖',
    nome: { 'pt-PT': 'Até 20', 'pt-BR': 'Até 20' },
    resumo: { 'pt-PT': 'Números até 20, com mais pesos.', 'pt-BR': 'Números até 20, com mais pesos.' },
  },
  {
    id: 'dificil',
    emoji: '⚖',
    nome: { 'pt-PT': 'Dois pesos de cada lado', 'pt-BR': 'Dois pesos de cada lado' },
    resumo: {
      'pt-PT': 'Um lado já tem dois pesos. Iguala o outro!',
      'pt-BR': 'Um lado já tem dois pesos. Iguale o outro!',
    },
  },
];

const RODADAS = 8;
const MAX_PESOS = 5;

interface Rodada {
  /** Pesos já fixos no lado esquerdo. */
  fixos: number[];
  /** Pesos disponíveis para pôr no lado direito (sempre existe uma combinação que equilibra). */
  disponiveis: number[];
}

/** Parte `total` em `partes` números maiores que zero. */
function partir(total: number, partes: number): number[] {
  const resultado: number[] = [];
  let resto = total;
  for (let i = partes; i > 1; i--) {
    const parte = sortear(1, resto - (i - 1));
    resultado.push(parte);
    resto -= parte;
  }
  resultado.push(resto);
  return resultado;
}

function sortearRodada(nivel: Nivel): Rodada {
  const maximo = nivel === 'facil' ? 10 : 20;
  const fixos = nivel === 'dificil' ? [sortear(2, 12), sortear(2, 12)] : [sortear(3, maximo)];
  const alvo = fixos.reduce((s, v) => s + v, 0);
  const partes = partir(alvo, nivel === 'facil' ? 2 : sortear(2, 3));
  const falsos = Array.from({ length: nivel === 'facil' ? 3 : 4 }, () => sortear(1, Math.min(maximo, 15)));
  return { fixos, disponiveis: embaralhar([...partes, ...falsos]) };
}

function Peso({ valor, cor = 0, aoTocar, desativado }: { valor: number; cor?: number; aoTocar?: () => void; desativado?: boolean }) {
  return (
    <button className={`peso peso-cor${cor % 5}`} onClick={aoTocar} disabled={desativado || !aoTocar}>
      {valor}
    </button>
  );
}

export function Balanca({ idioma, aoVoltar }: PropsJogo) {
  const [nivel, setNivel] = useState<Nivel | null>(null);
  if (!nivel) {
    return (
      <MenuNiveis
        idioma={idioma}
        aoVoltar={aoVoltar}
        titulo={`⚖ ${t(TEXTOS.titulo, idioma)}`}
        instrucao={TEXTOS.instrucao}
        niveis={NIVEIS}
        aoEscolher={setNivel}
      />
    );
  }
  return <Partida nivel={nivel} idioma={idioma} aoMudar={() => setNivel(null)} />;
}

function Partida({ nivel, idioma, aoMudar }: { nivel: Nivel; idioma: PropsJogo['idioma']; aoMudar: () => void }) {
  const [rodada, setRodada] = useState(1);
  const [dados, setDados] = useState<Rodada>(() => sortearRodada(nivel));
  /** Índices (em `disponiveis`) dos pesos postos no lado direito, na ordem. */
  const [postos, setPostos] = useState<number[]>([]);
  const [errou, setErrou] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [feito, setFeito] = useState(false);
  const [acertos, setAcertos] = useState(0);
  const [terminou, setTerminou] = useState(false);

  const alvo = dados.fixos.reduce((s, v) => s + v, 0);
  const soma = postos.reduce((s, i) => s + dados.disponiveis[i], 0);
  const inclinacao = Math.max(-14, Math.min(14, (alvo - soma) * 2.5));

  function equilibrar() {
    if (soma === alvo) {
      if (!errou) setAcertos((n) => n + 1);
      setAviso(t(TEXTOS_COMUNS.certo, idioma));
      setFeito(true);
      somAcerto();
      return;
    }
    setErrou(true);
    setAviso(t(soma > alvo ? TEXTOS.pesado : TEXTOS.leve, idioma));
    somTentarDeNovo();
  }

  function recomecar() {
    setDados(sortearRodada(nivel));
    setPostos([]);
    setErrou(false);
    setAviso(null);
    setFeito(false);
  }

  return (
    <TelaPartida
      idioma={idioma}
      aoMudar={aoMudar}
      rodada={rodada}
      total={RODADAS}
      aviso={aviso}
      podeAvancar={feito}
      aoAvancar={() => {
        if (rodada >= RODADAS) return setTerminou(true);
        setRodada((r) => r + 1);
        recomecar();
      }}
      terminou={terminou}
      acertos={acertos}
      aoJogarDeNovo={() => {
        setRodada(1);
        setAcertos(0);
        setTerminou(false);
        recomecar();
      }}
    >
      <p className="pergunta-dados">{t(TEXTOS.pergunta, idioma)}</p>

      <div className="balanca">
        <div className="balanca-barra" style={{ transform: `rotate(${-inclinacao}deg)` }}>
          <div className="prato prato-esquerdo">
            {dados.fixos.map((v, i) => (
              <Peso key={i} valor={v} cor={i} />
            ))}
          </div>
          <div className="prato prato-direito">
            {postos.map((indice, i) => (
              <Peso
                key={indice}
                valor={dados.disponiveis[indice]}
                cor={indice}
                desativado={feito}
                aoTocar={() => setPostos((p) => p.filter((_, k) => k !== i))}
              />
            ))}
          </div>
        </div>
        <div className="balanca-pe" />
      </div>

      <div className="estoque-pesos">
        {dados.disponiveis.map((v, indice) => (
          <Peso
            key={indice}
            valor={v}
            cor={indice}
            desativado={feito || postos.includes(indice) || postos.length >= MAX_PESOS}
            aoTocar={() => {
              setAviso(null);
              setPostos((p) => [...p, indice]);
            }}
          />
        ))}
      </div>

      <button className="botao" disabled={feito || postos.length === 0} onClick={equilibrar}>
        {t(TEXTOS.equilibrar, idioma)}
      </button>
    </TelaPartida>
  );
}
