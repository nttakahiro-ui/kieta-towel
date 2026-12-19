// 保存データの形（12/19-3）。くわしくは docs/現在の仕様.md の「保存データの形」
//   形2（今）: ver: 2。cards・retake は「語の名前 → true」、found は「ステージ → 語の名前の並び」
//   形1（前）: ver なし。同じ3つを、語の番号（1〜120）で持っていた
const SAVE_VER = 2;

// 形1の番号 → 語の名前。12/19-2 で並びを変える前の120語（ステージ11は、顔料・ブランドがある前の並び）
// ★ 前の保存データを読むためだけの表。words.js の語や並びを変えても、ここは変えない
const SAVE_V1_WORDS = [
  "綿", "コットン", "綿花", "空洞", "種", "静電気", "よじれ", "吸水", "洗濯", "天然繊維",   // ステージ1
  "産地", "畑", "インド", "和綿", "アメリカ", "輸入", "超長綿", "スーピマ", "オーガニック", "エジプト綿",   // ステージ2
  "糸", "ヤーン", "綿糸", "甘撚り", "撚り", "双糸", "番手", "毛羽", "先染め", "無撚糸",   // ステージ3
  "繊維", "麻", "絹", "動物繊維", "毛", "ポリエステル", "化学繊維", "ナイロン", "混紡", "マイクロ",   // ステージ4
  "工場", "原料", "紡ぐ", "布", "晒し", "染める", "切る", "縫う", "検査", "出荷",   // ステージ5
  "紡績", "ベール", "ほぐす", "くし", "ロープ", "引きのばす", "ねじる", "精紡機", "糸車", "コーン",   // ステージ6
  "織る", "織機", "経糸", "緯糸", "柄", "シャットル", "テリー", "今治", "泉州", "パイル",   // ステージ7
  "仕上げ", "糊", "洗う", "漂白", "乾燥機", "ミミ", "ヘム", "ミシン", "吸水テスト", "検針機",   // ステージ8
  "フェイスタオル", "ウォッシュ", "タオルハンカチ", "バスタオル", "スポーツタオル", "おしぼり", "マフラータオル", "ネーム", "ギフト", "タオルケット",   // ステージ9
  "生地", "パイル地", "ワッフル", "ガーゼ", "無撚糸タオル", "ドビー", "ジャカード", "ボーダー", "毛羽落ち", "シャーリング",   // ステージ10
  "プリント", "顔料", "名入れ", "染料", "抗菌防臭", "泉州タオル", "刺繍", "速乾", "ブランド", "今治タオル",   // ステージ11
  "洗濯表示", "水洗い", "漂白剤", "柔軟剤", "洗濯ネット", "引きつれ", "陰干し", "たっぷりの水", "タオルソムリエ", "生乾き",   // ステージ12
];

// 語の書き方だけを変えたときの読みかえ（前の名前 → 今の名前。12/19-5）。前に取ったカードがそのまま残る。書き方を変えたら、ここに1行足す（前の行は消さない）
const SAVE_RENAMES = {
  "泉州タオル": "大阪泉州タオル",   // 12/19-5
};
const saveName = n => { while (SAVE_RENAMES[n]) n = SAVE_RENAMES[n]; return n; };

// 前の形の保存データを、今の形にする（変換はこの関数1つだけ）。d は JSON から読んだもの。もとの d は書き換えない
//   もう今の形なら、そのまま返す（2回走らせても変わらない）。今の120語にない語（顔料・ブランド）は捨てる → 未獲得になる
function convertSave(d, words) {
  if (d.ver >= SAVE_VER) return d;
  const now = new Set(words.map(w => w.word));
  // もう名前になっているものはそのまま（ブラウザに残った前の版の画面で開くと、名前のまま ver だけが消えるため）
  const nameOf = id => { const n = saveName(now.has(saveName(id)) ? id : SAVE_V1_WORDS[id - 1]); return now.has(n) ? n : null; };
  const names = o => Object.fromEntries(Object.keys(o || {}).filter(id => o[id] && nameOf(id)).map(id => [nameOf(id), true]));
  const out = Object.assign({}, d, { ver: SAVE_VER, cards: names(d.cards), retake: names(d.retake) });
  out.found = Object.fromEntries(Object.entries(d.found || {}).map(([s, ids]) => [s, (ids || []).map(nameOf).filter(Boolean)]));
  // 12/19-4: 宝石（そのステージの10枚）が、変換の前はあって、あとにないステージは、「宝石ができた」演出を見た記録も消す（取り直したときに、もう一度演出が出る。12個目ならエンディングへ続く）
  const had = s => SAVE_V1_WORDS.slice((s - 1) * 10, s * 10).every((_, i) => (d.cards || {})[(s - 1) * 10 + i + 1]);
  const has = s => words.filter(w => w.stage === s).every(w => out.cards[w.word]);
  out.gemsSeen = Object.fromEntries(Object.entries(d.gemsSeen || {}).filter(([s]) => !(had(+s) && !has(+s))));
  return out;
}

// 保存データの3つを、語の名前 → 今の words.js の番号に（読むとき）。今の120語にない名前は出さない（未獲得になる）
function saveToIds(d, words) {
  const id = new Map(words.map(w => [w.word, w.id])), idOf = k => id.get(saveName(k));
  const ids = o => Object.fromEntries(Object.keys(o || {}).filter(k => o[k] && idOf(k)).map(k => [idOf(k), true]));
  const out = Object.assign({}, d, { cards: ids(d.cards), retake: ids(d.retake) });
  out.found = Object.fromEntries(Object.entries(d.found || {}).map(([s, a]) => [s, (a || []).filter(idOf).map(idOf)]));
  // 図鑑の「NEW」は「前に見たカードの数」との差で出す。なくなった語の分だけ枚数が減るので、見た数も合わせる
  const n = Object.keys(out.cards).length;
  for (const k of ["zukanSeen", "zukanBounce"]) if (d[k] != null) out[k] = Math.min(d[k], n);
  return out;
}
// 番号 → 語の名前に（しまうとき）。ゲームの中では、今までどおり番号で判定する
function saveToNames(d, words) {
  const nm = new Map(words.map(w => [String(w.id), w.word])), names = o => Object.fromEntries(Object.keys(o).filter(k => o[k] && nm.has(k)).map(k => [nm.get(k), true]));
  return Object.assign({}, d, { ver: SAVE_VER, cards: names(d.cards), retake: names(d.retake), found: Object.fromEntries(Object.entries(d.found).map(([s, a]) => [s, a.map(i => nm.get(String(i))).filter(Boolean)])) });
}
