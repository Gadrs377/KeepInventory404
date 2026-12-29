// Códigos 2D GS1 pela câmera (vídeo falso, leitor de verdade): a validade entra
// junto, e a embalagem com barras e código 2D conta uma vez só. As imagens vêm
// de codigos2d.json, geradas com bwip-js (não são fotos de embalagem).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { startServer, fakeVideo } from './harness.mjs';

const { chromium } = await import(process.env.PLAYWRIGHT || new URL('../../experiments/ocr/node_modules/playwright/index.mjs', import.meta.url).href);
const C = JSON.parse(await readFile(new URL('./codigos2d.json', import.meta.url)));
let server;
before(async () => { server = await startServer(); });
after(() => server.close());

// Código 2D em cima (se houver) e as barras embaixo (se houver), em 640×480.
function scene(matrix, bars) {
  const px = matrix ? Math.floor(200 / matrix.length) : 1;
  const [x0, y0, bx, by] = [220, 30, 130, 300];
  return (x, y) => {
    const m = matrix?.[Math.floor((y - y0) / px)]?.[Math.floor((x - x0) / px)];
    if (m === '1') return 20;
    if (bars && y >= by && y < by + 120 && bars[Math.floor((x - bx) / 4)] === '1') return 20;
    return 235;
  };
}

async function open(name, matrix, bars, { hash, stock }) {
  const file = await fakeVideo(name, scene(matrix, bars));
  const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${file}`] });
  const page = await (await browser.newContext({ viewport: { width: 393, height: 852 } })).newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('https://keepinventory-api.gabriel-gadrs377.workers.dev/**', (r) => r.fulfill({ json: { results: [] } }));
  await page.goto(`${server.url}/#/`);
  if (stock) await page.evaluate(async ([c, n]) => { await (await import('/js/store.js')).addStock(c, n, { name: 'Leite Integral 1L', area: 'cozinha', barcodes: [c] }); }, [C.codigo, stock]);
  await page.goto(`${server.url}/${hash}`);
  const state = () => page.evaluate(async (c) => {
    const s = await import('/js/store.js');
    return { qty: (await s.getProduct(c))?.qty, lots: (await s.lotsFor(c)).map((l) => [l.expiresAt, l.qty]) };
  }, C.codigo);
  return { browser, page, errors, state };
}

for (const [name, matrix, bars] of [['qr', C.qr, ''], ['datamatrix', C.dm, ''], ['qr-e-barras', C.qr, C.barras], ['datamatrix-e-barras', C.dm, C.barras]]) {
  test(`Guardar, ${name}: entra 1 com a validade`, async () => {
    const s = await open(name, matrix, bars, { hash: '#/entrada', stock: 1 });
    try {
      await s.page.waitForSelector('.last-card', { timeout: 15000 });
      assert.match(await s.page.textContent('.last-card [data-expiry]'), /Validade 04\/01\/2031/);
      await s.page.waitForTimeout(2500); // a embalagem continua na mira
      assert.deepEqual(await s.state(), { qty: 2, lots: [[C.validade, 1]] });
      await s.page.click('.last-card [data-step="-1"]');
      await s.page.waitForSelector('.last-card', { state: 'detached' });
      assert.deepEqual(await s.state(), { qty: 1, lots: [] });
      assert.deepEqual(s.errors, []);
    } finally { await s.browser.close(); }
  });
}

for (const [name, matrix] of [['só as barras', null], ['barras com um DataMatrix que não é GS1', C.outro]]) test(`${name}: entra sem data`, async () => {
  const s = await open('barras', matrix, C.barras, { hash: '#/entrada', stock: 1 });
  try {
    await s.page.waitForSelector('.last-card', { timeout: 15000 });
    assert.match(await s.page.textContent('.last-card [data-expiry]'), /Marcar validade/);
    assert.deepEqual(await s.state(), { qty: 2, lots: [] });
  } finally { await s.browser.close(); }
});

test('produto novo: a folha de guardar já vem com a data', async () => {
  const s = await open('novo', C.qr, '', { hash: '#/entrada' });
  try {
    await s.page.waitForFunction(() => /04\/01\/2031/.test(document.querySelector('.sheet [data-exp-value]')?.textContent || '')
      || (document.querySelector('.sheet [data-type-name]')?.click(), false), null, { timeout: 25000 });
    assert.deepEqual(s.errors, []);
  } finally { await s.browser.close(); }
});

test('modo Validade: vai direto para a confirmação', async () => {
  const s = await open('validade', C.dm, '', { hash: '#/validade', stock: 1 });
  try {
    await s.page.waitForSelector('.exp-confirm-page:not([hidden])', { timeout: 15000 });
    await s.page.click('.exp-confirm-page [data-done]');
    await s.page.waitForSelector('.screen-validade .receipt-line');
    assert.deepEqual(await s.state(), { qty: 1, lots: [[C.validade, 1]] });
    assert.deepEqual(s.errors, []);
  } finally { await s.browser.close(); }
});
