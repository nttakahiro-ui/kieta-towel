// 紙芝居（オープニング・エンディング）を最後まで通す自動プレイヤー（12/19-1）。autoplay.js はバトルだけなので、こちらは本物のページをタップして進める
// 先に: 試しのサイト（8765）と tools/cdp/chrome.sh を動かしておく
// 使い方: node tools/storyplay.mjs op|ed 幅 高さ [撮影先のフォルダ] [原稿.json]（自分のタブを開いて使うので、同時にいくつも動かせる）
//   1回ごとに: タップ → 動きの途中でもう一度タップ（進まずに全部出るか）→ 測る・撮る。タップ回数は、途中のタップを数えない「次へ」の回数
//   見るもの: 行が箱・画面からはみ出さないか、ルビが上の行・札に重ならないか、位置が全画面で同じか、原稿の行と同じか
import fs from "fs";
const [P, W, H, dir, genko] = [process.argv[2] || "op", +process.argv[3] || 375, +process.argv[4] || 667, process.argv[5], process.argv[6]];
const tab = await (await fetch("http://127.0.0.1:9333/json/new?about:blank", { method: "PUT" })).json();
const ws = new WebSocket(tab.webSocketDebuggerUrl);
let id = 0; const wait = {};
ws.onmessage = m => { const d = JSON.parse(m.data); if (wait[d.id]) { wait[d.id](d); delete wait[d.id]; } };
await new Promise(r => ws.onopen = r);
const send = (method, params = {}) => new Promise(r => { const i = ++id; wait[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async x => { const r = await send("Runtime.evaluate", { expression: `(async()=>{${x}})()`, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result.result.value; };
const sl = ms => new Promise(r => setTimeout(r, ms));
const tapAt = async (x, y) => { await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 }); await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 }); };
const shot = async f => { const r = await send("Page.captureScreenshot", { format: "jpeg", quality: 85 }); fs.writeFileSync(f, Buffer.from(r.result.data, "base64")); };
await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 2, mobile: true });
const want = genko ? JSON.parse(fs.readFileSync(genko, "utf8")) : null;
const MEASURE = p => `
  const $ = i => document.getElementById("${p}-" + i), R = e => e.getBoundingClientRect(), f = v => Math.round(v * 10) / 10;
  const s = window.__story.${p}.state(), box = $("box"), on = getComputedStyle(box).display !== "none";
  const lines = [...$("narr").querySelectorAll(".st-in"), ...(on ? $("say").querySelectorAll(".st-in") : [])].map(e => {
    const inBox = !!e.closest(".st-box"), r = R(e), lim = inBox ? R(box).right - 10 : innerWidth - 12;
    const c = e.cloneNode(true); c.querySelectorAll("rt").forEach(x => x.remove());
    const prev = e.parentElement.previousElementSibling, tag = inBox ? R($("who")) : null;
    // 上の行の字（ルビ以外）の下の端。字の高さは文字の大きさぶん、行の下側
    const glyphBottom = prev ? (() => { const g = document.createRange(), w = document.createTreeWalker(prev, NodeFilter.SHOW_TEXT); let n, b = 0; while (n = w.nextNode()) if (!n.parentElement.closest("rt")) { g.selectNodeContents(n); const q = R(g), fs = parseFloat(getComputedStyle(n.parentElement).fontSize); b = Math.max(b, (q.top + q.bottom) / 2 + fs / 2); } return b; })() : null;
    const rts = [...e.querySelectorAll("rt")].map(R).map(q => ({ t: (q.top + q.bottom) / 2 - parseFloat(getComputedStyle(e).fontSize) / 4, l: q.left, r: q.right }));
    const gaps = rts.map(q => glyphBottom != null ? q.t - glyphBottom : tag && q.l < tag.right && q.r > tag.left ? q.t - tag.bottom : 99);
    const es = e.querySelectorAll("*").length, op = getComputedStyle(e);
    return { text: c.textContent, n: [...c.textContent].length, w: f(r.width), over: f(r.right - lim), gap: gaps.length ? f(Math.min(...gaps)) : null, inBox, shown: inBox || e.classList.contains("open") };
  });
  const q = e => { const r = R(e); return [f(r.left), f(r.top), f(r.right), f(r.bottom)].join(","); };
  return { at: s.at, busy: s.busy, n: s.n, pic: s.step.pic, who: on ? (() => { const c = $("who").cloneNode(true); c.querySelectorAll("rt").forEach(x => x.remove()); return c.textContent; })() : null, color: on ? getComputedStyle($("who")).backgroundColor : null, lines,
    pos: { img: q($("img")), paper: f(R($("paper")).top), foot: f(R($("page")).top) + "," + f(R($("page")).left), skip: q($("skip")), narr: q($("narr")).split(",").slice(0, 2).join(",") + "," + f(R($("narr")).bottom), box: on ? q(box) : null } };`;
let ng = 0; const bad = (...a) => { ng++; console.log("NG", ...a); };
for (const p of [P]) {
  await send("Page.navigate", { url: `http://127.0.0.1:8765/?r=${Math.random()}` + (p === "ed" ? "&ending" : "") }); await sl(1800);
  if (p === "op") await ev(`if (!document.getElementById("screen-opening").classList.contains("active")) document.getElementById("btn-opening").click();`);
  await sl(200);
  const pos = {}, got = []; let taps = 1, minGap = 99, maxW = [0, ""];
  for (;;) {
    const a = await ev(MEASURE(p));
    if (a.busy) { await tapAt(W / 2, H * .4); const b = await ev(MEASURE(p)); if (b.at !== a.at) bad(p, a.at, "途中タップで進んだ"); if (b.busy) bad(p, a.at, "途中タップで全部出ない"); }
    await sl(650);
    const m = await ev(MEASURE(p));
    for (const [k, v] of Object.entries(m.pos)) if (v != null) (pos[k] ||= new Set()).add(String(v));
    for (const l of m.lines) {
      if (!l.shown) bad(p, m.at, "出ていない", l.text);
      if (l.over > 0) bad(p, m.at, "はみ出し", l.over, l.text);
      if (l.gap != null && l.gap < minGap) minGap = l.gap;
      if (l.gap != null && l.gap < 0) bad(p, m.at, "ルビが重なる", l.gap, l.text);
      if (l.w > maxW[0]) maxW = [l.w, l.text];
      if (l.n === 24) (pos.n24 ||= new Map()).set(l.text, l.w);
    }
    got.push({ pic: m.pic, who: m.who, color: m.color, narr: m.lines.filter(l => !l.inBox).map(l => l.text), say: m.lines.filter(l => l.inBox).map(l => l.text) });
    if (dir) await shot(`${dir}/${p}_${String(m.at + 1).padStart(2, "0")}.jpg`);
    if (m.at + 1 >= m.n) break;
    await tapAt(W / 2, H * .4); taps++; await sl(60);
    const c = await ev(`return window.__story.${p}.state().at`); if (c !== m.at + 1) { bad(p, m.at, "タップで次へ進まない", c); break; }
  }
  const n24 = pos.n24; delete pos.n24;
  console.log(`== ${p === "op" ? "オープニング" : "エンディング"} ${W}×${H} 画面の回数 ${got.length}（出る回数 ${taps}）`);
  for (const [k, v] of Object.entries(pos)) console.log("  ", k, [...v].join(" | "));
  console.log("   いちばん長い行", maxW.join("px "), " ルビのすきまの最小", minGap, "\n   24文字の行", [...(n24 || [])].map(([t, w]) => w).join(" "));
  console.log("   札の色", [...new Set(got.filter(g => g.who).map(g => g.who + g.color))].join(" "));
  if (want) {   // 原稿と見くらべる: 出た順に、ナレーション・セリフの行が原稿と同じか
    const g = want.filter(x => x.kind === p).flatMap((x, i) => x.units.map(([who, lines]) => JSON.stringify([i, who, lines]))), h = [];
    got.forEach((s, i) => { const pr = got[i - 1]; if (s.narr.length && !(pr && pr.pic === s.pic && JSON.stringify(pr.narr) === JSON.stringify(s.narr))) h.push(JSON.stringify([s.pic, "", s.narr])); if (s.who) h.push(JSON.stringify([s.pic, s.who, s.say])); });
    if (g.join("\n") === h.join("\n")) console.log("   原稿と同じ（", g.length, "単位）"); else { bad(p, "原稿とちがう"); g.forEach((x, i) => x !== h[i] && console.log(x, h[i])); }
  }
  if (p === "op") { await tapAt(W / 2, H * .4); await sl(300); } else { const b = await ev(`const r=document.getElementById("ed-go").getBoundingClientRect(); return [r.left+r.width/2,r.top+r.height/2]`); await tapAt(...b); await sl(300); }
  console.log("   終わったあとの画面", await ev(`return document.querySelector(".screen.active").id`));
}
console.log("NG", ng);
ws.close();
await fetch("http://127.0.0.1:9333/json/close/" + tab.id);
