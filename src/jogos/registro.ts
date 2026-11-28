import type { Jogo } from './tipos';
import { Rpg } from './rpg/Rpg';
import { Escrita } from './escrita/Escrita';
import { Leitura } from './leitura/Leitura';
import { Escape } from './escape/Escape';
import { Achar } from './achar/Achar';
import { Mapa } from './mapa/Mapa';
import { Memoria } from './memoria/Memoria';
import { Quebra } from './quebra/Quebra';

/** Lista de todos os jogos. Para adicionar um jogo novo, registre-o aqui. */
export const JOGOS: Jogo[] = [
  {
    id: 'rpg',
    emoji: '[[menu/jogo-rpg]]',
    titulo: { 'pt-PT': 'Aventura RPG', 'pt-BR': 'Aventura RPG' },
    descricao: {
      'pt-PT': 'Vive uma história, cria o teu herói e lança os dados nas lutas!',
      'pt-BR': 'Viva uma história, crie seu herói e jogue os dados nas lutas!',
    },
    etiqueta: { 'pt-PT': 'Aventura', 'pt-BR': 'Aventura' },
    cor: '#ff6b81',
    componente: Rpg,
  },
  {
    id: 'escrita',
    emoji: '[[menu/jogo-escrita]]',
    titulo: { 'pt-PT': 'Escrever palavras', 'pt-BR': 'Escrever palavras' },
    descricao: {
      'pt-PT': 'Completa as fábulas: escreve a palavra da imagem que falta em cada parte.',
      'pt-BR': 'Complete as fábulas: escreva a palavra da imagem que falta em cada parte.',
    },
    etiqueta: { 'pt-PT': 'Escrita', 'pt-BR': 'Escrita' },
    cor: '#7c5cff',
    componente: Escrita,
  },
  {
    id: 'leitura',
    emoji: '[[menu/jogo-leitura]]',
    titulo: { 'pt-PT': 'Ler palavras', 'pt-BR': 'Ler palavras' },
    descricao: {
      'pt-PT': 'Lê as fábulas e escolhe a imagem da palavra em destaque.',
      'pt-BR': 'Leia as fábulas e escolha a imagem da palavra em destaque.',
    },
    etiqueta: { 'pt-PT': 'Leitura', 'pt-BR': 'Leitura' },
    cor: '#22d3b6',
    componente: Leitura,
  },
  {
    id: 'escape',
    emoji: '[[menu/jogo-escape]]',
    titulo: { 'pt-PT': 'Saída Secreta', 'pt-BR': 'Saída Secreta' },
    descricao: {
      'pt-PT': 'Descobre que objetos escondem os números do cadeado, resolve os enigmas e escapa!',
      'pt-BR': 'Descubra quais objetos escondem os números do cadeado, resolva os enigmas e escape!',
    },
    etiqueta: { 'pt-PT': 'Lógica', 'pt-BR': 'Lógica' },
    cor: '#ffc94d',
    componente: Escape,
  },
  {
    id: 'achar',
    emoji: '[[menu/jogo-achar]]',
    titulo: { 'pt-PT': 'Achar itens', 'pt-BR': 'Achar itens' },
    descricao: {
      'pt-PT': 'Lê a lista e encontra as coisas escondidas na imagem!',
      'pt-BR': 'Leia a lista e ache as coisas escondidas na imagem!',
    },
    etiqueta: { 'pt-PT': 'Observação', 'pt-BR': 'Observação' },
    cor: '#4dabf7',
    componente: Achar,
  },
  {
    id: 'mapa',
    emoji: '[[menu/jogo-mapa]]',
    titulo: { 'pt-PT': 'Mapa-múndi', 'pt-BR': 'Mapa-múndi' },
    descricao: {
      'pt-PT': 'Monta o mapa: arrasta cada país para o seu lugar, no mundo inteiro ou num continente.',
      'pt-BR': 'Monte o mapa: arraste cada país para o lugar dele, no mundo inteiro ou em um continente.',
    },
    etiqueta: { 'pt-PT': 'Geografia', 'pt-BR': 'Geografia' },
    cor: '#3ddc84',
    componente: Mapa,
  },
  {
    id: 'memoria',
    emoji: '[[menu/jogo-memoria]]',
    titulo: { 'pt-PT': 'Jogo da memória', 'pt-BR': 'Jogo da memória' },
    descricao: {
      'pt-PT': 'Vira as cartas e encontra os pares: figuras, palavras e sons.',
      'pt-BR': 'Vire as cartas e ache os pares: figuras, palavras e sons.',
    },
    etiqueta: { 'pt-PT': 'Memória', 'pt-BR': 'Memória' },
    cor: '#ff9f43',
    componente: Memoria,
  },
  {
    id: 'quebra',
    emoji: '[[menu/jogo-quebra]]',
    titulo: { 'pt-PT': 'Quebra-cabeça', 'pt-BR': 'Quebra-cabeça' },
    descricao: {
      'pt-PT': 'Monta as imagens do baú: arrasta cada peça para o lugar dela.',
      'pt-BR': 'Monte as imagens do baú: arraste cada peça para o lugar dela.',
    },
    etiqueta: { 'pt-PT': 'Lógica', 'pt-BR': 'Lógica' },
    cor: '#ee5a9c',
    componente: Quebra,
  },
];
