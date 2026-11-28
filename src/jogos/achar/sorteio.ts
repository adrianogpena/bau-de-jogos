import type { AreaLivre, ItemCena, Posicao } from './tipos';

export function embaralhar<T>(lista: T[]): T[] {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

/** Item com o lugar sorteado para esta rodada. */
export interface ItemPosto {
  item: ItemCena;
  pos: Required<Pick<Posicao, 'x' | 'y' | 'camada' | 'giro'>>;
}

/** Sorteia a posição de cada item entre as permitidas, sem nunca sobrepor outro item. */
export function sortearPosicoes(itens: ItemCena[], alvos: ItemCena[], area?: AreaLivre): ItemPosto[] {
  const postos: ItemPosto[] = [];
  const sobrepoe = (x: number, y: number, largura: number) =>
    postos.some((o) => {
      const meio = (largura + o.item.largura) / 2;
      return Math.abs(x - o.pos.x) < meio && Math.abs(y - o.pos.y) < meio * 1.33;
    });
  const pos = (p: Posicao) => ({ x: p.x, y: p.y, camada: p.camada ?? 0, giro: p.giro ?? Math.round(Math.random() * 20 - 10) });

  // Alvos primeiro (precisam ficar tocáveis); dentro de cada grupo, quem tem menos opções escolhe antes.
  const grupo = (lista: ItemCena[]) => embaralhar(lista).sort((a, b) => a.posicoes.length - b.posicoes.length);
  const enfeites = itens.filter((i) => !alvos.includes(i));
  for (const item of [...grupo(alvos), ...grupo(enfeites)]) {
    const eAlvo = alvos.includes(item);
    const livres = item.posicoes.filter((p) => !sobrepoe(p.x, p.y, item.largura));
    if (livres.length > 0) {
      postos.push({ item, pos: pos(livres[Math.floor(Math.random() * livres.length)]) });
      continue;
    }
    // Sem lugar livre entre os permitidos: tenta um ponto livre qualquer da área.
    let achou: Posicao | null = null;
    if (area) {
      for (let t = 0; t < 300 && !achou; t++) {
        const x = area.x1 + Math.random() * (area.x2 - area.x1);
        const y = area.y1 + Math.random() * (area.y2 - area.y1);
        if (!sobrepoe(x, y, item.largura)) achou = { x: Math.round(x), y: Math.round(y) };
      }
    }
    if (achou) postos.push({ item, pos: pos(achou) });
    // Sem lugar nenhum: o enfeite some desta rodada; o alvo vai para um lugar permitido (nunca falta).
    else if (eAlvo) postos.push({ item, pos: pos(item.posicoes[Math.floor(Math.random() * item.posicoes.length)]) });
  }
  return postos;
}

/** Um lugar livre para um item entre os permitidos (ou na área livre), sem sobrepor os postos dados; null se não houver. */
export function lugarLivre(item: ItemCena, postos: ItemPosto[], area?: AreaLivre): ItemPosto['pos'] | null {
  const sobrepoe = (x: number, y: number) =>
    postos.some((o) => {
      const meio = (item.largura + o.item.largura) / 2;
      return Math.abs(x - o.pos.x) < meio && Math.abs(y - o.pos.y) < meio * 1.33;
    });
  const pronta = (p: Posicao) => ({ x: p.x, y: p.y, camada: p.camada ?? 0, giro: p.giro ?? Math.round(Math.random() * 20 - 10) });
  const livres = item.posicoes.filter((p) => !sobrepoe(p.x, p.y));
  if (livres.length > 0) return pronta(livres[Math.floor(Math.random() * livres.length)]);
  if (area) {
    for (let t = 0; t < 300; t++) {
      const x = area.x1 + Math.random() * (area.x2 - area.x1);
      const y = area.y1 + Math.random() * (area.y2 - area.y1);
      if (!sobrepoe(x, y)) return pronta({ x: Math.round(x), y: Math.round(y) });
    }
  }
  return null;
}
