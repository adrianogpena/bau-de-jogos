/**
 * Página HTML para ouvir áudios do narrador, a versão antiga (git) e a nova lado a lado.
 *
 *   node scripts/comparar-audios.mjs --idioma pt-BR --saida <pasta> \
 *     --texto "Custa 2,50 €. Dê o troco ao cliente com as moedas e notas." --texto boca \
 *     --peca "euros. Dê o troco ao cliente com as moedas e notas." --extra "queijo -15%=C:/caminho/queijo.mp3"
 *
 * --texto  frase como aparece na tela: vira os pedaços de pecasDaFala (um por linha da tabela)
 * --peca   um pedaço literal, sem dividir (para ouvir um áudio antigo que já não é gerado)
 * --extra  "rótulo=arquivo.mp3": áudio solto, em uma linha própria (só o áudio A)
 * --antes  revisão git da versão antiga (padrão HEAD)
 * --opcao  "pasta": áudios novos extras (repetível); a pasta tem <hash>.mp3 dos mesmos pedaços. Os áudios novos de cada
 *          pedaço seguem A, B, C... na mesma linha: A = arquivo atual do projeto (se existir), B, C... = as opções
 * --sem-antes  sem comparação (não consulta o git). Sem --opcao também, a página é só aprova/reprova de cada áudio
 * --titulo   título da página (padrão: idioma e voz)
 * --abrir  abre a página no Firefox
 * Dois modos. Simples (sem git e sem --opcao): cada áudio é aprovado ou reprovado. Comparação: Antes (git) e os áudios
 * novos A, B, C... na mesma linha; marcar o(s) aprovado(s) (um = escolhido, vários = em decisão, nenhum com comentário =
 * todos reprovados). Um botão ▶ por áudio, comentário por linha, rodadas, filtro, repetir, velocidade e "Copiar resultado".
 * Escreve <saida>/index.html com os mp3 ao lado. Texto sem áudio novo aparece como "sem áudio".
 */
import { execFileSync, spawn } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';

const raiz = process.cwd();
const args = { idioma: 'pt-BR', saida: null, antes: 'HEAD', abrir: false, comparar: true, titulo: null, opcoes: [], textos: [], pecas: [], extras: [] };
const lista = process.argv.slice(2);
for (let i = 0; i < lista.length; i++) {
  const a = lista[i];
  if (a === '--idioma') args.idioma = lista[++i];
  else if (a === '--saida') args.saida = lista[++i];
  else if (a === '--antes') args.antes = lista[++i];
  else if (a === '--abrir') args.abrir = true;
  else if (a === '--opcao') { const v = lista[++i]; const k = v.indexOf('='); const nome = k < 0 ? '' : v.slice(0, k); args.opcoes.push({ pasta: k < 0 || nome.includes('/') || nome.includes(':') ? v : v.slice(k + 1) }); }
  else if (a === '--sem-antes') args.comparar = false;
  else if (a === '--titulo') args.titulo = lista[++i];
  else if (a === '--texto') args.textos.push(lista[++i]);
  else if (a === '--peca') args.pecas.push(lista[++i]);
  else if (a === '--extra') args.extras.push(lista[++i]);
  else throw new Error(`Argumento desconhecido: ${a}`);
}
if (!args.saida) throw new Error('Informe --saida <pasta>');

const vozes = JSON.parse(readFileSync(path.join(raiz, 'src/compartilhado/vozes-narrador.json'), 'utf8')).vozes;
const voz = vozes.find((v) => v.variante === args.idioma).id;
const servidor = await createServer({
  root: raiz, configFile: false, logLevel: 'error',
  server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] },
});
const { pecasDaFala } = await servidor.ssrLoadModule('/src/compartilhado/pecasDaFala.ts');
const { hashTexto } = await servidor.ssrLoadModule('/src/compartilhado/hashTexto.ts');
await servidor.close();

mkdirSync(path.join(args.saida, 'audio'), { recursive: true });
const pecas = [...new Set([...args.textos.flatMap((t) => pecasDaFala(t, args.idioma)), ...args.pecas])];
const relativo = (h) => `public/audio/${args.idioma}/${voz}/t/${h}.mp3`;
const escapar = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

const linhas = pecas.map((peca) => {
  const h = hashTexto(peca);
  let antes = '';
  if (args.comparar) try {
    const bytes = execFileSync('git', ['show', `${args.antes}:${relativo(h)}`], { cwd: raiz, maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] });
    writeFileSync(path.join(args.saida, 'audio', `${h}-antes.mp3`), bytes);
    antes = `audio/${h}-antes.mp3`;
  } catch { /* sem versão antiga */ }
  let agora = '';
  if (existsSync(path.join(raiz, relativo(h)))) {
    copyFileSync(path.join(raiz, relativo(h)), path.join(args.saida, 'audio', `${h}-agora.mp3`));
    agora = `audio/${h}-agora.mp3`;
  }
  const opcoes = {};
  args.opcoes.forEach((o, i) => {
    const f = path.join(o.pasta, `${h}.mp3`);
    if (existsSync(f)) { copyFileSync(f, path.join(args.saida, 'audio', `${h}-o${i}.mp3`)); opcoes[`o${i}`] = `audio/${h}-o${i}.mp3`; }
  });
  return { rotulo: peca, antes, agora, opcoes };
});
args.extras.forEach((e, i) => {
  const [rotulo, arquivo] = [e.slice(0, e.lastIndexOf('=')), e.slice(e.lastIndexOf('=') + 1)];
  copyFileSync(arquivo, path.join(args.saida, 'audio', `extra${i}.mp3`));
  linhas.push({ rotulo, antes: '', agora: `audio/extra${i}.mp3`, opcoes: {} });
});

const titulo = escapar(args.titulo ?? `${args.idioma} · ${voz}`);
// Dois modos. Simples: só os áudios que existem (sem git e sem opções) e cada um é aprovado ou reprovado.
// Comparação: Antes (git) e os áudios novos de cada pedaço, que seguem A, B, C... conforme a quantidade.
const simples = !args.comparar && args.opcoes.length === 0;
const letra = (i) => String.fromCharCode(65 + i);
const novosDe = (l) => [l.agora, ...args.opcoes.map((_, i) => l.opcoes[`o${i}`])].filter(Boolean);
const maxNovos = Math.max(1, ...linhas.map((l) => novosDe(l).length));
const colunas = simples
  ? [{ chave: 'a0', nome: 'Áudio' }]
  : [...(args.comparar ? [{ chave: 'antes', nome: 'Antes' }] : []), ...Array.from({ length: maxNovos }, (_, i) => ({ chave: `a${i}`, nome: letra(i) }))];
const celulasDe = (l) => [
  ...(args.comparar ? [{ chave: 'antes', nome: 'Antes', src: l.antes, vazio: 'sem áudio antigo' }] : []),
  ...(novosDe(l).length ? novosDe(l) : ['']).map((src, i) => ({ chave: `a${i}`, nome: simples ? 'Áudio' : letra(i), src, vazio: 'sem áudio' })),
];
const html = `<!doctype html>
<html lang="pt"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${titulo}</title>
<style>
  :root{--fundo:#f5f6f8;--cartao:#fff;--texto:#1b1f24;--suave:#6b7280;--linha:#e3e6ea;--azul:#2563eb;--ok:#16a34a;--ok-fundo:#e6f6ec;--ruim:#dc2626;--ruim-fundo:#fdeaea;--meio:#b45309;--meio-fundo:#fdf3e1;--toca:#fff3b0}
  @media (prefers-color-scheme:dark){:root{--fundo:#14171b;--cartao:#1d2127;--texto:#e8eaed;--suave:#9aa3ad;--linha:#2d333b;--azul:#5b8def;--ok:#4ade80;--ok-fundo:#16301f;--ruim:#f87171;--ruim-fundo:#3a1b1b;--meio:#fbbf24;--meio-fundo:#3a2f12;--toca:#4a4210}}
  *{box-sizing:border-box}
  body{font:16px/1.4 system-ui,sans-serif;margin:0;background:var(--fundo);color:var(--texto)}
  header{position:sticky;top:0;z-index:5;background:var(--cartao);border-bottom:1px solid var(--linha);padding:8px 16px;box-shadow:0 2px 6px #0001}
  h1{font-size:17px;margin:0 0 6px}
  h1 small{font-weight:400;color:var(--suave);font-size:13px;margin-left:8px}
  .barra{display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center;margin-top:6px}
  button,select,textarea,input{font:inherit;color:var(--texto)}
  button{padding:7px 12px;border-radius:8px;border:1px solid var(--linha);background:var(--cartao);cursor:pointer}
  button:hover:not(:disabled){filter:brightness(.95)}
  button:disabled{opacity:.4;cursor:default}
  button.ativo{background:var(--azul);border-color:var(--azul);color:#fff}
  #parar.parado{background:var(--ruim);border-color:var(--ruim);color:#fff;opacity:1}
  #estado{font-size:14px;font-weight:600;color:var(--suave);min-width:8em}
  #estado.tocando{color:var(--azul)}
  select,input[type=number]{padding:5px 6px;border-radius:6px;border:1px solid var(--linha);background:var(--cartao)}
  label{color:var(--suave);font-size:14px;display:inline-flex;gap:6px;align-items:center}
  #resumo{margin-left:auto;font-size:14px;color:var(--suave)}
  #resumo b{color:var(--texto)}
  .sep{width:1px;height:22px;background:var(--linha)}
  main{padding:12px 16px 40px;max-width:1100px;margin:0 auto}
  .linha{background:var(--cartao);border:1px solid var(--linha);border-left:6px solid var(--linha);border-radius:10px;padding:10px 12px;margin:0 0 10px}
  .linha.escolhido{border-left-color:var(--ok)}
  .linha.decisao{border-left-color:var(--meio)}
  .linha.reprovado{border-left-color:var(--ruim)}
  .linha.tocando{outline:3px solid #eab308}
  .linha.oculta{display:none}
  .topo{display:flex;justify-content:space-between;gap:12px;align-items:baseline}
  .texto{font-size:17px;word-break:break-word}
  .selo{font-size:13px;font-weight:600;white-space:nowrap;color:var(--suave)}
  .escolhido .selo{color:var(--ok)}.decisao .selo{color:var(--meio)}.reprovado .selo{color:var(--ruim)}
  .anterior{font-size:13px;color:var(--suave);margin-top:2px}
  .botoes{display:flex;flex-wrap:wrap;align-items:center;gap:8px 6px;margin-top:8px}
  .botoes .rot{font-size:13px;color:var(--suave);margin-right:2px}
  .play{min-width:92px;display:inline-flex;gap:6px;align-items:center;justify-content:center}
  .play small{color:var(--suave);font-size:12px}
  .play.tocando{background:var(--toca);border-color:#eab308}
  .play .ic::before{content:"▶"}
  .play.tocando .ic::before{content:"■"}
  .sel{min-width:56px;font-weight:600}
  .sel.marcado{background:var(--ok);border-color:var(--ok);color:#fff}
  .sel.ruim.marcado{background:var(--ruim);border-color:var(--ruim)}
  .linha.decisao .sel.marcado{background:var(--meio);border-color:var(--meio)}
  textarea.coment{width:100%;margin-top:8px;min-height:38px;padding:6px 8px;border-radius:8px;border:1px solid var(--linha);background:var(--cartao);resize:vertical}
  audio{display:none}
  @media (max-width:560px){#resumo{margin-left:0;width:100%}}
</style>
<header>
  <h1>${titulo}${args.comparar ? `<small>Antes = git ${escapar(args.antes)} · A = arquivo atual do projeto, B, C… = opções</small>` : ''}</h1>
  <div class="barra">
    ${simples
      ? `<button data-modo="a0" onclick="tocar('a0')">▶ Um a um</button>`
      : colunas.map((c) => `<button data-modo="${c.chave}" onclick="tocar('${c.chave}')">▶ ${escapar(c.nome)}</button>`).join('') + `<button data-modo="linha" onclick="tocar('linha')">▶ Tudo, linha a linha</button>`}
    <button id="parar" onclick="parar()" disabled>■ Parar</button><span id="estado">Parado</span>
  </div>
  <div class="barra">
    <label>pausa <input id="pausa" type="number" value="1" min="0" step="0.5" style="width:4em"> s</label>
    <label>repetir <select id="rep"><option>1</option><option>2</option><option>3</option></select>×</label>
    <label>velocidade <select id="vel"><option value="0.75">0,75×</option><option value="1" selected>1×</option><option value="1.25">1,25×</option></select></label>
    <label>mostrar <select id="filtro" onchange="aplicarFiltro()"><option value="todos">todos</option><option value="novo">não testados</option><option value="reprovado">${simples ? 'reprovados' : 'todos reprovados'}</option>${simples ? '' : '<option value="decisao">em decisão</option>'}<option value="escolhido">${simples ? 'aprovados' : 'escolhidos'}</option></select></label>
    <span id="resumo"></span>
  </div>
  <div class="barra">
    <label>${simples ? 'marcar' : 'escolher'} em todas as linhas visíveis <select id="colTodos">${simples ? '<option value="Aprovado">✓ Aprovar</option><option value="Reprovado">✗ Reprovar</option>' : colunas.map((c) => `<option value="${escapar(c.nome)}">${escapar(c.nome)}</option>`).join('')}</select></label>
    <button onclick="escolherTodos()">Aplicar</button><button onclick="limpar()">Limpar rodada</button>
    <span class="sep"></span>
    <button onclick="copiar()">Copiar resultado</button>
    <span class="sep"></span>
    <span id="rodada" style="font-size:14px;font-weight:600"></span><button id="nova" onclick="novaRodada()">Nova rodada</button>
    <span id="aviso" style="color:var(--suave);font-size:14px"></span>
  </div>
</header>
<main>
${linhas.map((l) => {
  const cels = celulasDe(l);
  const temAudio = cels.some((c) => c.src);
  return `<section class="linha" data-rotulo="${escapar(l.rotulo)}">
  <div class="topo"><div class="texto">${escapar(l.rotulo)}</div><div class="selo"></div></div>
  <div class="anterior"></div>
  <div class="botoes">
    <span class="rot">Ouvir:</span>
${cels.map((c) => c.src
    ? `    <span class="cel" data-c="${c.chave}"><button class="play" title="Ouvir ${escapar(c.nome)}" onclick="ouvir(this)"><span class="ic"></span>${escapar(c.nome)} <small class="dur"></small></button><audio preload="metadata" src="${c.src}"></audio></span>`
    : `    <span class="cel" data-c="${c.chave}"><button class="play" disabled>${escapar(c.nome)} <small>${c.vazio}</small></button></span>`).join('\n')}
    <span class="sep"></span>
    <span class="rot">${simples ? 'Resultado:' : 'Aprovado:'}</span>
${simples
    ? `    <button class="sel" data-n="Aprovado"${temAudio ? '' : ' disabled'} onclick="escolher(this)">✓ Aprovar</button>
    <button class="sel ruim" data-n="Reprovado"${temAudio ? '' : ' disabled'} onclick="escolher(this)">✗ Reprovar</button>`
    : cels.map((c) => `    <button class="sel" data-n="${escapar(c.nome)}"${c.src ? '' : ' disabled'} onclick="escolher(this)">${escapar(c.nome)}</button>`).join('\n')}
  </div>
  <textarea class="coment" rows="1" placeholder="Comentário (o que ouviu; se nenhum serve, por que não melhorou…)" oninput="comentar(this)"></textarea>
</section>`;
}).join('\n')}
</main>
<script>
  const SIMPLES = ${simples};
  const chave = 'comparar-audios:v3:' + location.pathname;
  let est = { atual: 1, rodadas: { 1: { m: {}, c: {} } } };
  try { const salvo = JSON.parse(localStorage.getItem(chave) || 'null'); if (salvo && salvo.rodadas) est = salvo; } catch {}
  const linhas = [...document.querySelectorAll('.linha')];
  const rod = n => est.rodadas[n || est.atual];
  const mk = (l, nome) => l.dataset.rotulo + '|' + nome;
  const botoesSel = l => [...l.querySelectorAll('button.sel:not(:disabled)')];
  const escolhidas = (l, r) => botoesSel(l).filter(b => r.m[mk(l, b.dataset.n)]).map(b => b.dataset.n);
  // simples: Aprovado ou Reprovado. Comparação: um marcado = escolhido; vários = em decisão;
  // nenhum com comentário = todos reprovados; nenhum sem comentário = não testado.
  function situacao(l, r){
    const e = escolhidas(l, r);
    if (SIMPLES) return e.includes('Aprovado') ? 'escolhido' : e.includes('Reprovado') ? 'reprovado' : 'novo';
    if (e.length === 1) return 'escolhido';
    if (e.length > 1) return 'decisao';
    return r.c[l.dataset.rotulo] ? 'reprovado' : 'novo';
  }
  function descricao(l, r){
    const e = escolhidas(l, r), com = r.c[l.dataset.rotulo], s = situacao(l, r);
    const c = com ? ' — “' + com + '”' : '';
    if (SIMPLES) return (s === 'escolhido' ? 'aprovado' : s === 'reprovado' ? 'reprovado' : 'não testado') + c;
    if (s === 'escolhido') return e[0] + c;
    if (s === 'decisao') return e.join(' ou ') + ' (em decisão)' + c;
    if (s === 'reprovado') return 'todos reprovados' + c;
    return 'não testado';
  }
  function salvar(){ try { localStorage.setItem(chave, JSON.stringify(est)); } catch {} }
  function desenhar(){
    const r = rod();
    const n = { escolhido: 0, decisao: 0, reprovado: 0, novo: 0 };
    for (const l of linhas) {
      const e = escolhidas(l, r), s = situacao(l, r);
      n[s]++;
      for (const b of l.querySelectorAll('button.sel')) b.classList.toggle('marcado', e.includes(b.dataset.n));
      for (const c of ['escolhido', 'decisao', 'reprovado']) l.classList.toggle(c, s === c);
      l.querySelector('.selo').textContent = s === 'novo' ? 'não testado' : s === 'escolhido' ? '✓ ' + (SIMPLES ? 'aprovado' : e[0]) : s === 'decisao' ? 'em decisão: ' + e.join(', ') : '✗ ' + (SIMPLES ? 'reprovado' : 'todos reprovados');
      const t = l.querySelector('textarea'), v = r.c[l.dataset.rotulo] || '';
      if (t.value !== v && document.activeElement !== t) t.value = v;
      const ant = est.atual > 1 && rod(est.atual - 1) ? 'Rodada ' + (est.atual - 1) + ': ' + descricao(l, rod(est.atual - 1)) : '';
      l.querySelector('.anterior').textContent = ant;
    }
    document.getElementById('resumo').innerHTML = SIMPLES
      ? '<b>' + n.escolhido + '</b> aprovados · <b>' + n.reprovado + '</b> reprovados · <b>' + n.novo + '</b> não testados'
      : '<b>' + n.escolhido + '</b> escolhidos · <b>' + n.decisao + '</b> em decisão · <b>' + n.reprovado + '</b> reprovados · <b>' + n.novo + '</b> não testados';
    document.getElementById('rodada').textContent = 'Rodada ' + est.atual;
  }
  function aplicarFiltro(){
    const f = document.getElementById('filtro').value, r = rod();
    for (const l of linhas) l.classList.toggle('oculta', !(f === 'todos' || situacao(l, r) === f));
  }
  function escolher(b){
    const l = b.closest('.linha'), k = mk(l, b.dataset.n), r = rod();
    if (r.m[k]) delete r.m[k];
    else {
      if (SIMPLES) for (const o of botoesSel(l)) delete r.m[mk(l, o.dataset.n)];
      r.m[k] = true;
    }
    salvar(); desenhar();
  }
  function escolherTodos(){
    const nome = document.getElementById('colTodos').value, r = rod();
    for (const l of linhas) {
      if (l.classList.contains('oculta') || !botoesSel(l).some(b => b.dataset.n === nome)) continue;
      for (const b of botoesSel(l)) { const k = mk(l, b.dataset.n); if (b.dataset.n === nome) r.m[k] = true; else delete r.m[k]; }
    }
    salvar(); desenhar();
  }
  function limpar(){ est.rodadas[est.atual] = { m: {}, c: {} }; salvar(); desenhar(); }
  function comentar(t){
    const r = rod(), k = t.closest('.linha').dataset.rotulo;
    if (t.value) r.c[k] = t.value; else delete r.c[k];
    salvar(); desenhar();
  }
  let confirmando = null;
  function novaRodada(){
    const b = document.getElementById('nova');
    if (!confirmando) {
      b.textContent = 'Confirmar nova rodada?';
      confirmando = setTimeout(() => { b.textContent = 'Nova rodada'; confirmando = null; }, 3000);
      return;
    }
    clearTimeout(confirmando); confirmando = null; b.textContent = 'Nova rodada';
    est.atual++; est.rodadas[est.atual] = { m: {}, c: {} };
    salvar(); desenhar(); aplicarFiltro();
    aviso('Rodada ' + est.atual + ' iniciada; a anterior aparece em cada linha.');
  }
  function aviso(t){ document.getElementById('aviso').textContent = t; }
  async function copiar(){
    const r = rod();
    const texto = ['Rodada ' + est.atual].concat(linhas.map(l => '- ' + l.dataset.rotulo + ': ' + descricao(l, r))).join('\\n');
    const abertas = linhas.filter(l => ['decisao', 'novo'].includes(situacao(l, r))).length;
    const fim = abertas ? 'Copiado. Ainda sem resultado final: ' + abertas + '.' : 'Copiado. Todas com resultado.';
    try { await navigator.clipboard.writeText(texto); aviso(fim); }
    catch {
      const t = document.createElement('textarea'); t.value = texto; document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); aviso(fim); } catch { aviso('Não consegui copiar.'); }
      t.remove();
    }
  }
  const velocidade = () => Number(document.getElementById('vel').value);
  function duracao(a){
    const d = a.closest('.cel').querySelector('.dur');
    if (d && isFinite(a.duration)) d.textContent = a.duration.toFixed(1).replace('.', ',') + ' s';
  }
  document.querySelectorAll('audio').forEach(a => {
    const cel = a.closest('.cel');
    if (a.readyState >= 1) duracao(a);
    a.addEventListener('loadedmetadata', () => duracao(a));
    a.addEventListener('play', () => { a.playbackRate = velocidade(); cel.querySelector('.play').classList.add('tocando'); });
    for (const ev of ['pause', 'ended']) a.addEventListener(ev, () => cel.querySelector('.play').classList.remove('tocando'));
  });
  document.getElementById('vel').addEventListener('change', () => document.querySelectorAll('audio').forEach(a => { a.playbackRate = velocidade(); }));
  function ouvir(b){
    const a = b.closest('.cel').querySelector('audio');
    const estavaTocando = !a.paused;
    parar();
    if (!estavaTocando) { a.currentTime = 0; a.play().catch(() => {}); }
  }
  let sessao = 0;
  function estado(modo, texto){
    document.querySelectorAll('button[data-modo]').forEach(b => b.classList.toggle('ativo', b.dataset.modo === modo));
    const e = document.getElementById('estado'); e.textContent = texto; e.classList.toggle('tocando', !!modo);
    const p = document.getElementById('parar'); p.disabled = !modo; p.classList.remove('parado');
  }
  function parar(){
    sessao++; estado(null, 'Parado');
    document.querySelectorAll('.linha.tocando').forEach(t => t.classList.remove('tocando'));
    document.querySelectorAll('audio').forEach(a => a.pause());
    const p = document.getElementById('parar'); p.classList.add('parado'); p.disabled = false;
    setTimeout(() => { p.classList.remove('parado'); p.disabled = true; }, 1500);
  }
  async function tocar(col){
    parar();
    const minha = sessao;
    aplicarFiltro();
    // 'linha': todos os áudios de cada linha em ordem das colunas, depois a linha seguinte
    const audios = [...document.querySelectorAll(col === 'linha' ? '.linha:not(.oculta) audio' : '.linha:not(.oculta) .cel[data-c="' + col + '"] audio')];
    const reps = Number(document.getElementById('rep').value);
    const total = audios.length * reps;
    let n = 0;
    estado(col, total ? 'Tocando 1/' + total : 'Nada para tocar');
    for (const a of audios) {
      const linha = a.closest('.linha');
      for (let i = 0; i < reps; i++) {
        if (minha !== sessao) return;
        estado(col, 'Tocando ' + (++n) + '/' + total);
        linha.classList.add('tocando');
        linha.scrollIntoView({ block: 'center', behavior: 'smooth' });
        a.currentTime = 0; a.playbackRate = velocidade();
        await new Promise(fim => { a.onended = fim; a.onpause = fim; a.play().catch(fim); });
        linha.classList.remove('tocando');
        if (minha !== sessao) return;
        await new Promise(r => setTimeout(r, Number(document.getElementById('pausa').value) * 1000));
      }
    }
    if (minha === sessao) estado(null, 'Concluído');
  }
  desenhar(); aplicarFiltro();
</script>
</html>
`;
writeFileSync(path.join(args.saida, 'index.html'), html);
console.log(`${linhas.length} linhas: ${path.join(args.saida, 'index.html')}`);
if (args.abrir) {
  const firefox = path.join(process.env.LOCALAPPDATA ?? '', 'Microsoft', 'WindowsApps', 'firefox.exe');
  spawn(firefox, [`file:///${path.resolve(args.saida, 'index.html').replaceAll('\\', '/')}`], { detached: true, stdio: 'ignore' }).unref();
}
