// กติกาหมากรุกสากล + PGN (เขียนเอง ตรวจด้วย perft ใน test/rules.test.mjs)
export const F = 'abcdefgh';
export const sq = i => F[i & 7] + (8 - (i >> 3));
export const idx = s => (8 - +s[1]) * 8 + F.indexOf(s[0]);
const isW = p => p === p.toUpperCase();
export function fromFen(f) {
  const [pl, t, c, e, h, n] = f.trim().split(/\s+/), b = [];
  for (const ch of pl) { if (ch === '/') continue; if (/\d/.test(ch)) for (let k = 0; k < +ch; k++) b.push(null); else b.push(ch); }
  if (b.length !== 64 || !/^[wb]$/.test(t)) throw new Error('FEN ไม่ถูกต้อง');
  return { b, t, c: c === '-' ? '' : c || '', e: !e || e === '-' ? -1 : idx(e), h: +h || 0, n: +n || 1 };
}
export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
export function toFen(p) {
  let s = '';
  for (let r = 0; r < 8; r++) { let z = 0; for (let f = 0; f < 8; f++) { const x = p.b[r * 8 + f]; if (!x) z++; else { if (z) { s += z; z = 0; } s += x; } } if (z) s += z; if (r < 7) s += '/'; }
  return `${s} ${p.t} ${p.c || '-'} ${p.e < 0 ? '-' : sq(p.e)} ${p.h} ${p.n}`;
}
const N = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]], K = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
const ST = [[-1,0],[1,0],[0,-1],[0,1]], DG = [[-1,-1],[-1,1],[1,-1],[1,1]];
export function attacked(p, i, byW) {
  const r = i >> 3, f = i & 7, g = (a, b) => { const R = r + a, C = f + b; return R < 0 || R > 7 || C < 0 || C > 7 ? undefined : p.b[R * 8 + C]; };
  const pw = byW ? 'P' : 'p', d = byW ? 1 : -1;
  if (g(d, -1) === pw || g(d, 1) === pw) return true;
  for (const [a, b] of N) if (g(a, b) === (byW ? 'N' : 'n')) return true;
  for (const [a, b] of K) if (g(a, b) === (byW ? 'K' : 'k')) return true;
  for (const [dirs, q] of [[ST, 'R'], [DG, 'B']]) for (const [a, b] of dirs) for (let k = 1; ; k++) {
    const x = g(a * k, b * k); if (x === undefined) break;
    if (x) { const u = x.toUpperCase(); if (isW(x) === byW && (u === 'Q' || u === q)) return true; break; }
  }
  return false;
}
function pseudo(p) {
  const w = p.t === 'w', m = [];
  for (let i = 0; i < 64; i++) {
    const x = p.b[i]; if (!x || isW(x) !== w) continue;
    const u = x.toUpperCase(), r = i >> 3, f = i & 7, add = (t, o = {}) => m.push({ f: i, t, ...o });
    if (u === 'P') {
      const d = w ? -1 : 1, R = r + d, pr = R === (w ? 0 : 7), push = t => pr ? ['Q', 'R', 'B', 'N'].forEach(q => add(t, { pr: q })) : add(t);
      if (!p.b[R * 8 + f]) { push(R * 8 + f); if (r === (w ? 6 : 1) && !p.b[(R + d) * 8 + f]) add((R + d) * 8 + f, { dp: 1 }); }
      for (const c of [-1, 1]) { const C = f + c; if (C < 0 || C > 7) continue; const t = R * 8 + C, y = p.b[t]; if (y && isW(y) !== w) push(t); else if (!y && t === p.e) add(t, { ep: 1 }); }
    } else {
      const dl = u === 'N' ? N : u === 'K' ? K : u === 'R' ? ST : u === 'B' ? DG : ST.concat(DG), sl = 'QRB'.includes(u);
      for (const [a, b] of dl) for (let k = 1; ; k++) {
        const R = r + a * k, C = f + b * k; if (R < 0 || R > 7 || C < 0 || C > 7) break;
        const t = R * 8 + C, y = p.b[t]; if (y) { if (isW(y) !== w) add(t); break; } add(t); if (!sl) break;
      }
      const base = w ? 56 : 0;
      if (u === 'K' && i === base + 4 && !attacked(p, i, !w)) {
        const R = w ? 'R' : 'r', ks = w ? 'K' : 'k', qs = w ? 'Q' : 'q';
        if (p.c.includes(ks) && !p.b[base + 5] && !p.b[base + 6] && p.b[base + 7] === R && !attacked(p, base + 5, !w) && !attacked(p, base + 6, !w)) add(base + 6, { cs: 1 });
        if (p.c.includes(qs) && !p.b[base + 1] && !p.b[base + 2] && !p.b[base + 3] && p.b[base] === R && !attacked(p, base + 3, !w) && !attacked(p, base + 2, !w)) add(base + 2, { cs: 2 });
      }
    }
  }
  return m;
}
export function make(p, m) {
  const b = p.b.slice(), x = b[m.f], w = p.t === 'w', cap = b[m.t] || m.ep;
  b[m.t] = m.pr ? (w ? m.pr : m.pr.toLowerCase()) : x; b[m.f] = null;
  if (m.ep) b[m.t + (w ? 8 : -8)] = null;
  if (m.cs) { const s = w ? 56 : 0; if (m.cs === 1) { b[s + 5] = b[s + 7]; b[s + 7] = null; } else { b[s + 3] = b[s]; b[s] = null; } }
  let c = p.c; const rm = s => { c = c.replace(s, ''); };
  if (x === 'K') { rm('K'); rm('Q'); } if (x === 'k') { rm('k'); rm('q'); }
  for (const [s, r] of [[56, 'Q'], [63, 'K'], [0, 'q'], [7, 'k']]) if (m.f === s || m.t === s) rm(r);
  return { b, t: w ? 'b' : 'w', c, e: m.dp ? (m.f + m.t) / 2 : -1, h: x.toUpperCase() === 'P' || cap ? 0 : p.h + 1, n: p.n + (w ? 0 : 1) };
}
export function legal(p) {
  const w = p.t === 'w';
  return pseudo(p).filter(m => { const q = make(p, m), k = q.b.indexOf(w ? 'K' : 'k'); return k >= 0 && !attacked(q, k, !w); });
}
export const inCheck = p => { const k = p.b.indexOf(p.t === 'w' ? 'K' : 'k'); return k >= 0 && attacked(p, k, p.t !== 'w'); };
export function san(p, m, L = legal(p)) {
  const x = p.b[m.f], u = x.toUpperCase(); let s;
  if (m.cs) s = m.cs === 1 ? 'O-O' : 'O-O-O';
  else {
    const cap = p.b[m.t] || m.ep; s = '';
    if (u === 'P') { if (cap) s += F[m.f & 7]; }
    else { s = u; const o = L.filter(y => y.t === m.t && y !== m && p.b[y.f] === x);
      if (o.length) s += !o.some(y => (y.f & 7) === (m.f & 7)) ? F[m.f & 7] : !o.some(y => (y.f >> 3) === (m.f >> 3)) ? 8 - (m.f >> 3) : sq(m.f); }
    if (cap) s += 'x'; s += sq(m.t); if (m.pr) s += '=' + m.pr;
  }
  const q = make(p, m); return s + (inCheck(q) ? (legal(q).length ? '+' : '#') : '');
}
export const uci = m => sq(m.f) + sq(m.t) + (m.pr ? m.pr.toLowerCase() : '');
export function perft(p, d) { if (!d) return 1; let n = 0; for (const m of legal(p)) n += d === 1 ? 1 : perft(make(p, m), d - 1); return n; }
// อ่าน PGN เต็ม หรือรายการท่าล้วน (รองรับ {[%clk ...]}, "1...", ผลเกม)
export function parsePgn(txt) {
  const H = {}; txt.replace(/\[(\w+)\s+"([^"]*)"\]/g, (_, k, v) => { H[k] = v; return ''; });
  if (H.Variant && !/^(standard|chess)$/i.test(H.Variant)) throw new Error(`ยังไม่รองรับหมากรุกแบบ "${H.Variant}"`);
  let body = txt.replace(/\[\w+\s+"[^"]*"\]/g, ' ');
  for (let i = 0; i < 5; i++) body = body.replace(/\([^()]*\)/g, ' ');
  let p = fromFen(H.SetUp === '1' && H.FEN ? H.FEN : START);
  const pos = [p], moves = [];
  for (const t of body.match(/\{[^}]*\}|;[^\n]*|\S+/g) || []) {
    if (t[0] === '{') { const c = /%clk\s+([\d:.]+)/.exec(t); if (c && moves.length) moves[moves.length - 1].clk = c[1]; continue; }
    if (t[0] === ';' || t[0] === '$' || /^(1-0|0-1|1\/2-1\/2|\*)$/.test(t)) { if (/^(1-0|0-1|1\/2-1\/2|\*)$/.test(t)) H.Result = H.Result || t; continue; }
    const w = t.replace(/^\d+\.+/, '').replace(/[!?]+$/, ''); if (!w) continue;
    const L = legal(p), want = w.replace(/0/g, 'O').replace(/[+#]/g, '');
    const m = L.find(y => san(p, y, L).replace(/[+#]/g, '') === want);
    if (!m) throw new Error(`ท่าที่ ${moves.length + 1} ("${w}") ผิดกติกา หรืออ่านไม่ได้`);
    moves.push({ san: san(p, m, L), m, uci: uci(m) }); p = make(p, m); pos.push(p);
  }
  return { H, pos, moves };
}
