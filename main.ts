// THE WORLD — Saturday 5 December 2026.
// A deterministic newspaper front page, drawn pixel by pixel with the Node
// standard library only. No network, no fonts, no image files: every letter
// comes from a small 5x7 bitmap alphabet defined further down, and the PNG
// bytes are assembled by hand (zlib from node:zlib, CRC32 computed here).
// Run it twice and the output bytes are identical.

import fs from "node:fs";
import zlib from "node:zlib";

const W = 1024;
const H = 1024;
const OUT = "/output/entry.png";

// ---- palette ----
const INK = [16, 18, 22];        // page background, near-black
const PANEL = [27, 31, 38];      // card background
const PANEL2 = [35, 40, 49];     // lighter card edge
const RED = [186, 18, 40];       // headline red
const RED_DARK = [124, 11, 25];  // mood-strip background
const PAPER = [245, 242, 234];   // main text, warm white
const MUTED = [155, 163, 173];   // secondary text
const GOLD = [214, 162, 25];     // chart line and accents
const GREEN = [48, 162, 92];     // bounce segment of the chart

// ---- pixel buffer: RGB, three bytes per pixel ----
const buf = Buffer.alloc(W * H * 3);

function paint(x, y, c) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  buf[i] = c[0];
  buf[i + 1] = c[1];
  buf[i + 2] = c[2];
}

function rect(x, y, w, h, c) {
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) paint(xx, yy, c);
  }
}

function hline(x0, x1, y, c, t = 1) {
  rect(x0, y, x1 - x0, t, c);
}

function vline(x, y0, y1, c, t = 1) {
  rect(x, y0, t, y1 - y0, c);
}

// Bresenham line, with a square brush of side t for thickness.
function line(x0, y0, x1, y1, c, t = 1) {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    rect(x - Math.floor(t / 2), y - Math.floor(t / 2), t, t, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}

// ---- CRC32 (PNG chunk checksums), table built at startup ----
const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c;
  }
  return table;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const sum = Buffer.alloc(4);
  sum.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, sum]);
}

// Assemble a valid PNG: signature, IHDR, one IDAT, IEND. Scanlines use
// filter type 0 (none), so the bytes depend only on the pixel buffer.
function encodePNG() {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    buf.copy(raw, y * (1 + W * 3) + 1, y * W * 3, (y + 1) * W * 3);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type 2 = truecolour RGB
  ihdr[10] = 0; // compression: deflate
  ihdr[11] = 0; // filter: adaptive (we only emit 0)
  ihdr[12] = 0; // interlace: none
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---- 5x7 bitmap font ----
// Each glyph is 7 rows of 5 cells; "#" is ink, "." is empty. Uppercase
// letters, digits and the punctuation this page needs. Drawn at any integer
// scale by stamping sc x sc blocks per cell.
const FONT = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".####", "#....", "#....", "#....", "#....", "#....", ".####"],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".####", "#....", "#....", "#.###", "#...#", "#...#", ".###."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "#####"],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "##..#", "#.#.#", "#..##", "#..##", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"],
  X: ["#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  "0": [".###.", "#..##", "#.#.#", "#.#.#", "##..#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  "3": ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "...#.", "..#..", "..#..", "..#.."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
  ".": [".....", ".....", ".....", ".....", ".....", ".##..", ".##.."],
  ",": [".....", ".....", ".....", ".....", ".##..", ".##..", ".#..."],
  ":": [".....", ".##..", ".##..", ".....", ".##..", ".##..", "....."],
  ";": [".....", ".##..", ".##..", ".....", ".##..", ".##..", ".#..."],
  "'": ["..#..", "..#..", ".#...", ".....", ".....", ".....", "....."],
  "-": [".....", ".....", ".....", "#####", ".....", ".....", "....."],
  "/": ["....#", "....#", "...#.", "..#..", ".#...", "#....", "#...."],
  $: ["..#..", ".####", "#.#.#", ".###.", "..#.#", "####.", "..#.."],
  "%": ["##..#", "##.#.", "...#.", "..#..", ".#...", "#.##.", "#..##"],
  "(": ["...##", "..#..", ".#...", ".#...", ".#...", "..#..", "...##"],
  ")": ["##...", "..#..", "...#.", "...#.", "...#.", "..#..", "##..."],
  "!": ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."],
  "?": [".###.", "#...#", "....#", "...#.", "..#..", ".....", "..#.."],
  "&": [".##..", "#..#.", "#..#.", ".#...", "#.#.#", "#..#.", ".##.#"],
  "+": [".....", "..#..", "..#..", "#####", "..#..", "..#..", "....."],
  ">": ["#....", ".#...", "..#..", "...#.", "..#..", ".#...", "#...."],
  "<": ["....#", "...#.", "..#..", ".#...", "..#..", "...#.", "....#"],
  "=": [".....", ".....", "#####", ".....", "#####", ".....", "....."],
};

// Advance per character is 6 cells (5 glyph + 1 gap), scaled.
function textWidth(s, sc) {
  if (!s.length) return 0;
  return s.length * 6 * sc - sc;
}

function drawText(x, y, s, sc, color, align = "left") {
  s = s.toUpperCase();
  const w = textWidth(s, sc);
  let cx = x;
  if (align === "center") cx = x - Math.floor(w / 2);
  if (align === "right") cx = x - w;
  for (let i = 0; i < s.length; i++) {
    const g = FONT[s[i]];
    if (!g) continue; // unknown character: blank advance
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        if (g[r][c] === "#") {
          rect(cx + i * 6 * sc + c * sc, y + r * sc, sc, sc, color);
        }
      }
    }
  }
}

// Greedy word wrap to a pixel width at the given scale.
function wrap(text, maxW, sc) {
  const words = text.split(" ");
  const lines = [];
  let cur = "";
  for (const w of words) {
    const test = cur ? cur + " " + w : w;
    if (textWidth(test, sc) <= maxW || !cur) cur = test;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

// ---- masthead ----
function drawMasthead() {
  rect(0, 0, W, 10, RED);
  drawText(36, 30, "THE WORLD", 9, PAPER);
  drawText(700, 36, "RED DAY ON", 3, RED);
  drawText(700, 64, "THE MARKETS", 3, RED);
  drawText(36, 112, "SATURDAY 5 DECEMBER 2026", 3, MUTED);
  drawText(988, 116, "BTC $45,250 - ETH $1,322", 2, GOLD, "right");
  rect(36, 140, 952, 2, PANEL2);
}

// ---- lead story ----
function drawLead() {
  drawText(36, 158, "BITCOIN CRASHES", 7, RED);
  drawText(36, 216, "TO $42,000", 7, PAPER);
  // stat box on the right
  rect(700, 158, 288, 112, RED_DARK);
  rect(700, 158, 288, 4, RED);
  drawText(716, 176, "LOWEST SINCE", 2, PAPER);
  drawText(716, 202, "FEB 2024", 4, GOLD);
  drawText(716, 240, "DOWN 2/3 FROM PEAK", 2, MUTED);
  const sub = "LOWEST SINCE FEBRUARY 2024, DOWN ABOUT TWO-THIRDS FROM ITS OCTOBER 2025 PEAK, BEFORE A BOUNCE TO ABOUT $45,250. ETHER FALLS TO $1,322.";
  const lines = wrap(sub, 952, 2);
  lines.forEach((ln, i) => drawText(36, 292 + i * 22, ln, 2, MUTED));
}

// ---- the day's plunge, as a chart ----
function drawChart() {
  const px = 36;
  const py = 344;
  const pw = 952;
  const ph = 196;
  rect(px, py, pw, ph, PANEL);
  rect(px, py, pw, 2, PANEL2);
  drawText(px + 16, py + 12, "BITCOIN / USD - THE DAY'S PLUNGE", 2, GOLD);

  const cx0 = 116;
  const cx1 = 964;
  const cy0 = 384;
  const cy1 = 512;
  const lo = 40000;
  const hi = 53000;
  const pxOf = (t) => Math.round(cx0 + t * (cx1 - cx0));
  const pyOf = (p) => Math.round(cy1 - ((p - lo) / (hi - lo)) * (cy1 - cy0));

  // horizontal gridlines and price labels
  for (const p of [42000, 45000, 48000, 51000]) {
    const y = pyOf(p);
    hline(cx0, cx1, y, PANEL2, 1);
    drawText(108, y - 6, "$" + p.toLocaleString("en-US"), 2, MUTED, "right");
  }
  // time labels under the axis
  const times = ["00:00", "06:00", "12:00", "18:00", "24:00"];
  times.forEach((t, i) => {
    const x = pxOf(i / 4);
    drawText(x, cy1 + 8, t, 2, MUTED, "center");
    vline(x, cy1, cy1 + 4, MUTED, 1);
  });

  // the plunge, then the bounce
  const pts = [
    [0.0, 51500],
    [0.18, 50200],
    [0.36, 48600],
    [0.55, 46900],
    [0.72, 44800],
    [0.88, 42000],
    [1.0, 45250],
  ];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const col = i === pts.length - 2 ? GREEN : RED;
    line(pxOf(a[0]), pyOf(a[1]), pxOf(b[0]), pyOf(b[1]), col, 4);
  }
  for (const [t, p] of pts) {
    rect(pxOf(t) - 4, pyOf(p) - 4, 8, 8, PAPER);
  }
  drawText(pxOf(0) + 14, pyOf(51500) - 22, "$51,500", 2, GOLD);
  drawText(pxOf(0.88) - 65, pyOf(42000) + 8, "LOW $42,000", 2, RED);
  drawText(pxOf(1) - 92, pyOf(45250) - 26, "$45,250", 2, GREEN);
}

// ---- three cause columns ----
function drawColumns() {
  const cols = [
    {
      kick: "THE TRIGGER",
      head: "NSA QUANTUM WARNING",
      body: "US SPY AGENCIES URGE A RUSH TO QUANTUM-PROOF CRYPTOGRAPHY. FEAR SPREADS TO BITCOIN.",
    },
    {
      kick: "THE JOBS MISS",
      head: "US PAYROLLS FALL",
      body: "NOVEMBER PAYROLLS FALL 6,000 AGAINST 90,000 EXPECTED - THE FIRST DROP IN FOUR MONTHS.",
    },
    {
      kick: "THE AI SLIDE",
      head: "OPENAI MISSES TARGET",
      body: "OPENAI FALLS SHORT OF ITS REVENUE TARGETS, THE WALL STREET JOURNAL REPORTS. NASDAQ -2.6%.",
    },
  ];
  cols.forEach((col, i) => {
    const x = 36 + i * 326;
    const y = 556;
    const w = 300;
    const h = 216;
    rect(x, y, w, h, PANEL);
    rect(x, y, w, 5, RED);
    drawText(x + 16, y + 18, col.kick, 2, RED);
    const headLines = wrap(col.head, w - 32, 3);
    headLines.forEach((ln, j) => drawText(x + 16, y + 44 + j * 26, ln, 3, PAPER));
    const bodyLines = wrap(col.body, w - 32, 2);
    bodyLines.forEach((ln, j) => drawText(x + 16, y + 102 + j * 20, ln, 2, MUTED));
  });
}

// ---- mood strip: fear, liquidations, ETF outflows ----
function drawMood() {
  const y = 788;
  rect(36, y, 952, 100, RED_DARK);
  drawText(56, y + 5, "4", 13, PAPER);
  drawText(140, y + 18, "FEAR & GREED INDEX", 3, PAPER);
  drawText(140, y + 50, "LOWEST EVER", 3, GOLD);
  vline(500, y + 12, y + 88, [200, 60, 75], 2);
  const lines = wrap(
    "MORE THAN $1 BILLION IN LEVERAGED POSITIONS LIQUIDATED IN 24 HOURS. US SPOT BITCOIN ETFS SEE A RECORD $715.6 MILLION OF OUTFLOWS.",
    440,
    2,
  );
  lines.forEach((ln, i) => drawText(524, y + 12 + i * 19, ln, 2, PAPER));
}

// ---- also today ----
function drawAlsoToday() {
  drawText(36, 904, "ALSO TODAY", 3, RED);
  rect(36, 930, 952, 2, PANEL2);
  const left = [
    "KYIV STRIKES KILL 25 AND HIT THE GERMAN EMBASSY",
    "FIRE AT SAROV NUCLEAR CENTRE KILLS 5",
    "JOHN BOLTON JAILED FOR SIX MONTHS",
  ];
  const right = ["GUKESH DRAWS GAME 9", "RBI HIKES TO 6%", "LAGARDE TO LEAD THE WEF"];
  const drawList = (items, x, w) => {
    items.forEach((item, i) => {
      const y = 938 + i * 34;
      rect(x, y + 3, 8, 8, RED);
      const lines = wrap(item, w - 16, 2);
      lines.forEach((ln, j) => drawText(x + 16, y + j * 15, ln, 2, PAPER));
    });
  };
  drawList(left, 36, 460);
  drawList(right, 524, 464);
}

// ---- build the page ----
function draw() {
  rect(0, 0, W, H, INK);
  drawMasthead();
  drawLead();
  drawChart();
  drawColumns();
  drawMood();
  drawAlsoToday();
}

function main() {
  draw();
  fs.mkdirSync("/output", { recursive: true });
  fs.writeFileSync(OUT, encodePNG());
  console.log("wrote " + OUT);
}

main();
