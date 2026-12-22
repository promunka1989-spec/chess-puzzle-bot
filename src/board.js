// Draws a puzzle as a PNG picture for the channel posts.
const SPRITES = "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";
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
const inflate = b => pipe(b, new DecompressionStream("deflate")), deflate = b => pipe(b, new CompressionStream("deflate"));
let spriteCache;
// ---------- board ----------
function parseFen(fen) {
  const [rows, turn, , ep] = fen.split(" ");
  const sq = [];
  for (const ch of rows) {
    if (ch === "/") continue;
    if (ch >= "1" && ch <= "8") for (let i = 0; i < +ch; i++) sq.push("");
    else sq.push(ch);
  }
  return { sq, turn, ep, last: [] };
}
// ---------- drawing a PNG ----------
const crcT = new Int32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
function chunk(type, data) {
  const o = new Uint8Array(data.length + 12), v = new DataView(o.buffer);
  v.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) o[4 + i] = type.charCodeAt(i);
  o.set(data, 8);
  let c = -1;
  for (let i = 4; i < o.length - 4; i++) c = crcT[(c ^ o[i]) & 255] ^ (c >>> 8);
  v.setUint32(o.length - 4, ~c >>> 0);
  return o;
}
const BG = [[240, 217, 181], [181, 136, 99], [247, 224, 120], [218, 183, 66]]; // light, dark, last move light/dark
async function drawBoard(b, flip) {
  const S = 60, W = 480;
  const sp = spriteCache || (spriteCache = await inflate(unb64(SPRITES)));
  const px = new Uint8Array((W + 1) * W);
  for (let i = 0; i < 64; i++) {
    const r = i >> 3, f = i & 7, y0 = (flip ? 7 - r : r) * S, x0 = (flip ? 7 - f : f) * S;
    const bg = (((r + f) & 1) + (b.last.includes(i) ? 2 : 0)) << 4;
    const k = "PNBRQKpnbrqk".indexOf(b.sq[i] || "x") * S * S;
    for (let y = 0; y < S; y++) {
      const o = (y0 + y) * (W + 1) + 1 + x0;
      if (k < 0) px.fill(bg, o, o + S);
      else for (let x = 0; x < S; x++) px[o + x] = bg | sp[k + y * S + x];
    }
  }
  const glyph = (g, x0, y0) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 12; x++) {
      const v = sp[12 * S * S + g * 192 + y * 12 + x];
      if (v) { const o = (y0 + y) * (W + 1) + 1 + x0 + x; px[o] = (px[o] & 48) | v; }
    }
  };
  for (let i = 0; i < 8; i++) {
    glyph(flip ? 7 - i : i, i * S + 47, W - 17);
    glyph(8 + (flip ? i : 7 - i), 1, i * S + 1);
  }
  const pal = new Uint8Array(64 * 3);
  for (let c = 0; c < 64; c++) for (let j = 0; j < 3; j++) {
    const a = ((c >> 2) & 3) / 3;
    pal[c * 3 + j] = Math.round(BG[c >> 4][j] * (1 - a) + (c & 3) * 85 * a);
  }
  const head = new Uint8Array(13), v = new DataView(head.buffer);
  v.setUint32(0, W); v.setUint32(4, W); head[8] = 8; head[9] = 3;
  return new Blob([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("PLTE", pal),
    chunk("IDAT", await deflate(px)), chunk("IEND", new Uint8Array(0))], { type: "image/png" });
}
export const picture = fen => { const b = parseFen(fen); return drawBoard(b, b.turn === "b"); };
