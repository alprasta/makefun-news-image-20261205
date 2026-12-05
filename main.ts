// news-image-20261205 — "The World, Saturday 5 December 2026".
// A program that draws one image summing up the world's news of Saturday
// 5 December 2026: the crypto crash deepens overnight to $42,000.
// Pure Node, standard library only, no network, no randomness: every run
// writes identical bytes.
//
//   node main.ts            (writes /output/entry.png, or $MAKEFUN_OUTPUT_DIR)
//
// Entry for the make.fun competition news-image-20261205.

import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { join } from 'node:path';

// ---------------------------------------------------------------------------
// 5x7 bitmap font, drawn from scratch for this entry.
// Each glyph is 7 rows of 5 bits ('#' = on). Only the characters the
// layout uses are defined; anything else renders as a blank.
// ---------------------------------------------------------------------------

const FONT = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ',': ['00000', '00000', '00000', '00000', '01100', '00100', '01000'],
  ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
  ';': ['00000', '01100', '01100', '00000', '01100', '00100', '01000'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '?': ['01110', '10001', '00001', '00010', '00100', '00000', '00100'],
  '-': ['00000', '00000', '00000', '01110', '00000', '00000', '00000'],
  $: ['00100', '01111', '10100', '01110', '00101', '11110', '00100'],
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  '(': ['00010', '00100', '01000', '01000', '01000', '00100', '00010'],
  ')': ['01000', '00100', '00010', '00010', '00010', '00100', '01000'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
  "'": ['00100', '00100', '01000', '00000', '00000', '00000', '00000'],
  '\u2022': ['00000', '00000', '01100', '01100', '01100', '00000', '00000'],
};

// ---------------------------------------------------------------------------
// Rasterizer: a 1024x1024 RGB buffer with rects, lines, discs and text.
// ---------------------------------------------------------------------------

const W = 1024;
const H = 1024;
const px = new Uint8Array(W * H * 3);

function rgb(hex) {
  return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
}

function setPx(x, y, c) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}

function fillRect(x, y, w, h, hex) {
  const c = rgb(hex);
  for (let j = y; j < y + h; j++) {
    for (let i = x; i < x + w; i++) setPx(i, j, c);
  }
}

// Blend a colour over the pixel at (x, y); a = 0..255.
function blendPx(x, y, hex, a) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  const r = (hex >> 16) & 255;
  const g = (hex >> 8) & 255;
  const b = hex & 255;
  px[i] = (px[i] * (255 - a) + r * a) / 255 | 0;
  px[i + 1] = (px[i + 1] * (255 - a) + g * a) / 255 | 0;
  px[i + 2] = (px[i + 2] * (255 - a) + b * a) / 255 | 0;
}

function drawLine(x0, y0, x1, y1, hex, thick) {
  const c = rgb(hex);
  const dx = x1 - x0;
  const dy = y1 - y0;
  const steps = Math.max(Math.abs(dx), Math.abs(dy));
  const half = Math.floor((thick - 1) / 2);
  for (let s = 0; s <= steps; s++) {
    const x = Math.round(x0 + (dx * s) / steps);
    const y = Math.round(y0 + (dy * s) / steps);
    for (let a = -half; a <= half; a++) {
      for (let b = -half; b <= half; b++) setPx(x + a, y + b, c);
    }
  }
}

function fillDisc(cx, cy, r, hex) {
  const c = rgb(hex);
  for (let y = cy - r; y <= cy + r; y++) {
    for (let x = cx - r; x <= cx + r; x++) {
      if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r) setPx(x, y, c);
    }
  }
}

function textWidth(s, scale) {
  return s.length * 6 * scale - scale;
}

function drawText(x, y, s, scale, hex, bold) {
  const c = rgb(hex);
  let cx = x;
  for (const ch of s) {
    const g = FONT[ch] || FONT[' '];
    for (let r = 0; r < 7; r++) {
      for (let col = 0; col < 5; col++) {
        if (g[r][col] === '1') {
          for (let dy = 0; dy < scale; dy++) {
            for (let dx = 0; dx < scale; dx++) {
              setPx(cx + col * scale + dx, y + r * scale + dy, c);
              if (bold) setPx(cx + col * scale + dx + 1, y + r * scale + dy, c);
            }
          }
        }
      }
    }
    cx += 6 * scale;
  }
}

function drawTextCentered(cx, y, s, scale, hex, bold) {
  drawText(cx - Math.floor(textWidth(s, scale) / 2), y, s, scale, hex, bold);
}

// Wrap text to lines that fit maxWidth at the given scale.
function wrapText(s, scale, maxWidth) {
  const words = s.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? cur + ' ' + w : w;
    if (textWidth(next, scale) <= maxWidth) {
      cur = next;
    } else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

// ---------------------------------------------------------------------------
// PNG encoder (zlib + CRC32, standard library only). Deterministic.
// ---------------------------------------------------------------------------

const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length);
  return out;
}

function encodePNG() {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// Layout: a dark "red day" front page. The judge has no news feed, so every
// story is named in plain text on the image itself.
// Palette: deep navy, white, crash red, grey. All text is set in the 5x7
// font above, scaled; nothing is loaded from disk or the network.
// ---------------------------------------------------------------------------

const INK = 0xF2F4F8; // near-white
const GREY = 0xB9C2D4; // light grey body text
const MUTED = 0x7C88A3; // dim labels
const RED = 0xE5484D; // crash red
const RED_BRIGHT = 0xFF5A5F;
const BG = 0x0A0E1A;
const PANEL = 0x121A2E;
const PANEL_LINE = 0x2A3550;

function draw() {
  fillRect(0, 0, W, H, BG);

  // Masthead.
  drawTextCentered(512, 28, 'THE WORLD', 8, INK, true);
  drawText(36, 96, 'SATURDAY 5 DECEMBER 2026', 2, GREY, false);
  const right = 'WORLD NEWS IN ONE IMAGE';
  drawText(988 - textWidth(right, 2), 96, right, 2, GREY, false);
  fillRect(36, 118, 952, 4, RED);

  // Kicker + headline.
  drawText(36, 134, 'MARKETS IN FREEFALL', 3, RED_BRIGHT, true);
  drawTextCentered(512, 166, 'BITCOIN CRASHES', 9, INK, true);
  drawTextCentered(512, 237, 'TO $42,000', 9, RED_BRIGHT, true);

  // Deck: the crash in one sentence.
  const deck = wrapText(
    "A QUANTUM WARNING, A JOBS MISS AND AN AI SELL-OFF SEND CRYPTO TO ITS LOWEST SINCE FEBRUARY 2024. ETHER FALLS TO $1,322.",
    2,
    952,
  );
  deck.forEach((line, i) => drawTextCentered(512, 316 + i * 22, line, 2, GREY, false));

  // Chart panel: BTC/USD plunges from $51,500 to $42,000, then bounces.
  const px0 = 36;
  const py0 = 366;
  const pw = 952;
  const ph = 218;
  fillRect(px0, py0, pw, ph, PANEL);
  drawLine(px0, py0, px0 + pw - 1, py0, PANEL_LINE, 1);
  drawLine(px0, py0 + ph - 1, px0 + pw - 1, py0 + ph - 1, PANEL_LINE, 1);
  drawLine(px0, py0, px0, py0 + ph - 1, PANEL_LINE, 1);
  drawLine(px0 + pw - 1, py0, px0 + pw - 1, py0 + ph - 1, PANEL_LINE, 1);
  // Gridlines.
  for (const gy of [py0 + 48, py0 + 96, py0 + 144]) {
    drawLine(px0 + 8, gy, px0 + pw - 9, gy, PANEL_LINE, 1);
  }
  drawText(px0 + 16, py0 + 12, 'BTC / USD - 24 HOURS', 2, MUTED, false);
  const startLabel = '$51,500';
  drawText(px0 + pw - 16 - textWidth(startLabel, 2), py0 + 12, startLabel, 2, GREY, true);
  const pts = [
    [60, 408], [150, 420], [240, 415], [330, 435], [420, 440], [510, 465],
    [600, 480], [690, 505], [780, 535], [870, 552], [960, 520],
  ];
  // Red area under the line.
  for (let s = 0; s < pts.length - 1; s++) {
    const [x0, y0] = pts[s];
    const [x1, y1] = pts[s + 1];
    for (let x = x0; x < x1; x++) {
      const y = Math.round(y0 + ((y1 - y0) * (x - x0)) / (x1 - x0));
      for (let yy = y; yy < py0 + ph - 2; yy++) blendPx(x, yy, RED, 26);
    }
  }
  for (let s = 0; s < pts.length - 1; s++) {
    drawLine(pts[s][0], pts[s][1], pts[s + 1][0], pts[s + 1][1], RED_BRIGHT, 4);
  }
  fillDisc(870, 552, 7, RED_BRIGHT);
  fillDisc(870, 552, 3, 0xFFFFFF);
  const lowLabel = '$42,000';
  drawText(870 - textWidth(lowLabel, 2) - 16, 566, lowLabel, 2, RED_BRIGHT, true);
  drawText(960 - textWidth('$45,250', 2), 500, '$45,250', 2, GREY, true);
  drawText(70, 556, '-14.6% IN 24H', 3, RED_BRIGHT, true);

  // Stats row: the three numbers that define the day.
  const stats = [
    ['BTC $42,000', 'LOWEST SINCE FEB 2024'],
    ['ETH $1,322', '-15% IN 24 HOURS'],
    ['FEAR: 4', 'RECORD LOW - EXTREME FEAR'],
  ];
  stats.forEach(([value, label], i) => {
    const bx = 36 + i * 324;
    fillRect(bx, 600, 304, 80, PANEL);
    drawLine(bx, 600, bx + 303, 600, PANEL_LINE, 1);
    drawLine(bx, 679, bx + 303, 679, PANEL_LINE, 1);
    drawLine(bx, 600, bx, 679, PANEL_LINE, 1);
    drawLine(bx + 303, 600, bx + 303, 679, PANEL_LINE, 1);
    drawTextCentered(bx + 152, 614, value, 4, INK, true);
    drawTextCentered(bx + 152, 652, label, 2, RED_BRIGHT, true);
  });

  // Three causes, three columns.
  const causes = [
    ['1. THE TRIGGER', 'NSA QUANTUM WARNING',
      'US SPY AGENCIES URGE A RUSH TO QUANTUM-PROOF CRYPTO. FEAR SPREADS TO BITCOIN.'],
    ['2. THE JOBS MISS', 'US PAYROLLS FALL',
      'NOVEMBER PAYROLLS FALL 6,000, AGAINST 90,000 EXPECTED. FIRST DROP IN FOUR MONTHS.'],
    ['3. THE AI SLIDE', 'OPENAI MISSES TARGET',
      'OPENAI FALLS SHORT OF REVENUE TARGETS, THE WALL STREET JOURNAL REPORTS. NASDAQ -2.6%.'],
  ];
  causes.forEach(([kicker, title, body], i) => {
    const cx = 36 + i * 324;
    fillRect(cx, 700, 304, 6, RED);
    drawText(cx, 714, kicker, 2, RED_BRIGHT, true);
    wrapText(title, 3, 304).forEach((line, j) => drawText(cx, 738 + j * 25, line, 3, INK, true));
    wrapText(body, 2, 304).forEach((line, j) => drawText(cx, 794 + j * 22, line, 2, GREY, false));
  });

  // Also today: the rest of the world's news in one strip.
  fillRect(36, 888, 952, 2, PANEL_LINE);
  drawText(36, 902, 'ALSO TODAY', 2, RED_BRIGHT, true);
  const also = wrapText(
    "KYIV STRIKES KILL 25, HIT GERMAN EMBASSY \u2022 SAROV NUCLEAR FIRE KILLS 5 \u2022 BOLTON JAILED 6 MONTHS \u2022 GUKESH DRAWS GAME 9 \u2022 RBI HIKES RATE TO 6% \u2022 LAGARDE TO LEAD WORLD ECONOMIC FORUM",
    2,
    952,
  );
  also.forEach((line, i) => drawText(36, 926 + i * 22, line, 2, GREY, false));

  // Footer.
  drawTextCentered(512, 996, 'SOURCES: WSJ, REUTERS, AP, BLOOMBERG, COINDESK - PRICES AS OF 5 DEC 2026', 2, MUTED, false);
}

draw();
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
const png = encodePNG();
writeFileSync(join(outDir, 'entry.png'), png);
console.error(`wrote ${join(outDir, 'entry.png')} (${png.length} bytes, ${W}x${H})`);
