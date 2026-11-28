/**
 * Página HTML para ouvir áudios do narrador, a versão antiga (git) e a nova lado a lado.
 *
 *   node scripts/comparar-audios.mjs --idioma pt-BR --saida <pasta> \
 *     --texto "Custa 2,50 €. Dê o troco ao cliente com as moedas e notas." --texto boca \
 *     --peca "euros. Dê o troco ao cliente com as moedas e notas." --extra "queijo -15%=C:/caminho/queijo.mp3"
 *
 * --texto  frase como aparece na tela: vira os pedaços de pecasDaFala (um por linha da tabela)
 * --peca   um pedaço literal, sem dividir (para ouvir um áudio antigo que já não é gerado)
 * --extra  "rótulo=arquivo.mp3": áudio solto, só na coluna "Agora"
 * --antes  revisão git da versão antiga (padrão HEAD)
 * --abrir  abre a página no Firefox
 * A página tem um player por áudio (para repetir um) e botões que tocam um a um, com pausa, destacando a linha:
 * só "agora", só "antes", ou tudo (antes, agora e outras opções de cada linha, depois a linha seguinte).
 * Escreve <saida>/index.html com os mp3 ao lado. Texto sem áudio novo aparece como "sem áudio".
 */
import { execFileSync, spawn } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';

const raiz = process.cwd();
const args = { idioma: 'pt-BR', saida: null, antes: 'HEAD', abrir: false, textos: [], pecas: [], extras: [] };
const lista = process.argv.slice(2);
for (let i = 0; i < lista.length; i++) {
  const a = lista[i];
  if (a === '--idioma') args.idioma = lista[++i];
  else if (a === '--saida') args.saida = lista[++i];
  else if (a === '--antes') args.antes = lista[++i];
  else if (a === '--abrir') args.abrir = true;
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
  try {
    const bytes = execFileSync('git', ['show', `${args.antes}:${relativo(h)}`], { cwd: raiz, maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] });
    writeFileSync(path.join(args.saida, 'audio', `${h}-antes.mp3`), bytes);
    antes = `audio/${h}-antes.mp3`;
  } catch { /* sem versão antiga */ }
  let agora = '';
  if (existsSync(path.join(raiz, relativo(h)))) {
    copyFileSync(path.join(raiz, relativo(h)), path.join(args.saida, 'audio', `${h}-agora.mp3`));
    agora = `audio/${h}-agora.mp3`;
  }
  return { rotulo: peca, antes, agora };
});
args.extras.forEach((e, i) => {
  const [rotulo, arquivo] = [e.slice(0, e.lastIndexOf('=')), e.slice(e.lastIndexOf('=') + 1)];
  copyFileSync(arquivo, path.join(args.saida, 'audio', `extra${i}.mp3`));
  linhas.push({ rotulo, antes: '', agora: `audio/extra${i}.mp3` });
});

const celula = (src, vazio) => (src ? `<audio controls preload="none" src="${src}"></audio>` : `<span class="vazio">${vazio}</span>`);
const html = `<!doctype html>
<html lang="pt"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Comparar áudios (${args.idioma}, ${voz})</title>
<style>
  body{font:16px system-ui,sans-serif;margin:16px;background:#fff;color:#111}
  table{border-collapse:collapse;width:100%;max-width:1100px}
  th,td{border-bottom:1px solid #ddd;padding:8px;text-align:left;vertical-align:middle}
  td:first-child{max-width:420px;word-break:break-word}
  .vazio{color:#888}
  tr.tocando{background:#fff3b0}
  audio{width:260px}
  button{font-size:16px;padding:8px 14px;margin:0 8px 12px 0}
</style>
<h1>${args.idioma} · ${voz}</h1>
<button onclick="tocar('agora')">▶ Validar um a um: agora</button><button onclick="tocar('antes')">▶ Um a um: antes</button><button onclick="tocar('linha')">▶ Tudo: antes e agora de cada linha</button><button onclick="parar()">■ Parar</button>
<label>pausa entre áudios <input id="pausa" type="number" value="1.5" min="0" step="0.5" style="width:4em"> s</label>
<table><tr><th>Pedaço</th><th>Antes (${escapar(args.antes)})</th><th>Agora</th></tr>
${linhas.map((l) => `<tr><td>${escapar(l.rotulo)}</td><td data-c="antes">${celula(l.antes, 'sem áudio antigo')}</td><td data-c="agora">${celula(l.agora, 'sem áudio')}</td></tr>`).join('\n')}
</table>
<script>
  let sessao = 0;
  function parar(){ sessao++; document.querySelectorAll('audio').forEach(a => a.pause()); document.querySelectorAll('tr.tocando').forEach(t => t.classList.remove('tocando')); }
  async function tocar(coluna){
    parar();
    const minha = sessao;
    // 'linha': todos os áudios de cada linha em ordem (antes, agora e outras opções), depois a linha seguinte
    const audios = coluna === 'linha' ? [...document.querySelectorAll('tr audio')] : [...document.querySelectorAll('td[data-c="' + coluna + '"] audio')];
    for (const a of audios) {
      if (minha !== sessao) return;
      const linha = a.closest('tr');
      linha.classList.add('tocando');
      linha.scrollIntoView({ block: 'center', behavior: 'smooth' });
      a.currentTime = 0;
      await new Promise(fim => { a.onended = fim; a.onpause = fim; a.play().catch(fim); });
      linha.classList.remove('tocando');
      if (minha !== sessao) return;
      await new Promise(r => setTimeout(r, Number(document.getElementById('pausa').value) * 1000));
    }
  }
</script>
</html>
`;
writeFileSync(path.join(args.saida, 'index.html'), html);
console.log(`${linhas.length} linhas: ${path.join(args.saida, 'index.html')}`);
if (args.abrir) {
  const firefox = path.join(process.env.LOCALAPPDATA ?? '', 'Microsoft', 'WindowsApps', 'firefox.exe');
  spawn(firefox, [`file:///${path.resolve(args.saida, 'index.html').replaceAll('\\', '/')}`], { detached: true, stdio: 'ignore' }).unref();
}
