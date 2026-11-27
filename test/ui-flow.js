// Fluxo interativo no Chromium: tocar, gerar, editar beat, importar texto, Maestro, exportar.
const { chromium } = require('playwright');
const path = require('path');
const out = process.argv[2] || '/tmp/lofi-shots';
require('fs').mkdirSync(out, { recursive: true });
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.goto('file://' + path.join(__dirname, '..', 'src', 'index.html'));
  await page.waitForSelector('#nav .nav-btn');

  // 1) tocar: tempo avanca e medidor mexe
  await page.click('#btnPlay');
  await page.waitForTimeout(2500);
  const t1 = await page.textContent('#tNow');
  ok(t1 !== '0:00', 'reproducao avanca o relogio (' + t1 + ')');
  ok((await page.textContent('#btnPlay')).includes('❚❚'), 'botao vira pausa');
  await page.click('#btnPlay');

  // 2) gerar faixa pelo assistente
  await page.click('.chip:has-text("Chuvoso")');
  await page.click('button:has-text("Gerar faixa")');
  await page.waitForTimeout(400);
  ok((await page.inputValue('#projName')).includes('Chuvoso'), 'faixa gerada com clima escolhido');

  // 3) harmonia: grafia com bemois em tom de bemol
  await page.click('#nav .nav-btn:has-text("Harmonia")');
  const keyBtns = await page.$$eval('.keys button', (b) => b.length);
  ok(keyBtns === 12, '12 botoes de tom');
  const first = await page.textContent('.prog .names');
  console.log('   1a progressao:', first);

  // 4) beats: editar grade cria copia; importar texto
  await page.click('#nav .nav-btn:has-text("Beats")');
  await page.click('.cell >> nth=3');
  await page.waitForTimeout(300);
  ok((await page.textContent('.beat-layout')).includes('Meu beat'), 'editar beat do banco cria copia "Meu beat"');
  await page.fill('textarea[aria-label="Texto do beat"]', 'nome: Teste Texto\nbpm: 80\nkick: X.......x.o.....\nsnare: ....X.......X...\nhat: x.x.x.x.x.x.x.x.');
  await page.click('button:has-text("Importar texto")');
  await page.waitForTimeout(300);
  ok((await page.inputValue('input[aria-label="Nome do beat"]')) === 'Teste Texto', 'beat importado por texto selecionado');
  await page.fill('textarea[aria-label="Texto do beat"]', 'kick: ZZZ');
  await page.click('button:has-text("Importar texto")');
  await page.waitForTimeout(200);
  ok((await page.textContent('.beat-layout')).includes('Caracteres inválidos'), 'texto invalido mostra erro claro');
  await page.screenshot({ path: path.join(out, 'beats2.png') });

  // 5) estrutura: adicionar secao e duplicar
  await page.click('#nav .nav-btn:has-text("Estrutura")');
  const n0 = await page.$$eval('.sec-row', (e) => e.length);
  await page.click('.chip:has-text("+ Respiro")');
  const n1 = await page.$$eval('.sec-row', (e) => e.length);
  ok(n1 === n0 + 1, 'adicionar secao (' + n0 + '→' + n1 + ')');

  // 6) Maestro: chat e desfazer
  await page.fill('#maestro input[aria-label="Pedir ao Maestro"]', 'mais lento e em la menor');
  await page.press('#maestro input[aria-label="Pedir ao Maestro"]', 'Enter');
  await page.waitForTimeout(300);
  ok((await page.textContent('#maestro .chat-log')).includes('tom A menor'), 'Maestro entende "em la menor"');
  await page.click('#btnUndo');
  await page.waitForTimeout(200);

  // 7) mix: slider ao vivo
  await page.click('#nav .nav-btn:has-text("Mix")');
  await page.screenshot({ path: path.join(out, 'mix.png') });

  // 8) exportar (faixa curta) via download no navegador
  await page.click('#nav .nav-btn:has-text("Criar")');
  await page.click('button:has-text("Surpreenda-me")');
  await page.evaluate(() => { const S = LoFi.UI.S; S.project.sections = S.project.sections.slice(0, 2); S.project.sections.forEach(s => s.bars = 4); LoFi.UI.change({}); });
  await page.click('#btnExport');
  await page.selectOption('.modal select', '32000');
  const dl = page.waitForEvent('download', { timeout: 120000 });
  await page.click('.modal button:has-text("Exportar")');
  const d = await dl;
  const p = '/home/claude/export-test.wav';
  await d.saveAs(p);
  const st = require('fs').statSync(p);
  ok(st.size > 200000, 'WAV exportado no navegador (' + (st.size / 1024).toFixed(0) + ' KB)');
  const head = require('fs').readFileSync(p).subarray(0, 12).toString('ascii');
  ok(head.startsWith('RIFF') && head.endsWith('WAVE'), 'cabecalho RIFF/WAVE valido');
  await page.screenshot({ path: path.join(out, 'export.png') });

  ok(errors.length === 0, 'sem erros de console/pagina' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();
})().catch((e) => { console.error('FAIL', e); process.exit(2); });
