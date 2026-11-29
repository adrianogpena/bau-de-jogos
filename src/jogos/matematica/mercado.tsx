import type { TextoPorIdioma } from '../../compartilhado/idioma';

/** Peça de dinheiro: valor em cêntimos, se é moeda ou nota, a imagem e o tamanho do desenho (px). */
export interface Peca {
  valor: number;
  nota: boolean;
  imagem: string;
  tamanho: number;
}

/** Dinheiro sempre em euros, nas duas variantes (moedas de 5 cêntimos a 2 euros e notas de 5 e 10 euros). */
export const PECAS: Peca[] = [
  { valor: 5, nota: false, imagem: 'dinheiro-5c', tamanho: 54 },
  { valor: 10, nota: false, imagem: 'dinheiro-10c', tamanho: 60 },
  { valor: 20, nota: false, imagem: 'dinheiro-20c', tamanho: 68 },
  { valor: 50, nota: false, imagem: 'dinheiro-50c', tamanho: 76 },
  { valor: 100, nota: false, imagem: 'dinheiro-1e', tamanho: 82 },
  { valor: 200, nota: false, imagem: 'dinheiro-2e', tamanho: 90 },
  { valor: 500, nota: true, imagem: 'dinheiro-nota-5e', tamanho: 120 },
  { valor: 1000, nota: true, imagem: 'dinheiro-nota-10e', tamanho: 132 },
];

export const pecaDe = (valor: number) => PECAS.find((p) => p.valor === valor)!;

export const imagemPeca = (p: Peca) => `${import.meta.env.BASE_URL}imagens/icones/dinheiro/${p.imagem}.png`;

export function formatarDinheiro(centavos: number): string {
  const inteiro = Math.floor(centavos / 100);
  const resto = centavos % 100;
  const numero = resto === 0 ? String(inteiro) : `${inteiro},${String(resto).padStart(2, '0')}`;
  return `${numero} €`;
}

export function rotuloPeca(p: Peca): string {
  return p.valor < 100 ? `${p.valor}c` : formatarDinheiro(p.valor);
}

export const somaDe = (valores: number[]) => valores.reduce((s, v) => s + v, 0);

/** O valor em peças, das maiores para as menores (com as peças do euro, é também o menor número de peças). */
export function emPecas(valor: number): number[] {
  const pecas: number[] = [];
  let resto = valor;
  for (const p of [...PECAS].reverse()) {
    while (resto >= p.valor) {
      pecas.push(p.valor);
      resto -= p.valor;
    }
  }
  return pecas;
}

export function PecaBotao({ peca, desativado, aoTocar }: { peca: Peca; desativado?: boolean; aoTocar?: () => void }) {
  return (
    <button
      className={`peca-dinheiro ${peca.nota ? 'peca-nota' : 'peca-moeda'}${aoTocar ? '' : ' peca-parada'}`}
      disabled={desativado || !aoTocar}
      onClick={aoTocar}
    >
      <img src={imagemPeca(peca)} style={{ width: peca.tamanho, height: peca.tamanho }} alt="" draggable={false} />
      <span className="valor-peca">{rotuloPeca(peca)}</span>
    </button>
  );
}

export interface Produto {
  /** Nome do arquivo em public/imagens/itens/ (sem .png). */
  arquivo: string;
  nome: TextoPorIdioma;
  /** Vende-se num supermercado (comida e bebida). */
  comida?: boolean;
}

export const PRODUTOS: Produto[] = [
  { arquivo: 'bola', nome: { 'pt-PT': 'bola', 'pt-BR': 'bola' } },
  { arquivo: 'boneca', nome: { 'pt-PT': 'boneca', 'pt-BR': 'boneca' } },
  { arquivo: 'ursinho', nome: { 'pt-PT': 'ursinho', 'pt-BR': 'ursinho' } },
  { arquivo: 'piao', nome: { 'pt-PT': 'pião', 'pt-BR': 'pião' } },
  { arquivo: 'pipa', nome: { 'pt-PT': 'papagaio', 'pt-BR': 'pipa' } },
  { arquivo: 'carro', nome: { 'pt-PT': 'carro', 'pt-BR': 'carro' } },
  { arquivo: 'barco', nome: { 'pt-PT': 'barco', 'pt-BR': 'barco' } },
  { arquivo: 'aviao', nome: { 'pt-PT': 'avião', 'pt-BR': 'avião' } },
  { arquivo: 'tambor-vermelho', nome: { 'pt-PT': 'tambor', 'pt-BR': 'tambor' } },
  { arquivo: 'violino', nome: { 'pt-PT': 'violino', 'pt-BR': 'violino' } },
  { arquivo: 'bicicleta', nome: { 'pt-PT': 'bicicleta', 'pt-BR': 'bicicleta' } },
  { arquivo: 'livro', nome: { 'pt-PT': 'livro', 'pt-BR': 'livro' } },
  { arquivo: 'lapis', nome: { 'pt-PT': 'lápis', 'pt-BR': 'lápis' } },
  { arquivo: 'mochila', nome: { 'pt-PT': 'mochila', 'pt-BR': 'mochila' } },
  { arquivo: 'chapeu', nome: { 'pt-PT': 'chapéu', 'pt-BR': 'chapéu' } },
  { arquivo: 'sapato', nome: { 'pt-PT': 'sapato', 'pt-BR': 'sapato' } },
  { arquivo: 'oculos', nome: { 'pt-PT': 'óculos', 'pt-BR': 'óculos' } },
  { arquivo: 'guarda-chuva', nome: { 'pt-PT': 'guarda-chuva', 'pt-BR': 'guarda-chuva' } },
  { arquivo: 'relogio-parede', nome: { 'pt-PT': 'relógio', 'pt-BR': 'relógio' } },
  { arquivo: 'maca', nome: { 'pt-PT': 'maçã', 'pt-BR': 'maçã' }, comida: true },
  { arquivo: 'banana', nome: { 'pt-PT': 'banana', 'pt-BR': 'banana' }, comida: true },
  { arquivo: 'laranja', nome: { 'pt-PT': 'laranja', 'pt-BR': 'laranja' }, comida: true },
  { arquivo: 'pera', nome: { 'pt-PT': 'pera', 'pt-BR': 'pera' }, comida: true },
  { arquivo: 'morango', nome: { 'pt-PT': 'morango', 'pt-BR': 'morango' }, comida: true },
  { arquivo: 'uva', nome: { 'pt-PT': 'uvas', 'pt-BR': 'uvas' }, comida: true },
  { arquivo: 'tomate', nome: { 'pt-PT': 'tomate', 'pt-BR': 'tomate' }, comida: true },
  { arquivo: 'cenoura', nome: { 'pt-PT': 'cenoura', 'pt-BR': 'cenoura' }, comida: true },
  { arquivo: 'pao', nome: { 'pt-PT': 'pão', 'pt-BR': 'pão' }, comida: true },
  { arquivo: 'queijo', nome: { 'pt-PT': 'queijo', 'pt-BR': 'queijo' }, comida: true },
  { arquivo: 'leite', nome: { 'pt-PT': 'leite', 'pt-BR': 'leite' }, comida: true },
  { arquivo: 'ovo', nome: { 'pt-PT': 'ovo', 'pt-BR': 'ovo' }, comida: true },
  { arquivo: 'bolo', nome: { 'pt-PT': 'bolo', 'pt-BR': 'bolo' }, comida: true },
  { arquivo: 'chocolate', nome: { 'pt-PT': 'chocolate', 'pt-BR': 'chocolate' }, comida: true },
  { arquivo: 'sorvete', nome: { 'pt-PT': 'gelado', 'pt-BR': 'sorvete' }, comida: true },
  { arquivo: 'suco', nome: { 'pt-PT': 'sumo', 'pt-BR': 'suco' }, comida: true },
  { arquivo: 'sanduiche', nome: { 'pt-PT': 'sandes', 'pt-BR': 'sanduíche' }, comida: true },
];
