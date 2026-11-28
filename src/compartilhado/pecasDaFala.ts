import type { Idioma } from './idioma';
import { FEMININAS_DEPOIS_DE_NUMERO, NUMERO_MAXIMO_NARRADO, fraseInteira, numeroPorExtenso } from './numeros';

/**
 * Sinais de matemática lidos como palavras, só quando ligados a números: "3 + 4 = 7" vira "3 mais 4 igual a 7" e
 * "+2 de dano" vira "mais 2 de dano" (igual nas duas variantes). Hífen só vale como "menos" entre números, com espaços.
 */
function simbolosPorPalavras(texto: string): string {
  return texto
    // "2,50 €. Dê o troco": com o ponto logo depois, a voz lia o € em inglês
    .replace(/(?<![\d,])1\s*€(?=\s*[.,;:!?…])/g, '1 euro')
    .replace(/€(?=\s*[.,;:!?…])/g, 'euros')
    .replace(/(?<=\d)\s*\+\s*(?=\d)|(?<![\p{L}\d])\+(?=\d)/gu, ' mais ')
    .replace(/(?<=\d)\s*=\s*(?=\d)/g, ' igual a ')
    .replace(/(?<=\d)\s*×\s*(?=\d)/g, ' vezes ')
    .replace(/(?<=\d)\s*÷\s*(?=\d)/g, ' dividido por ')
    .replace(/(?<=\d)(?:\s*−\s*|\s+-\s+)(?=\d)/g, ' menos ');
}

/**
 * Divide uma frase nos pedaços que o narrador toca em sequência, cada um com o seu arquivo de áudio.
 * Todo número de 0 a 100 vira um pedaço próprio (por extenso, ex.: "quinze"), e o resto do texto fica nos pedaços
 * entre eles. Assim "Tiraste 15 contra a defesa 12!" usa os áudios "Tiraste", "quinze", "contra a defesa", "doze".
 * Exceção: frase com até MAXIMO_NUMEROS_FRASE_INTEIRA (2) números, todos até NUMERO_MAXIMO_FRASE_INTEIRA (20), é um pedaço
 * só, com os números por extenso dentro ("Tiraste quinze"), para sair numa voz e entonação contínuas.
 * Sem número, o texto inteiro (um parágrafo, ver separarFrases em TextoNarrado.tsx) é um pedaço só. Sinais como "+" e "=" são lidos como palavras (simbolosPorPalavras). Os espaços são normalizados e pedaços sem letras somem.
 *
 * Usado pelo app (narradorAudio.ts) e pelo gerador/teste de áudios (scripts/frases-narradas.mjs): é a única
 * definição de "qual texto tem qual áudio".
 */
export function pecasDaFala(texto: string, idioma: Idioma): string[] {
  if (/\p{L}/u.test(texto)) texto = simbolosPorPalavras(texto);
  // um número pequeno (ou duas contagens de moedas): a frase inteira num áudio só, com os números por extenso no texto
  if (fraseInteira(texto)) {
    const partes = texto.split(/(\d+)/);
    const inteira = partes
      .map((parte, i) =>
        i % 2 === 1 ? numeroPorExtenso(Number(parte), idioma, FEMININAS_DEPOIS_DE_NUMERO.test(partes[i + 1] ?? '')) : parte,
      )
      .join('')
      .replace(/\s+/g, ' ')
      .trim();
    return /\p{L}/u.test(inteira) ? [inteira] : [];
  }
  const pecas: string[] = [];
  let corrente = '';
  // antes de um número, "Vida:" usa o áudio de "Vida"
  const fechar = (antesDeNumero = false) => {
    // "12. Você conseguiu!" deixa ". Você conseguiu!" depois do número: o pedaço começa na palavra
    let limpo = corrente.replace(/\s+/g, ' ').trim().replace(/^[.,;:!?…]+\s*/u, '');
    if (antesDeNumero) limpo = limpo.replace(/\s*:$/, '');
    // "euros. Dê o troco…" no começo de um pedaço: a voz lia "euros" como "erro"; a palavra sozinha sai certa
    const euros = limpo.match(/^(euros?)(?=[\s.,;:!?…]|$)[\s.,;:!?…]*(.*)$/iu);
    if (euros) {
      pecas.push(euros[1]);
      limpo = euros[2];
    }
    if (/\p{L}/u.test(limpo)) pecas.push(limpo);
    corrente = '';
  };
  const partes = texto.split(/(\d+)/);
  for (const [i, parte] of partes.entries()) {
    const numero = /^\d+$/.test(parte) && String(Number(parte)) === parte ? Number(parte) : null;
    if (numero !== null && numero <= NUMERO_MAXIMO_NARRADO) {
      fechar(true);
      // "1 moeda" é "uma moeda"
      pecas.push(numeroPorExtenso(numero, idioma, FEMININAS_DEPOIS_DE_NUMERO.test(partes[i + 1] ?? '')));
    } else {
      corrente += parte;
    }
  }
  fechar();
  return pecas;
}
