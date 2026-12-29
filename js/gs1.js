// Códigos 2D no padrão GS1: o QR Code novo das embalagens (GS1 Digital Link) e
// o DataMatrix das caixas de remédio. Trazem o código do produto e, às vezes,
// a validade. QR Code comum (site, promoção, nota fiscal) devolve null.

import { checkDigitOk } from './lookup.js';

const GS = '\x1d';

// GTIN de 14 números -> o código que as barras da mesma embalagem mostram.
function toBarcode(gtin) {
  if (!/^(\d{8}|\d{12,14})$/.test(gtin) || /^0+$/.test(gtin) || !checkDigitOk(gtin)) return '';
  const g = gtin.padStart(14, '0');
  if (g.startsWith('000000')) return g.slice(6);
  if (g.startsWith('00')) return g.slice(2);
  return g.startsWith('0') ? g.slice(1) : g;
}

// AAMMDD -> AAAA-MM-DD. Dia 00 quer dizer o fim do mês.
function toIso(v) {
  const m = /^(\d{2})(\d{2})(\d{2})/.exec(v || '');
  if (!m) return '';
  const [y, mo] = [2000 + Number(m[1]), Number(m[2])];
  if (mo < 1 || mo > 12) return '';
  const last = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  const d = Number(m[3]) || last;
  return d > last ? '' : `${y}-${m[2]}-${String(d).padStart(2, '0')}`;
}

// 17: validade; 7003: validade com hora; 15: consumir de preferência antes de.
function result(ai) {
  const code = toBarcode(ai['01'] || '');
  return code ? { code, expiresAt: toIso(ai['17']) || toIso(ai['7003']) || toIso(ai['15']) } : null;
}

function fromLink(text) {
  let u;
  try { u = new URL(text); } catch { return null; }
  const parts = u.pathname.split('/').filter(Boolean);
  const at = parts.findIndex((p, i) => p === '01' && /^\d{8,14}$/.test(parts[i + 1] || ''));
  if (at < 0) return null;
  const ai = {};
  for (let i = at; i + 1 < parts.length; i += 2) ai[parts[i]] = parts[i + 1];
  for (const [k, v] of u.searchParams) if (/^\d{2,4}$/.test(k)) ai[k] = v;
  return result(ai);
}

// Tamanho do identificador e do valor; valor 0 vai até o separador.
function shape(s) {
  const two = s.slice(0, 2);
  if (two === '00') return [2, 18];
  if (/^0[123]$/.test(two)) return [2, 14];
  if (/^1[1-9]$/.test(two)) return [2, 6];
  if (two === '20') return [2, 2];
  if (/^3[1-6]$/.test(two)) return [4, 6];
  if (two === '41') return [3, 13];
  if (/^(39|43|70|8\d)$/.test(two)) return [4, 0];
  if (/^(23|24|25|40|42|71)$/.test(two)) return [3, 0];
  return [2, 0];
}

function fromElements(raw) {
  const s = raw.replace(/^\](?:d2|Q3|C1|e0)/, '').replace(/^\x1d/, '');
  const ai = {};
  if (s.startsWith('(01)')) {
    for (const m of s.matchAll(/\((\d{2,4})\)([^(]*)/g)) ai[m[1]] = m[2].replaceAll(GS, '');
    return result(ai);
  }
  if (!/^01\d{14}/.test(s)) return null;
  let i = 0;
  while (i < s.length) {
    if (s[i] === GS) { i += 1; continue; }
    const [k, n] = shape(s.slice(i));
    const key = s.slice(i, i + k);
    if (!/^\d+$/.test(key)) break;
    let end = n ? i + k + n : s.indexOf(GS, i);
    if (end < 0) end = s.length;
    ai[key] = s.slice(i + k, end);
    i = end;
  }
  return result(ai);
}

/** { code, expiresAt } (expiresAt '' quando o código não traz) ou null. */
export function parseGs1(text) {
  const t = String(text || '').trim();
  return /^https?:\/\//i.test(t) ? fromLink(t) : fromElements(t);
}
