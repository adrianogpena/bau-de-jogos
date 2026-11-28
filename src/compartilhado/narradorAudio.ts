import type { Idioma } from './idioma';
import { hashTexto } from './hashTexto';
import { pecasDaFala } from './pecasDaFala';
import config from './vozes-narrador.json';

/**
 * Narração com a voz de áudio da variante (Raquel em pt-PT, Thalita em pt-BR; as palavras e frases curtas da Thalita são ditas pela Francisca), em vez da voz do aparelho.
 *
 * Cada fala tem um arquivo `audio/<variante>/<voz>/t/<hash do texto>.mp3`. No servidor de testes
 * (`npm run servidor`), se o arquivo ainda não existe, ele é gerado na hora (edge-tts, precisa de internet) e fica guardado
 * em `public/audio/`. Se o áudio não puder ser tocado, a fala cai na voz do aparelho.
 * No app publicado só existem os áudios já gerados (textos fixos do site; números de 0 a 100 e nomes têm áudio próprio, ver pecasDaFala.ts); o resto fica com a voz do aparelho.
 */

export interface VozNarrador {
  id: string;
  nome: string;
  variante: Idioma;
}

export const VOZES_NARRADOR = config.vozes as VozNarrador[];

/** Uma fala a ser dita, com avisos parecidos com os da voz do aparelho (SpeechSynthesisUtterance). */
export interface FalaNarrada {
  onstart: (() => void) | null;
  /** `charIndex` é a posição, no texto da fala, da palavra que começa agora. */
  onboundary: ((e: { name?: string; charIndex: number }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  falar(): void;
}

export interface OpcoesAparelho {
  rate: number;
  pitch: number;
  voz?: SpeechSynthesisVoice;
}

/**
 * Velocidade de reprodução do áudio gravado. O ritmo já vem da geração (`ritmo` em
 * vozes-narrador.json); aqui só dá para ajustar sem regerar os áudios (ex.: 0.9 para mais devagar).
 */
const VELOCIDADE_AUDIO = 1;

/**
 * Peso das pausas no cálculo da palavra em destaque, em "letras" (a palavra pesa letras + 2). Medido nos áudios de
 * parágrafo da Raquel, pelas pausas reais: sem isto o destaque chegava à frase seguinte 0,5 s antes da voz (mais de
 * 1 s no fim de parágrafos longos); com 20 e 4 o erro típico fica em 0,2 s.
 */
const PESO_PAUSA_FRASE = 20;
const PESO_PAUSA_VIRGULA = 4;
const FIM_DE_FRASE = /[.!?…:;]["'”»)]*$/;
const VIRGULA = /,["'”»)]*$/;

// ---------- voz do narrador ----------

const CHAVE_NARRADOR = 'bau-de-jogos:narrador';

/**
 * Narrador de teste: abrir o site com `?voz=aparelho` troca o site inteiro para a voz do aparelho (no Windows/Edge,
 * a Microsoft Thalita em pt-BR e a Raquel em pt-PT: ver `vozPreferida` em TextoNarrado.tsx), e `?voz=gravado` volta
 * aos áudios gravados. A escolha fica guardada no aparelho.
 */
function usaVozDoAparelho(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const pedido = new URLSearchParams(window.location.search).get('voz');
    if (pedido === 'aparelho' || pedido === 'gravado') localStorage.setItem(CHAVE_NARRADOR, pedido);
    return localStorage.getItem(CHAVE_NARRADOR) === 'aparelho';
  } catch {
    return false;
  }
}

const SO_VOZ_DO_APARELHO = usaVozDoAparelho();

/** Voz de áudio da variante (a primeira da lista), ou null para usar a voz do aparelho. */
export function vozEscolhida(idioma: Idioma): VozNarrador | null {
  if (SO_VOZ_DO_APARELHO) return null;
  return VOZES_NARRADOR.find((v) => v.variante === idioma) ?? null;
}

// ---------- falas ----------

let falaAtual: { parar(): void } | null = null;

/** Interrompe qualquer fala em curso, de áudio ou do aparelho. */
export function cancelarFala(): void {
  falaAtual?.parar();
  falaAtual = null;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
}

class FalaAparelho implements FalaNarrada {
  onstart: FalaNarrada['onstart'] = null;
  onboundary: FalaNarrada['onboundary'] = null;
  onend: FalaNarrada['onend'] = null;
  onerror: FalaNarrada['onerror'] = null;
  /** Guardado para o Chrome não perder a fala (sem isto ele pode nunca avisar o fim). */
  enunciado: SpeechSynthesisUtterance | null = null;

  constructor(
    private texto: string,
    private idioma: Idioma,
    private opcoes: OpcoesAparelho,
  ) {}

  falar() {
    const u = new SpeechSynthesisUtterance(this.texto);
    u.lang = this.idioma;
    u.rate = this.opcoes.rate;
    u.pitch = this.opcoes.pitch;
    if (this.opcoes.voz) u.voice = this.opcoes.voz;
    u.onstart = () => this.onstart?.();
    u.onboundary = (e) => this.onboundary?.({ name: e.name, charIndex: e.charIndex });
    u.onend = () => this.onend?.();
    u.onerror = (e) => this.onerror?.({ error: e.error });
    this.enunciado = u;
    window.speechSynthesis.speak(u);
  }
}

class FalaAudio implements FalaNarrada {
  onstart: FalaNarrada['onstart'] = null;
  onboundary: FalaNarrada['onboundary'] = null;
  onend: FalaNarrada['onend'] = null;
  onerror: FalaNarrada['onerror'] = null;
  private audio: HTMLAudioElement | null = null;
  private quadro = 0;
  private parada = false;

  constructor(
    private texto: string,
    private idioma: Idioma,
    private voz: VozNarrador,
    private opcoes: OpcoesAparelho,
  ) {}

  falar() {
    falaAtual = this;
    // pedaços tocados em sequência: os números têm áudio próprio (ver pecasDaFala)
    const pecas = pecasDaFala(this.texto, this.idioma);
    if (pecas.length === 0) {
      this.onend?.();
      return;
    }
    const pesos = pecas.map((p) => p.length + 2);
    const pesoTotal = pesos.reduce((s, p) => s + p, 0);

    // palavras do texto e o momento aproximado em que cada uma começa (proporcional ao tamanho)
    // num áudio só (parágrafo inteiro), a pausa da pontuação conta como tempo da palavra que vem antes; a última
    // palavra não tem pausa (o silêncio do fim é cortado na geração). Com vários pedaços (números) não há pausa a contar.
    const umAudio = pecas.length === 1;
    const palavras = [...this.texto.matchAll(/\S+/g)].map((m, i, todas) => {
      // palavra com número ("2,50"): pesa o que é dito ("dois cinquenta"), não as letras escritas; sem isto o destaque
      // chegava ao "€" uma ou duas palavras antes da voz
      const ditas = /\d/.test(m[0]) ? pecasDaFala(m[0], this.idioma) : [];
      let peso = ditas.length > 0 ? ditas.reduce((s, p) => s + p.length + 2, 0) : m[0].length + 2;
      if (umAudio && i < todas.length - 1) {
        if (FIM_DE_FRASE.test(m[0])) peso += PESO_PAUSA_FRASE;
        else if (VIRGULA.test(m[0])) peso += PESO_PAUSA_VIRGULA;
      }
      return { inicio: m.index ?? 0, peso };
    });
    const totalPalavras = palavras.reduce((s, p) => s + p.peso, 0);
    // a que pedaço de áudio cada palavra pertence (pelo meio da palavra na linha do tempo, com os mesmos pesos)
    const inicioPeca: number[] = [];
    pesos.reduce((s, p, i) => ((inicioPeca[i] = s / pesoTotal), s + p), 0);
    const palavrasDaPeca: number[][] = pecas.map(() => []);
    let somaPalavras = 0;
    palavras.forEach((p, j) => {
      const meio = (somaPalavras + p.peso / 2) / totalPalavras;
      somaPalavras += p.peso;
      let k = 0;
      for (let i = 0; i < pecas.length; i++) if (inicioPeca[i] <= meio) k = i;
      palavrasDaPeca[k].push(j);
    });
    let ultima = -1;
    let indicePeca = 0;
    const acompanhar = () => {
      const audio = this.audio;
      if (this.parada || !audio || !Number.isFinite(audio.duration) || audio.duration <= 0 || audio.readyState < 3) {
        this.quadro = requestAnimationFrame(acompanhar);
        return;
      }
      // cada pedaço só move o destaque entre as suas palavras e o destaque nunca volta: se a voz demora, ele espera
      const lista = palavrasDaPeca[indicePeca];
      if (lista.length === 0) {
        this.quadro = requestAnimationFrame(acompanhar);
        return;
      }
      const alvo = Math.min(audio.currentTime / audio.duration, 1) * lista.reduce((s, j) => s + palavras[j].peso, 0);
      let acumulado = 0;
      let indice = lista[0];
      for (const j of lista) {
        if (alvo >= acumulado) indice = j;
        acumulado += palavras[j].peso;
      }
      indice = Math.max(indice, ultima);
      if (indice !== ultima) {
        ultima = indice;
        this.onboundary?.({ name: 'word', charIndex: palavras[indice].inicio });
      }
      this.quadro = requestAnimationFrame(acompanhar);
    };

    let comecou = false;
    let caiu = false;
    const cair = (i: number) => {
      // sem áudio (arquivo ausente, serviço de voz indisponível...): o que falta é dito pela voz do aparelho
      if (this.parada || caiu) return;
      caiu = true;
      this.parar();
      this.parada = false;
      cancelAnimationFrame(this.quadro);
      if (!('speechSynthesis' in window)) {
        this.onerror?.({ error: 'audio-indisponivel' });
        return;
      }
      const resto = i === 0 ? this.texto : pecas.slice(i).join(' ');
      const reserva = new FalaAparelho(resto, this.idioma, this.opcoes);
      reserva.onstart = comecou ? null : this.onstart;
      reserva.onboundary = i === 0 ? this.onboundary : null;
      reserva.onend = this.onend;
      reserva.onerror = this.onerror;
      reserva.falar();
    };

    const urlDa = (texto: string) =>
      `${import.meta.env.BASE_URL}audio/${this.idioma}/${this.voz.id}/t/${hashTexto(texto)}.mp3?t=${encodeURIComponent(texto)}`;
    // pede já todos os pedaços: no servidor de testes os que ainda não existem são gerados ao mesmo tempo, em vez de um
    // por vez a cada número (que fazia a voz travar no número na primeira vez)
    for (let i = 1; i < pecas.length; i++) fetch(urlDa(pecas[i])).catch(() => {});

    const tocar = (i: number) => {
      indicePeca = i;
      const texto = pecas[i];
      const url = urlDa(texto);
      const audio = new Audio(url);
      audio.preservesPitch = true;
      audio.playbackRate = VELOCIDADE_AUDIO;
      this.audio = audio;
      audio.onplaying = () => {
        if (comecou) return;
        comecou = true;
        this.onstart?.();
        this.quadro = requestAnimationFrame(acompanhar);
      };
      audio.onended = () => {
        if (this.parada) return;
        if (i + 1 < pecas.length) {
          tocar(i + 1);
        } else {
          cancelAnimationFrame(this.quadro);
          this.onend?.();
        }
      };
      audio.onerror = () => cair(i);
      audio.play().catch(() => cair(i));
    };
    tocar(0);
  }

  parar() {
    this.parada = true;
    cancelAnimationFrame(this.quadro);
    if (this.audio) {
      this.audio.onplaying = this.audio.onended = this.audio.onerror = null;
      this.audio.pause();
      this.audio.removeAttribute('src');
      this.audio.load();
    }
  }
}

/** Cria a fala com a voz escolhida para a variante; sem escolha, com a voz do aparelho. */
export function criarFala(texto: string, idioma: Idioma, opcoes: OpcoesAparelho): FalaNarrada {
  const voz = vozEscolhida(idioma);
  return voz ? new FalaAudio(texto, idioma, voz, opcoes) : new FalaAparelho(texto, idioma, opcoes);
}

/** Pede já os áudios de um texto, para a fala sair sem demora quando for tocada (fica no cache do navegador). */
export function preCarregarFala(texto: string, idioma: Idioma): void {
  const voz = vozEscolhida(idioma);
  if (!voz) return;
  for (const peca of pecasDaFala(texto, idioma)) {
    fetch(`${import.meta.env.BASE_URL}audio/${idioma}/${voz.id}/t/${hashTexto(peca)}.mp3?t=${encodeURIComponent(peca)}`).catch(() => {});
  }
}
