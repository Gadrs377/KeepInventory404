// Códigos 2D GS1 (QR Code novo e DataMatrix): código do produto e validade.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseGs1 } from '../js/gs1.js';

const G = '07891000100103'; // GTIN de 14 do código 7891000100103
const ok = (text, expiresAt = '', code = '7891000100103') => assert.deepEqual(parseGs1(text), { code, expiresAt }, text);

test('QR Code GS1 Digital Link, com e sem validade', () => {
  ok(`https://id.gs1.org/01/${G}?17=270104`, '2027-01-04');
  ok(`https://marca.com.br/p/01/${G}/10/L0425/21/99?15=271200`, '2027-12-31');
  ok(`https://id.gs1.org/01/${G}/10/17270104`);
  ok('https://id.gs1.org/01/7891000100103?17=280200', '2028-02-29');
  ok(`https://id.gs1.org/01/${G}?17=270104&15=261231`, '2027-01-04');
});
test('DataMatrix: campos em qualquer ordem, lote e registro da Anvisa', () => {
  ok(`01${G}1727010410L17280101`, '2027-01-04');
  ok(`\x1d01${G}7131234567890123\x1d21ABC17\x1d17270131\x1d10L1`, '2027-01-31');
  ok(`]d201${G}10L0425\x1d17270104`, '2027-01-04');
  ok(`(01)${G}(17)270104(10)L1`, '2027-01-04');
  ok(`01${G}10L17270104`); // sem separador, é tudo lote
});
test('o que não é GS1, ou não confere, não vira produto nem data', () => {
  for (const t of ['', '7891000100103', 'https://marca.com.br/promo', 'https://x.br/01/02', 'https://id.gs1.org/01/07891000100104',
    'https://www.sefaz.rs.gov.br/NFCE/NFCE-COM.aspx?p=43261012345678901234650010000000011000000010|3|1', '0107891000100104' + '17270104', 'WIFI:S:casa;;']) {
    assert.equal(parseGs1(t), null, t);
  }
  ok(`https://id.gs1.org/01/${G}?17=271304`);
  ok(`https://id.gs1.org/01/${G}?17=270230`);
});
test('EAN-8, UPC e caixa fechada saem como nas barras', () => {
  ok('https://id.gs1.org/01/00000096385074', '', '96385074');
  ok('https://id.gs1.org/01/00036000291452', '', '036000291452');
  ok('https://id.gs1.org/01/17891000100100', '', '17891000100100');
});
