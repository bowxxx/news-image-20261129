// Sunday 29 November 2026 — "The World in One Day" (Node 22, standard library only).
// main.ts draws the whole front page itself: a tiny raster canvas, a 5x7 bitmap
// font, and a from-scratch PNG encoder. No network, no randomness, no clock:
// every run writes byte-identical output to /output/entry.png
// (or $MAKEFUN_OUTPUT_DIR outside the grader).
//
// Stories (all reported on the morning of Sunday 29 November 2026):
//  HERO  Spain votes in a snap general election — 38.7m voters, all 350 seats,
//        176 for a majority; polls put Feijoo's PP ~31% first, PP+Vox above 176.
//  AFGHANISTAN  Blast at a mining-explosives depot beside a school in Asadabad,
//        Kunar: 10 killed, 110 wounded, most of them children.
//  LOS ANGELES  Magnitude 5.0 quake off Manhattan Beach; tremors felt across LA,
//        no major damage reported.
//  ISRAEL  Netanyahu offers rival Eisenkot the first turn as PM in a unity
//        rotation; coalition talks set for today.
//  DAVIS CUP  Spain beat Britain 2-0 in Bologna; Alcaraz stars as Spain reach
//        the final.
//  MYANMAR  Witnesses report three days of airstrikes killed about 60,
//        including 21 at a wedding in Moe Bye. NOT INDEPENDENTLY VERIFIED.
//  OPEC+  Ministers meet today to discuss 2027 supply.

import { mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { deflateSync } from 'node:zlib';
import { join } from 'node:path';

const W = 1024;
const H = 1024;

// ---- palette: newsprint on warm paper ----
const PAPER = [248, 244, 233];
const INK = [25, 25, 25];
const RED = [166, 30, 30];
const GOLD = [217, 164, 65];
const BLUE = [31, 78, 121];
const GREY = [107, 107, 107];
const LIGHT = [232, 224, 204];
const WHITE = [255, 255, 255];

// ---- 5x7 bitmap font: A-Z, 0-9 and punctuation; every row is five '1'/'0' chars ----
const FONT: Record<string, string[]> = {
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
  W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'],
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
  '?': ['01110', '10001', '00001', '00110', '00100', '00000', '00100'],
  "'": ['00100', '00100', '01000', '00000', '00000', '00000', '00000'],
  '"': ['01010', '01010', '00000', '00000', '00000', '00000', '00000'],
  '-': ['00000', '00000', '00000', '01110', '00000', '00000', '00000'],
  '(': ['00010', '00100', '01000', '01000', '01000', '00100', '00010'],
  ')': ['01000', '00100', '00010', '00010', '00010', '00100', '01000'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'],
  '+': ['00000', '00100', '00100', '01110', '00100', '00100', '00000'],
  '=': ['00000', '00000', '11111', '00000', '11111', '00000', '00000'],
  '*': ['00000', '10101', '01110', '10101', '00000', '00000', '00000'],
  '#': ['01010', '01010', '11111', '01010', '11111', '01010', '01010'],
  '@': ['01110', '10001', '10111', '10101', '10110', '10000', '01110'],
  '[': ['01110', '01000', '01000', '01000', '01000', '01000', '01110'],
  ']': ['01110', '00010', '00010', '00010', '00010', '00010', '01110'],
  _: ['00000', '00000', '00000', '00000', '00000', '00000', '11111'],
  $: ['00100', '01111', '10100', '01110', '00101', '11110', '00100'],
  '•': ['00000', '00000', '01100', '01100', '00000', '00000', '00000'],
};

// ---- raster canvas ----
class Canvas {
  data = new Uint8Array(W * H * 3);
  constructor() {
    for (let i = 0; i < W * H; i++) {
      this.data[i * 3] = PAPER[0];
      this.data[i * 3 + 1] = PAPER[1];
      this.data[i * 3 + 2] = PAPER[2];
    }
  }
  px(x: number, y: number, c: number[]): void {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 3;
    this.data[i] = c[0];
    this.data[i + 1] = c[1];
    this.data[i + 2] = c[2];
  }
  fillRect(x: number, y: number, w: number, h: number, c: number[]): void {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) this.px(xx, yy, c);
  }
  hline(x: number, y: number, w: number, c: number[], t = 1): void {
    this.fillRect(x, y, w, t, c);
  }
  vline(x: number, y: number, h: number, c: number[], t = 1): void {
    this.fillRect(x, y, t, h, c);
  }
  line(x0: number, y0: number, x1: number, y1: number, c: number[], t = 1): void {
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    let x = x0;
    let y = y0;
    for (;;) {
      this.fillRect(x - Math.floor(t / 2), y - Math.floor(t / 2), t, t, c);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x += sx; }
      if (e2 <= dx) { err += dx; y += sy; }
    }
  }
  disc(cx: number, cy: number, r: number, c: number[]): void {
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
      if (x * x + y * y <= r * r) this.px(cx + x, cy + y, c);
    }
  }
  ring(cx: number, cy: number, r: number, c: number[], t = 2): void {
    for (let a = 0; a < 360; a++) {
      const rad = (a * Math.PI) / 180;
      for (let k = 0; k < t; k++) {
        this.px(Math.round(cx + (r - k) * Math.cos(rad)), Math.round(cy + (r - k) * Math.sin(rad)), c);
      }
    }
  }
  // One line of text at (x, y); scale s makes each glyph 6s wide, 7s tall.
  text(s: string, x: number, y: number, sc: number, c: number[]): void {
    const up = s.toUpperCase();
    let cx = x;
    for (const ch of up) {
      const g = FONT[ch] ?? FONT['?'];
      for (let r = 0; r < 7; r++) {
        const row = g[r];
        for (let col = 0; col < 5; col++) {
          if (row[col] === '1') this.fillRect(cx + col * sc, y + r * sc, sc, sc, c);
        }
      }
      cx += 6 * sc;
    }
  }
  textW(s: string, sc: number): number {
    return s.toUpperCase().length * 6 * sc - sc;
  }
  textCentered(s: string, cx: number, y: number, sc: number, c: number[]): void {
    this.text(s, cx - Math.floor(this.textW(s, sc) / 2), y, sc, c);
  }
  // Greedy word wrap; returns the lines.
  wrap(s: string, maxW: number, sc: number): string[] {
    const words = s.toUpperCase().split(' ');
    const lines: string[] = [];
    let cur = '';
    for (const w of words) {
      const test = cur === '' ? w : cur + ' ' + w;
      if (this.textW(test, sc) <= maxW) cur = test;
      else {
        if (cur !== '') lines.push(cur);
        cur = w;
      }
    }
    if (cur !== '') lines.push(cur);
    return lines;
  }
}

// ---- CRC32 (PNG chunk checksums) ----
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function encodePNG(cv: Canvas): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    Buffer.from(cv.data.buffer, y * W * 3, W * 3).copy(raw, y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type 2 (RGB)
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// ---- the front page ----
const MX = 30; // side margin
const CW = W - 2 * MX; // content width

function drawPoster(): Canvas {
  const cv = new Canvas();

  // Masthead
  cv.textCentered('THE WORLD IN ONE DAY', W / 2, 34, 8, INK);
  cv.hline(MX, 108, CW, INK, 2);
  cv.text('SUNDAY 29 NOVEMBER 2026', MX, 120, 3, RED);
  const right = 'ONE DAY  •  ONE PAGE  •  THE WORLD';
  cv.text(right, W - MX - cv.textW(right, 2), 124, 2, GREY);
  cv.hline(MX, 146, CW, INK, 5);
  cv.hline(MX, 156, CW, INK, 1);

  // ---- HERO ----
  let y = 178;
  cv.text('SPAIN DECIDES', MX, y, 3, RED);
  y += 30;
  cv.text('SPAIN VOTES', MX, y, 12, INK);
  y += 92;
  const deck = cv.wrap('38.7M VOTERS CHOOSE ALL 350 SEATS IN A SNAP ELECTION AS THE RIGHT LEADS THE POLLS', CW, 3);
  for (const ln of deck) {
    cv.text(ln, MX, y, 3, INK);
    y += 26;
  }

  // Hero visual strip: ballot box (left) + poll chart (right)
  const vy = 366;
  const bx = MX + 30;
  const by = vy + 18;
  // ballot paper above the slot, with a red tick
  cv.fillRect(bx + 62, by - 34, 46, 40, WHITE);
  cv.hline(bx + 62, by - 34, 46, INK, 2);
  cv.hline(bx + 62, by + 6, 46, INK, 2);
  cv.vline(bx + 62, by - 34, 40, INK, 2);
  cv.vline(bx + 108, by - 34, 40, INK, 2);
  cv.line(bx + 70, by - 14, bx + 80, by - 2, RED, 3);
  cv.line(bx + 80, by - 2, bx + 100, by - 28, RED, 3);
  // slot, then the box in Spanish stripes: red, gold, red
  cv.fillRect(bx + 40, by + 2, 90, 8, INK);
  cv.fillRect(bx, by + 10, 170, 22, RED);
  cv.fillRect(bx, by + 32, 170, 44, GOLD);
  cv.fillRect(bx, by + 76, 170, 22, RED);
  cv.hline(bx, by + 10, 170, INK, 2);
  cv.hline(bx, by + 98, 170, INK, 2);
  cv.vline(bx, by + 10, 88, INK, 2);
  cv.vline(bx + 170, by + 10, 88, INK, 2);
  cv.text('THE BALLOT BOX', bx - 6, by + 108, 2, GREY);
  // poll chart: RTVE polling average, October
  const cx0 = 420;
  cv.text('POLLS: PP 31%  •  PSOE 27%  •  VOX 19%', cx0, vy, 2, INK);
  cv.text('PP+VOX PROJECTED 199 OF 350 SEATS', cx0, vy + 20, 2, RED);
  const base = vy + 124;
  const bars: [string, number, number[]][] = [
    ['PP', 31, RED],
    ['PSOE', 27, BLUE],
    ['VOX', 19, [46, 125, 50]],
  ];
  let bx2 = cx0;
  for (const [name, v, col] of bars) {
    const hgt = Math.round((v / 31) * 62);
    cv.fillRect(bx2, base - hgt, 74, hgt, col);
    cv.text(v + '%', bx2 + 8, base - hgt - 18, 2, INK);
    cv.text(name, bx2 + 8, base + 6, 2, INK);
    bx2 += 104;
  }
  cv.hline(cx0, base, 300, INK, 2);
  cv.hline(MX, 516, CW, INK, 2);

  // ---- STORY GRID: 2 columns x 3 rows ----
  const rows = [528, 676, 824];
  const colX = [MX, MX + 482];
  const cellW = 470;
  const cellH = 140;
  const stories: [string, string, string, (cv: Canvas, x: number, y: number) => void][] = [
    ['AFGHANISTAN', 'SCHOOL BLAST KILLS 10, WOUNDS 110',
      'BLAST AT A MINING-EXPLOSIVES DEPOT BESIDE A SCHOOL IN ASADABAD, KUNAR. MOST OF THE WOUNDED ARE CHILDREN.', iconBurst],
    ['CALIFORNIA', 'M5.0 QUAKE RATTLES LOS ANGELES',
      'TREMORS FROM A QUAKE OFF MANHATTAN BEACH FELT ACROSS LOS ANGELES. NO MAJOR DAMAGE REPORTED.', iconQuake],
    ['ISRAEL', 'NETANYAHU OFFERS RIVAL FIRST TURN AS PM',
      'UNITY TALKS SET FOR TODAY AS NETANYAHU PROPOSES A ROTATION WITH EISENKOT GOING FIRST.', iconTalks],
    ['DAVIS CUP', 'SPAIN INTO DAVIS CUP FINAL AFTER 2-0 WIN',
      'ALCARAZ STARS IN BOLOGNA AS SPAIN BEAT BRITAIN 2-0. JODAR AND ALCARAZ BOTH WIN IN STRAIGHT SETS.', iconTennis],
    ['MYANMAR', 'AIRSTRIKES KILL ABOUT 60, WITNESSES SAY',
      'THREE DAYS OF STRIKES, INCLUDING 21 AT A WEDDING IN MOE BYE. NOT INDEPENDENTLY VERIFIED.', iconWarning],
    ['OPEC+', 'OPEC+ MEETS TODAY ON 2027 SUPPLY',
      "MINISTERS GATHER TO DISCUSS NEXT YEAR'S OUTPUT AND SUPPLY.", iconBarrel],
  ];
  stories.forEach((s, i) => {
    const x = colX[i % 2]!;
    const yy = rows[Math.floor(i / 2)]!;
    drawCell(cv, x, yy, cellW, cellH, s[0], s[1], s[2], s[3]);
  });
  cv.vline(512, 528, 436, LIGHT, 1);
  cv.hline(MX, 664, CW, LIGHT, 1);
  cv.hline(MX, 812, CW, LIGHT, 1);

  // ---- FOOTER ----
  cv.hline(MX, 972, CW, INK, 1);
  cv.text('SOURCES: REUTERS • BBC • THE HINDU • NYT', MX, 980, 2, GREY);
  const foot = 'THE WORLD IN ONE DAY • 29 NOV 2026';
  cv.text(foot, W - MX - cv.textW(foot, 2), 980, 2, GREY);
  return cv;
}

// One grid cell: red kicker, two-line headline, up to four deck lines, icon at left.
function drawCell(cv: Canvas, x: number, y: number, w: number, _h: number,
  kicker: string, head: string, deck: string,
  icon: (cv: Canvas, x: number, y: number) => void): void {
  cv.text(kicker, x, y + 2, 2, RED);
  icon(cv, x + 2, y + 30);
  const tx = x + 80;
  const tw = w - 82;
  const headLines = cv.wrap(head, tw, 3).slice(0, 2);
  headLines.forEach((ln, i) => cv.text(ln, tx, y + 20 + i * 24, 3, INK));
  const deckLines = cv.wrap(deck, tw, 2).slice(0, 4);
  deckLines.forEach((ln, i) => cv.text(ln, tx, y + 72 + i * 16, 2, INK));
}

// ---- small spot illustrations, each inside a 64x64 box at (x, y) ----
function iconBurst(cv: Canvas, x: number, y: number): void {
  const cx = x + 32;
  const cy = y + 32;
  for (let a = 0; a < 8; a++) {
    const rad = (a * Math.PI) / 4;
    cv.line(cx, cy, Math.round(cx + 28 * Math.cos(rad)), Math.round(cy + 28 * Math.sin(rad)), GOLD, 3);
  }
  cv.disc(cx, cy, 10, RED);
  cv.disc(cx, cy, 4, WHITE);
}
function iconQuake(cv: Canvas, x: number, y: number): void {
  cv.fillRect(x + 6, y + 18, 22, 42, INK);
  cv.fillRect(x + 10, y + 24, 5, 5, WHITE);
  cv.fillRect(x + 19, y + 24, 5, 5, WHITE);
  cv.fillRect(x + 10, y + 34, 5, 5, WHITE);
  cv.fillRect(x + 19, y + 34, 5, 5, WHITE);
  const pts: [number, number][] = [[36, 42], [42, 28], [48, 46], [54, 30], [60, 42]];
  for (let i = 0; i < pts.length - 1; i++) {
    cv.line(x + pts[i]![0], y + pts[i]![1], x + pts[i + 1]![0], y + pts[i + 1]![1], BLUE, 3);
  }
}
function iconTalks(cv: Canvas, x: number, y: number): void {
  cv.fillRect(x + 4, y + 8, 34, 24, BLUE);
  cv.line(x + 10, y + 32, x + 16, y + 42, BLUE, 3);
  cv.fillRect(x + 26, y + 32, 34, 24, GOLD);
  cv.line(x + 48, y + 56, x + 54, y + 46, GOLD, 3);
  cv.disc(x + 13, y + 20, 2, WHITE);
  cv.disc(x + 21, y + 20, 2, WHITE);
  cv.disc(x + 29, y + 20, 2, WHITE);
  cv.disc(x + 35, y + 44, 2, INK);
  cv.disc(x + 43, y + 44, 2, INK);
  cv.disc(x + 51, y + 44, 2, INK);
}
function iconTennis(cv: Canvas, x: number, y: number): void {
  cv.disc(x + 32, y + 32, 28, [96, 160, 60]);
  cv.ring(x + 32, y + 32, 28, INK, 2);
  cv.line(x + 10, y + 18, x + 24, y + 32, WHITE, 3);
  cv.line(x + 24, y + 32, x + 10, y + 46, WHITE, 3);
  cv.line(x + 54, y + 18, x + 40, y + 32, WHITE, 3);
  cv.line(x + 40, y + 32, x + 54, y + 46, WHITE, 3);
}
function iconWarning(cv: Canvas, x: number, y: number): void {
  cv.line(x + 32, y + 4, x + 4, y + 56, GOLD, 4);
  cv.line(x + 4, y + 56, x + 60, y + 56, GOLD, 4);
  cv.line(x + 60, y + 56, x + 32, y + 4, GOLD, 4);
  cv.text('!', x + 26, y + 26, 3, RED);
}
function iconBarrel(cv: Canvas, x: number, y: number): void {
  cv.fillRect(x + 14, y + 10, 36, 46, BLUE);
  cv.fillRect(x + 14, y + 10, 36, 8, [70, 120, 170]);
  cv.hline(x + 14, y + 28, 36, INK, 2);
  cv.hline(x + 14, y + 40, 36, INK, 2);
  cv.text('$', x + 26, y + 42, 2, WHITE);
}

const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(out, { recursive: true });
const png = encodePNG(drawPoster());
writeFileSync(join(out, 'entry.png'), png);
const sha = createHash('sha256').update(png).digest('hex');
console.log(`entry.png ${W}x${H} ${png.length} bytes sha256 ${sha}`);
