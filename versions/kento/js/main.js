// 画面の切り替えとセーブ
const SAVE_KEY = "kietaTowel.save.20261106";   // 11/7-10 に versions/kento/ へ改名したが、保存名は変えない（前に遊んだ記録をそのまま使う）。検討版 11/6 は、完全版・試作（kietaTowel.save.w23）とも別の名前で保存する（11/6-1）。前の説明: 世界2・3の試作（10/31-10）: 公開版（kietaTowel.save.v1）と同じサイトなので、記録を別の名前で保存する

// チュートリアルを「見た」の記録（10/7-1）。版（versions/ のフォルダ）ごとに分けて保存する
// 置き場所（URL のパス）を名前に入れるので、別の版を開くと、チュートリアルがもう一度出る
// 11/7-10: 検討版は versions/20261106/ から versions/kento/ に改名した。前に見た記録をそのまま使うため、名前は前の場所のまま
const TUT_KEY = "kietaTowel.tutorial." + window.location.pathname.replace(/index\.html$/, "").replace(/\/versions\/kento\/$/, "/versions/20261106/");
const TutSave = {
  load() { try { return JSON.parse(window.localStorage.getItem(TUT_KEY) || "{}") || {}; } catch (e) { return {}; } },
  mark(id) { const o = TutSave.load(); o[id] = true; try { window.localStorage.setItem(TUT_KEY, JSON.stringify(o)); } catch (e) {} },
  reset() { try { window.localStorage.removeItem(TUT_KEY); } catch (e) {} },
};

// 音のオン・オフ（10/21-1）。ブラウザに保存する（版に関係なく共通）
const SOUND_KEY = "kietaTowel.sound";
const SoundPref = {
  muted() { try { return window.localStorage.getItem(SOUND_KEY) === "off"; } catch (e) { return false; } },
  set(m) { try { window.localStorage.setItem(SOUND_KEY, m ? "off" : "on"); } catch (e) {} },
};

const Save = (() => {
  // cards: 集めたカード、cleared: クリアしたステージ、
  // retake: クイズで不正解だった語句（あとで図鑑の受け直しクイズに使う。バトルで取り逃がした語句は入れない）
  // best: ステージごとのベストスコア（{ score }。救出の旅を最後まで終えたステージにある＝ステージ一覧で枠が光る）。印は 10/25-17 にやめた
  // glowHint: 「クリアしたステージは光るよ…」の案内を見たか（10/25-17。10/25-19 から使っていない）
  // warpSeen: その世界へのワープの会話の演出を見たか（世界の番号 → true。10/25-18）
  // hero: 選んだ主人公（"boy"／"girl"）、introSeen: 目的の画面を見たか（10/21-2）
  // world: ステージ一覧で今いる世界（10/22-1。ワープで進む）
  // gemsSeen: レシピブックの宝石がはまる演出を見たステージ（10/25-4。初めてそろったときだけ演出する）
  // found: ステージごとの、発見の旅で見つけたことばの id（10/25-15。「救出の旅をもう一度」で使う。救出で10のことばすべて助けたら消す）
  // openingSeen: オープニングを見たか（10/31-6。記録がない最初の起動のときだけ自動で出す）
  // skill: 選んでいる必殺ワザ、skillsSeen: 「手に入れた！」の画面を見たワザ（10/31-10 試作）
  let data = { cards: {}, cleared: {}, retake: {}, best: {}, hero: null, introSeen: false, openingSeen: false, endingSeen: false, world: 1, gemsSeen: {}, found: {}, glowHint: false, warpSeen: {}, skill: "clear", skillsSeen: {}, zukanSeen: 0, zukanBounce: 0, zukanTip: false };
  // zukanSeen: カード図鑑を最後に開いたときのカードの数（これより多ければ図鑑のボタンに「NEW」。11/22-10）。zukanBounce: 「NEW」ではずませたときの数（1回だけ）
  // zukanTip: 「集めたカードはここで見られるよ」の案内（false＝まだ、"pending"＝ステージ1を初めてクリアした・次にステージ一覧で出す、true＝出した）
  // localStorage が使えなくても落ちないようにする
  function load() {
    try {
      const s = window.localStorage.getItem(SAVE_KEY);
      if (s) {
        const d = JSON.parse(s);
        data.cards = d.cards || {};
        data.cleared = d.cleared || {};
        data.retake = d.retake || {};
        data.best = d.best || {};
        for (const b of Object.values(data.best)) if (b) { delete b.noHit; delete b.all; delete b.noDown; }   // 前の版の印の記録は消す（10/25-9 noHit、10/25-17 all・noDown）
        data.glowHint = !!d.glowHint;
        data.warpSeen = d.warpSeen || {};
        data.hero = d.hero || null;
        data.introSeen = !!d.introSeen;
        data.openingSeen = !!d.openingSeen;
        data.endingSeen = !!d.endingSeen;   // 11/27-1: エンディングを一度見たか（見たらタイトルに「エンディングを見る」）
        data.world = d.world || 1;
        data.gemsSeen = d.gemsSeen || {};
        data.found = d.found || {};
        data.skill = d.skill || "clear";
        data.skillsSeen = d.skillsSeen || {};
        // 11/22-10: 前の記録には無い。いまの数を「見た」とする（前からあそんでいる人に NEW を出さない）。ステージ1をクリアずみなら案内も出さない
        data.zukanSeen = d.zukanSeen != null ? d.zukanSeen : Object.keys(data.cards).length;
        data.zukanBounce = d.zukanBounce != null ? d.zukanBounce : data.zukanSeen;
        data.zukanTip = d.zukanTip != null ? d.zukanTip : !!data.best[1];
      }
    } catch (e) { /* 読めないときは空のまま */ }
  }
  function store() {
    try { window.localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch (e) { /* 書けなくても続ける */ }
  }
  return {
    load, store,
    get data() { return data; },
    cardCount() { return Object.keys(data.cards).length; }
  };
})();

// ===== 調整パネル（URLに ?tune をつけると、タイトルに「調整パネル」が出る） =====
// [項目の場所, 表示名, 最小, 最大, きざみ]
const TUNE_ITEMS = [
  ["speakWords", "読み上げ: オン／オフ（1＝オン、0＝オフ）", 0, 1, 1],
  ["exploreTime", "発見の旅の長さ（秒）", 20, 60, 1],
  ["exploreGap", "発見の旅: 語句が現れる間隔（秒）", 1.5, 6, 0.1],
  ["exploreLife", "発見の旅: 語句がただよう時間（秒）", 4, 20, 0.5],
  ["exploreSpeed", "発見の旅: 語句がただよう速さ", 5, 80, 1],
  ["binoR", "双眼鏡の円の大きさ（半径。画面の幅に対する割合）", 0.1, 0.3, 0.01],
  ["binoSpread", "双眼鏡の2つの円のはなれぐあい（1より小さいと重なる）", 0.3, 1.2, 0.02],
  ["hintSize", "きらっと光る大きさの倍率", 0.5, 3, 0.1],
  ["difficulty.fireRate.0.1", "難易度1（ステージ1）の「弾の多さ（大きいほど弾が多い）」", 0.1, 4, 0.05],
  ["difficulty.fireRate.1.1", "難易度12（ステージ12）の「弾の多さ（大きいほど弾が多い）」", 0.1, 4, 0.05],
  ["difficulty.bulletSpeed.0.1", "難易度1（ステージ1）の「敵の弾の速さの倍率」", 0.3, 2, 0.05],
  ["difficulty.bulletSpeed.1.1", "難易度12（ステージ12）の「敵の弾の速さの倍率」", 0.3, 2, 0.05],
  ["difficulty.speedScale.0.1", "難易度1（ステージ1）の「語句の速さの倍率」", 0.5, 2.5, 0.05],
  ["difficulty.speedScale.1.1", "難易度12（ステージ12）の「語句の速さの倍率」", 0.5, 2.5, 0.05],
  ["difficulty.fillerDensity.0.1", "難易度1（ステージ1）の「虫の濃さ」", 0.2, 3, 0.05],
  ["difficulty.fillerDensity.1.1", "難易度12（ステージ12）の「虫の濃さ」", 0.2, 3, 0.05],
  ["difficulty.fillerHp.0.1", "難易度1（ステージ1）の「虫の硬さの倍率」", 0.5, 5, 0.1],
  ["difficulty.fillerHp.1.1", "難易度12（ステージ12）の「虫の硬さの倍率」", 0.5, 5, 0.1],
  ["shotPower", "ふわりの光の1発の強さ（ザコの語句の殻を削る量）", 0.1, 1.5, 0.05],
  ["difficulty.zakoHp.0.1", "難易度1（ステージ1）の「ザコの語句の硬さ（弾1本あたり）」", 1, 16, 0.5],
  ["difficulty.zakoHp.1.1", "難易度12（ステージ12）の「ザコの語句の硬さ（弾1本あたり）」", 1, 16, 0.5],
  ["difficulty.bossHpScale.0.1", "難易度1（ステージ1）の「中ボス・大ボスの文字耐久の倍率」", 0.25, 4, 0.05],
  ["difficulty.bossHpScale.9.1", "難易度12（ステージ12）の「中ボス・大ボスの文字耐久の倍率」", 0.25, 4, 0.05],   // 10/31-12: 線の点がふえたので、12 は10番目の点
  ["difficulty.tricky.0.1", "難易度1（ステージ1）の「意地の悪い語句の数」", 0, 9, 0.1],
  ["difficulty.tricky.1.1", "難易度12（ステージ12）の「意地の悪い語句の数」", 0, 9, 0.1],
  ["shotDrawScale", "ふわりの光の見た目の大きさ（当たりは変わらない）", 0.5, 3, 0.1],
  ["fillerDrawScale", "虫の見た目の大きさ（当たりは変わらない）", 0.3, 1.2, 0.05],
  ["restGap", "案内つきの木の前後の休み（秒）", 0, 6, 0.5],
  ["exploreDark", "双眼鏡の外の暗さ", 0.5, 1, 0.01],
  ["lookTime", "見つめると見つかるまでの時間（秒）", 0.1, 2, 0.05],
  ["hintAlpha", "暗いところで語句がきらっと光る強さ（0で光らない）", 0, 1, 0.05],
  ["hintEvery", "きらっと光る間隔（秒）", 0.5, 4, 0.1],
  ["shellVeil", "殻が語句の上にかかる濃さ", 0, 0.6, 0.02],
  ["roundInterval1", "探検で語句が出る間隔（秒）", 2, 10, 0.5],
  ["roundInterval2", "本番で語句が出る間隔（秒）", 2, 10, 0.5],
  ["round1Speed", "探検の語句の速さの倍率", 0.6, 3, 0.05],
  ["ramp.round1.filler", "坂: 探検の雑魚の量の倍率", 0, 3, 0.05],
  ["ramp.round1.fire", "坂: 探検の敵の弾の量の倍率", 0.1, 3, 0.05],
  ["ramp.round2.filler", "坂: 本番の雑魚の量の倍率", 0, 3, 0.05],
  ["ramp.round2.fire", "坂: 本番の敵の弾の量の倍率", 0.1, 3, 0.05],
  ["ramp.boss.filler", "坂: 大ボスの雑魚の量の倍率", 0, 3, 0.05],
  ["ramp.boss.fire", "坂: 大ボスの敵の弾の量の倍率", 0.1, 3, 0.05],
  ["fillerSpeed", "雑魚の動く速さの倍率", 0.3, 2, 0.05],
  ["roundGap", "周と周のあいだ（秒）", 0.5, 6, 0.5],
  ["fallTime.zako", "ザコが降りる時間（秒・大きいほどゆっくり）", 5, 24, 0.5],
  ["fallTime.mid", "中ボスが降りる時間（秒）", 5, 28, 0.5],
  ["enemyFireInterval.zako", "ザコが撃つ間隔（秒）", 0.8, 8, 0.1],
  ["enemyFireInterval.mid", "中ボスが撃つ間隔（秒）", 0.6, 6, 0.1],
  ["enemyFireInterval.boss", "大ボスが撃つ間隔（秒）", 0.4, 4, 0.1],
  ["enemyBulletSpeed", "敵の弾の速さ", 40, 300, 5],
  ["enemyBulletSize", "敵の弾の見た目の大きさ", 4, 20, 1],
  ["enemyBulletHitR", "敵の弾の当たりの大きさ", 2, 16, 1],
  ["popScale", "雑魚を倒したときの花の大きさ", 0.5, 3, 0.1],
  ["shotInterval", "自機の弾の間隔（秒）", 0.06, 0.4, 0.02],
  ["fillerInterval", "雑魚の群れが出る間隔（秒）", 0.5, 10, 0.1],
  ["fillerMax", "雑魚の最大数", 0, 24, 1],
  ["wordHitPad", "語句の敵の当たり判定の広さ（文字の左右に足すpx）", 0, 40, 1],
  ["fillerFireScale", "雑魚が撃つ間隔の倍率（大きいほど撃たない）", 0.5, 4, 0.1],
  ["dropRate", "雑魚が回復のたねを落とす確率", 0, 1, 0.05],
  ["edgeFallTime", "「端にかくれる」語句が降りる秒数", 6, 30, 1],
  ["crossTime", "「横切る」語句が横切る秒数", 3, 14, 0.5],
  ["escortCount", "「雑魚のうしろ」を守る雑魚の数", 1, 8, 1],
  ["scrollTime", "地面が流れる時間（秒・大きいほどゆっくり）", 6, 30, 1],
  ["bombRange", "照準◎の位置（自機からの距離）", 80, 260, 10],
  ["lockRadius", "照準◎の大きさ", 12, 50, 2],
  ["damage", "被弾で減る体力（最大100）", 5, 60, 5],
  ["healOnAbsorb", "吸い込みで回復する体力", 0, 40, 2],
  ["wordShowTime", "吸い込んだ語句の表示（秒）", 0.3, 2, 0.1],
  ["zakoAppearTime", "ザコの語句が入ってきて止まって光る秒数", 0, 3, 0.1],
  ["lives", "残機", 1, 9, 1],
  ["windDir", "風の向き（1＝右へ、-1＝左へ）", -1, 1, 2],
  ["windStrength", "風で流される速さ", 0, 120, 2],
  ["fogTop", "霧の高さ（画面の上からの割合）", 0, 0.6, 0.01],
  ["respawnInv", "復活したあと無敵の秒数", 0, 5, 0.5],
  ["slowTime", "吸い込むときのスローの時間（秒）", 0, 1, 0.05],
  ["slowScale", "スローの速さ（1=ふつう、小さいほどゆっくり）", 0.1, 1, 0.05],
  ["powerEvery", "何語ごとに強くなるか（強化の段階）", 1, 5, 1],
  ["scoreWord", "語句の点", 100, 5000, 100],
  ["scoreFiller", "雑魚の点", 10, 500, 10],
  ["comboStep", "コンボで増える倍率", 0, 1, 0.1],
  ["comboMax", "コンボ倍率のいちばん上", 1, 5, 0.5],
  ["hpOverride.zako", "ザコの硬さ（0=データどおり）", 0, 6, 1],
  ["wordTotalHp.mid", "中ボスの語句全体の硬さ（文字数で割る）", 2, 60, 1],
  ["wordTotalHp.boss", "大ボスの語句全体の硬さ（文字数で割る）", 10, 200, 5],
  ["perCharHp.mid.min", "中ボスの1文字あたりの耐久の下限", 1, 10, 1],
  ["perCharHp.mid.max", "中ボスの1文字あたりの耐久の上限", 1, 20, 1],
  ["perCharHp.boss.min", "大ボスの1文字あたりの耐久の下限", 1, 30, 1],
  ["perCharHp.boss.max", "大ボスの1文字あたりの耐久の上限", 5, 80, 1],
  ["shortScale", "1〜2文字の語句の文字の大きさの倍率", 1, 2, 0.05],
  ["odai", "お題バトル（1＝オン、0＝オフ）", 0, 1, 1],
  ["odaiTimeLimit", "お題（中ボス）の制限時間（秒）", 5, 60, 1],
  ["odaiPenalty", "ダミーに当てたときの減点", 0, 2000, 50],
  ["odaiBonus", "ひらめきボーナス", 0, 10000, 100],
  ["odaiIntroTime", "お題の始まりのスロー・問題文を大きく出す秒数", 0.5, 6, 0.1],
  ["odaiBigFont", "お題の問題文（中央）の文字のいちばん大きいとき", 16, 48, 1],
  ["odaiSmallFont", "お題の問題文（上の帯の下）の文字のいちばん大きいとき", 11, 30, 1],
  ["odaiMaxLines", "お題の問題文の行数の上限", 1, 5, 1],
  ["bombGain", "必殺ワザのゲージのたまる速さ（1語あたり）", 2, 50, 1],
  ["autoGroundCount", "自動のステージで地上に出る語句の数", 0, 5, 1],
];
const TUNE_KEY = "kietaTowel.tune.v1";
const TUNE_DEFAULT = {};

const Tune = (() => {
  const $ = id => document.getElementById(id);
  // true/false の項目（スイッチ）は、パネルでは 1/0 として扱う
  const getv = path => { const v = path.split(".").reduce((o, k) => o[k], BATTLE); return typeof v === "boolean" ? (v ? 1 : 0) : v; };
  const setv = (path, v) => {
    const ks = path.split("."); const last = ks.pop(); const o = ks.reduce((q, k) => q[k], BATTLE);
    o[last] = typeof o[last] === "boolean" ? v === 1 : v;
  };
  let saved = {};

  // 保存した調整値を読み込んで反映する
  function load() {
    TUNE_ITEMS.forEach(([p]) => (TUNE_DEFAULT[p] = getv(p)));
    try { saved = JSON.parse(window.localStorage.getItem(TUNE_KEY) || "{}") || {}; } catch (e) { saved = {}; }
    Object.keys(saved).forEach(p => { if (p in TUNE_DEFAULT) setv(p, saved[p]); });
  }
  function store() { try { window.localStorage.setItem(TUNE_KEY, JSON.stringify(saved)); } catch (e) {} }
  function changed() { return Object.keys(saved).length > 0; }

  // 前回のバトルの時間など（タイムは競わないので、ここでだけ見られる）
  let info = "前回のバトル: まだ遊んでいません";
  function setInfo(text) { info = text; }

  function render() {
    $("tune-info").textContent = info;
    const box = $("tune-list");
    box.innerHTML = "";
    TUNE_ITEMS.forEach(([p, name, min, max, step]) => {
      const row = document.createElement("div"); row.className = "tune-row";
      const lb = document.createElement("label");
      const sp = document.createElement("span"); sp.textContent = name;
      const b = document.createElement("b");
      const inp = document.createElement("input");
      inp.type = "range"; inp.min = min; inp.max = max; inp.step = step; inp.value = getv(p);
      const isSwitch = typeof p.split(".").reduce((o, k) => o[k], BATTLE) === "boolean";   // スイッチは「オン／オフ」で見せる
      const show = () => { b.textContent = isSwitch ? (getv(p) ? "オン" : "オフ") : getv(p); b.className = getv(p) !== TUNE_DEFAULT[p] ? "changed" : ""; };
      inp.addEventListener("input", () => {
        const v = Math.round(Number(inp.value) / step) * step;
        const vv = Number(v.toFixed(2));
        setv(p, vv);
        if (vv === TUNE_DEFAULT[p]) delete saved[p]; else saved[p] = vv;
        store(); show();
      });
      show();
      lb.append(sp, b); row.append(lb, inp); box.appendChild(row);
    });
  }

  // チャットに貼れる形の文字にする
  function text() {
    const lines = TUNE_ITEMS.filter(([p]) => getv(p) !== TUNE_DEFAULT[p]).map(([p, name]) => `${name}: ${TUNE_DEFAULT[p]} → ${getv(p)}（${p}）`);
    return lines.length ? "バトルの調整値\n" + lines.join("\n") : "バトルの調整値: 変更なし";
  }

  function open() { render(); $("tune-text").classList.add("hidden"); $("tune").classList.remove("hidden"); }
  function close(after) { $("tune").classList.add("hidden"); after && after(); }

  function bind(onClose) {
    $("tune-close").addEventListener("click", () => close(onClose));
    $("tune-reset").addEventListener("click", () => {
      saved = {}; store();
      Object.keys(TUNE_DEFAULT).forEach(p => setv(p, TUNE_DEFAULT[p]));
      render();
    });
    $("tune-copy").addEventListener("click", () => {
      const t = text();
      const ta = $("tune-text");
      ta.value = t; ta.classList.remove("hidden");
      try { navigator.clipboard.writeText(t).then(() => { $("tune-copy").textContent = "コピーしました"; setTimeout(() => ($("tune-copy").textContent = "数値をコピー"), 1500); }, () => ta.select()); }
      catch (e) { ta.select(); }
    });
  }

  return { load, open, bind, changed, setInfo };
})();

const Main = (() => {
  const $ = id => document.getElementById(id);
  // いま遊んでいるステージ（ステージ一覧でえらぶ）
  function selectStage(id) {
    stage = window.STAGES.find(s => s.id === id) || window.STAGES[0];
    world = window.WORLDS.find(w => w.id === stage.world);
    setWorldColor(stage.world);   // 画面の色を世界ごとに（11/7-9・11/7-15・11/7-16 決定）
    words = window.WORDS.filter(w => w.stage === stage.id);
  }
  let stage, world, words, lastStats = null, lastIds = [];
  // 世界ごとの色（11/7-16 決定。世界1 緑・世界2 青・世界3 紫）: body に今の世界の印。css の body[data-world] で色の変数（--green など）が替わる
  //   入れるとき: ステージ一覧（出している世界）・ステージに入るとき・ワープ（行き先の世界）。タイトル・図鑑・レシピブックなどは css で緑にもどす
  function setWorldColor(id) { document.body.dataset.world = id; }
  const tuneMode = /[?&]tune/.test(window.location.search);
  // デバッグ（タイトルの文字を5回続けて押すとオン。このページを開いている間だけ）
  let debugMode = false, openAll = false;
  let titleTaps = [];

  // 調整中なら、タイトルに印を出す
  function showTuneTag() {
    const el = $("title-stage");
    el.querySelectorAll(".title-tag").forEach(x => x.remove());
    if (Tune.changed()) { const s = document.createElement("span"); s.className = "title-tag"; s.textContent = "調整中"; el.appendChild(s); }
  }

  // 画面の高さは 100vh ではなく、実際の表示領域で計算する
  function fitHeight() {
    const h = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    document.documentElement.style.setProperty("--app-h", `${Math.round(h)}px`);
    if ($("screen-battle").classList.contains("active")) Battle.resize();
    if ($("screen-title").classList.contains("active")) fitTitleStage();
  }

  function showScreen(name) {
    document.querySelectorAll(".screen").forEach(s => s.classList.toggle("active", s.id === `screen-${name}`));
    if (name === "title") fitTitleStage();
  }
  // タイトルの絵の札に、ステージ名が入らないときだけ小さくする（いちばん小さくて12px。10/31-3）
  function fitTitleStage() {
    const el = $("title-stage"), box = el.parentElement;
    el.style.fontSize = ""; el.style.whiteSpace = ""; el.style.lineHeight = ""; el.style.wordBreak = "";
    if (!$("screen-title").classList.contains("art") || !box.clientWidth) return;
    const w = box.clientWidth * 0.96;
    if (el.scrollWidth > w) el.style.fontSize = `${Math.max(12, parseFloat(getComputedStyle(el).fontSize) * w / el.scrollWidth)}px`;
    if (el.scrollWidth > w) {   // 12pxでも入らないとき（小さい画面の長い名前）は2行に。ことばのかたまりの途中では折り返さない
      el.style.whiteSpace = "normal"; el.style.lineHeight = "1.15"; el.style.wordBreak = "keep-all";
      const tn = el.firstChild;
      if (tn && tn.nodeType === 3) { const sp = document.createElement("span"); sp.innerHTML = Cards.phraseHTML(tn.textContent); el.replaceChild(sp, tn); }
    }
  }

  // タイトル画面の「レシピ ○/12」「カード ○/120」（10/25-20。前は「ふわりのカード ○枚」）
  function titleCounts() {
    $("title-recipes-label").textContent = tx("title.recipes"); $("title-cards-label").textContent = tx("title.cards");
    $("title-recipes").textContent = RecipeBook.litIds(Save.data.cards).size;
    $("title-cards").textContent = Save.cardCount();
    $("title-cards-total").textContent = window.WORDS.length;
  }
  function toTitle() {
    Battle.stop();
    Sound.play("title");
    $("title-world").textContent = `世界${world.id}　${world.name}`;
    $("title-stage").textContent = stage.name;
    titleCounts();
    showTuneTag();
    showScreen("title");
  }

  const MISS_POINTS = 100;   // 取り逃し1こあたりの減点（11/7-10）
  let reviewNext = false;    // 「ステージ1でおさらい」: 次のステージ1は、見た記録に関係なく案内を全部出す
  const heroSrc = pose => `assets/hero_${Save.data.hero || "boy"}_${pose}.png`;   // 主人公の絵（10/31-7: 制作側の地が透明な絵）（point 指さす／think 考える／joy 喜ぶ）
  // 案内（ステージ1）を結果画面とレシピ完成で出すか。出すなら見た記録をつける
  function screenHint(id) {
    if (stage.id !== 1 || (!reviewing && TutSave.load()[id])) return "";
    TutSave.mark(id);
    return window.TEXTS.hints[id];
  }
  let reviewing = false;     // 今のステージ1がおさらいか

  // 必殺ワザ（10/31-10 試作。構想メモ 6・10.5）: 宝石の数で手に入る。前の1つ目のワザ（id は clear のまま。いまは使わない）＝最初から、時間止め＝世界1の4つ目の宝石、
  //   無敵タイム＝世界2の2つ目の宝石、光のシャワー＝世界2の4つ目の宝石
  const SKILL_GET = [["stop", 1, 4], ["guard", 2, 2], ["shower", 2, 4]];   // [ワザ, 世界, 宝石の数]
  function ownedSkills() {
    const lit = RecipeBook.litIds(Save.data.cards);
    const gems = wid => window.STAGES.filter(s => s.world === wid && lit.has(s.id)).length;
    return ["clear"].concat(SKILL_GET.filter(([, wid, n]) => gems(wid) >= n).map(([id]) => id));
  }
  // 「新しい必殺ワザ『○○』を手に入れた！」の1画面。まだ見ていないワザがあれば出して、タップで next へ（なければすぐ next）
  function showNewSkill(next) {
    next(); return;   // 11/6-6 決定: 必殺ワザは最初から3つとも持っているので、「手に入れた！」の画面は出さない
    const id = ownedSkills().find(k => k !== "clear" && !Save.data.skillsSeen[k]);
    if (!id) { next(); return; }
    Save.data.skillsSeen[id] = true;
    Save.data.skill = id;   // 手に入れたワザを選んだ状態にする（持ち物選択の画面で選びなおせる）
    Save.store();
    const sk = window.TEXTS.skills;
    $("skill-got").textContent = sk.got.replace("{name}", sk[id].name);
    $("skill-desc").textContent = sk[id].desc;
    $("skill-hint").textContent = sk.gotHint;
    $("skill-tap").textContent = sk.tap;
    Sound.se("power");
    showScreen("skill");
    $("screen-skill").onclick = () => { $("screen-skill").onclick = null; showNewSkill(next); };
  }

  // rescueAgain: 結果画面の「救出の旅をもう一度」（10/25-14）。発見の旅をとばして持ち物選択から（前の発見の記録を使う）
  function toBattle(rescueAgain) {
    reviewing = reviewNext && stage.id === 1;
    showScreen("battle");
    Sound.loadWorld(stage.world);   // その世界の mp3 の曲（発見・救出・クイズ）だけを読む。読めるまでは無音（11/6-5）
    Sound.play(rescueAgain ? "rescue" : "explore");   // 発見の旅の曲。救出の旅が始まると救出の曲に替わる（曲は js/audio.js の FILE_MUSIC。11/7-4）
    // 画面が表示されてから大きさを測る
    requestAnimationFrame(() => {
      Battle.start(words, {
        stage,
        stageName: stage.name,
        fuwariCount: Save.cardCount(),
        hints: [1, 2, 5, 9].includes(stage.id) ? { seen: TutSave.load(), mark: TutSave.mark, all: reviewNext && stage.id === 1 } : null,   // 案内とチュートリアルはステージ1・5・9（初めてのときだけ。11/7-20。おさらいのときは全部）
        hero: Save.data.hero || "boy",
        firstChoice: !TutSave.load().choice,          // 持ち物選択: 初めては時間制限なし（記録は版ごと）
        bombHintSeen: !!TutSave.load().bombReady,     // 必殺ワザの案内（初めての1回だけ。記録は版ごと）
        onBombHint: () => TutSave.mark("bombReady"),
        onFirstChoice: () => TutSave.mark("choice"),
        foundIds: rescueAgain === true ? (Save.data.found[stage.id] || []) : null,
        showFps: tuneMode,   // 調整パネルのとき、1秒あたりの描画回数を右下に（10/31-14）
        onEnd: (ids, stats) => {
          // 取り逃しの減点（11/7-10 決定）: 助けられなかったことば1こにつき −100。点数の合計からも引く
          const got = new Set(ids), missN = new Set((stats.missed || []).filter(id => !got.has(id))).size;
          stats.missN = missN; stats.missPts = MISS_POINTS; stats.rawScore = stats.score;
          stats.score = Math.max(0, stats.score - missN * MISS_POINTS);
          lastStats = stats; lastIds = ids;
          // 発見の記録はブラウザに保存（10/25-15）。10のことばすべて助けたら、もういらないので消す
          if (ids.length >= words.length) delete Save.data.found[stage.id]; else Save.data.found[stage.id] = stats.found;
          Save.store();
          const m = Math.floor(stats.time / 60), sec = String(Math.floor(stats.time % 60)).padStart(2, "0");
          Tune.setInfo(`前回のバトル（${stage.name}）: ${m}分${sec}秒　回収 ${ids.length}語　被弾 ${stats.hits}回　失った機体 ${stats.downs}機　本番やり直し ${stats.gameOvers}回　${stats.score}点　fps 最低 ${Math.round(Battle.fps().min)}（救出の旅と大ボス）`);
          reviewNext = false;
          toQuiz(ids);
        }
      });
    });
  }

  function toQuiz(ids) {
    const ordered = ids.map(id => words.find(w => w.id === id));
    // クイズは吸い込めた語句の分だけ。1語もなければクイズを飛ばす
    if (!ordered.length) { toCards([]); return; }
    Cards.preloadArt(words);   // そのステージの10枚の絵を、クイズの前に読んでおく（11/7-27）
    // クイズの前に「今日あつめたことば」を3秒見せる
    showScreen("review");
    Sound.play("review");   // 今日あつめたことば: ステージ一覧の曲（11/7-4）。クイズの説明もそのまま
    Quiz.review(ordered, () => {
      // （クイズの1問目の前の説明の画面「クイズに正解すると…」は 11/7-30 にやめた。その文はクイズの扉の見出しの下に毎回出す）
      quizDoor();
    });
    // クイズの扉（11/7-19）: 「今日助けたことば」（ステージ1はクイズの説明も）のあと、1問目の前。押すか10秒で1問目へ。曲は扉からクイズの曲
    function quizDoor() {
      showScreen("door");
      Sound.play("quiz");
      Door.mount($("door-canvas"), { kind: "quiz", world: stage.world, stageId: stage.id, stageName: stage.name, tap: tx("tapToGo"), sub: window.TEXTS.quiz.doorSub }, () => {
        startQuiz();
        const f = document.createElement("div"); f.className = "door-fade"; $("app").appendChild(f);   // 光が消えていく
        setTimeout(() => f.remove(), 450);
      });
    }
    function startQuiz() {
      showScreen("quiz");
      $("quiz-hero").src = heroSrc("think");   // クイズは「考える」の絵
      RecipeBook.preload();   // 11/22-2: 宝石ができた画面の絵を、クイズのあいだに読んでおく
      Quiz.start(ordered, results => toCards(results), { slots: words, owned: Save.data.cards });
    }
  }

  // 画面の言葉（data/texts.js）
  const tx = (path, vars) => { let v = path.split(".").reduce((o, k) => (o == null ? o : o[k]), window.TEXTS); if (typeof v !== "string") return path; return vars ? v.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m)) : v; };

  // 間違えた問題にもう一度（受け直しクイズ）: カードを3秒見せてから出題する
  function startRetake(list) {
    showScreen("quiz");
    $("quiz-hero").src = heroSrc("think");
    Cards.preloadArt(words);
    Quiz.start(list, results => toCards(results, true), { preview: true, slots: words, owned: Save.data.cards });
  }

  function toCards(results, retake) {
    Sound.setTempo(1);
    // 正解した語句がカードになる
    const newIds = results.filter(r => r.correct && !Save.data.cards[r.id]).map(r => r.id);
    results.forEach(r => {
      if (r.correct) { Save.data.cards[r.id] = true; delete Save.data.retake[r.id]; }
      else if (!Save.data.cards[r.id]) Save.data.retake[r.id] = true;   // クイズで不正解 → あとで受け直せる
    });
    const owned = Save.data.cards;
    if (words.filter(w => owned[w.id]).length >= CARDS.clearCount) Save.data.cleared[stage.id] = true;
    // ベストスコア（印は 10/25-17 にやめた）。受け直しのときはバトルの記録はさわらない
    const st = (!retake && lastStats) || { score: 0, hits: 1, downs: 1 };
    const prev = Save.data.best[stage.id] || { score: 0 };
    const newBest = !retake && st.score > prev.score;
    if (!retake) Save.data.best[stage.id] = { score: Math.max(prev.score, st.score) };
    if (stage.id === 1 && !Save.data.zukanTip) Save.data.zukanTip = "pending";   // 11/22-10: ステージ1を初めてクリア → 次にステージ一覧へ戻ったとき、図鑑の案内
    Save.store();
    showScreen("cards");
    $("screen-cards").scrollTop = 0;
    Cards.showCards({
      stage, words, results, owned, newIds, stats: retake ? null : lastStats,
      record: retake ? null : { newBest, best: Save.data.best[stage.id] },
      retake, helpedCount: lastIds.length, retakeIds: Save.data.retake,
      onRetake: startRetake,
      onRescue: () => (Save.data.found[stage.id] ? toBattle(true) : toBattle()),   // 救出の旅をもう一度（10/25-14。発見の記録がないときは発見の旅から 11/7-30。記録はブラウザに保存 10/25-15）
      onRecipe: toRecipe,
      onShort: toShort,
      onRetry: toBattle,
      onTitle: toStages,
      hint: "",   // （「クイズに正解したことばが、カードになるよ」は、10/25-1 からクイズの前の画面で出す）
      onNext: () => {   // つぎへ: 同じ世界の次のステージ（なければステージ一覧）
        const nx = window.STAGES.find(s => s.id === stage.id + 1 && s.world === stage.world && (s.open || openAll));
        if (nx) { selectStage(nx.id); toBattle(); } else toStages();
      },
      heroSrc: heroSrc("joy"),
    });
  }

  // 宝石まであと○こ（11/7-10 決定）: 「救出の旅をもう一度」（今ある作り。発見の記録がなければ最初から）と「ステージ一覧へ」
  function toShort(n) {
    showScreen("short");
    Cards.showShort({ n, heroSrc: heroSrc("point"),
      onRescue: () => (Save.data.found[stage.id] ? toBattle(true) : toBattle()),
      onStages: toStages });
  }
  // レシピ完成（10/25-4）: 台座に、そのステージの宝石がはまる（初めてそろったときだけ）。12個目なら「つぎへ」で12個そろったときの画面へ
  function toRecipe() {
    const lit = RecipeBook.litIds(Save.data.cards);
    const isNew = !Save.data.gemsSeen[stage.id];
    Save.data.gemsSeen[stage.id] = true;
    Save.store();
    showScreen("recipe");
    Cards.showRecipe({ stage, words, lit, isNew, heroSrc: heroSrc("joy"), hint: "",
      onNext: () => showNewSkill(() => (isNew && lit.size >= 12 ? toStory() : toStages())) });   // 11/27-1: 12個そろったら紙芝居のエンディング（前の toEnding の1画面は呼ばない。コードは残す）   // 新しい必殺ワザは、宝石ができた画面のすぐあと（10/31-10 試作）
  }
  // レシピブック（ステージ一覧から）: 宝石をタップすると、どのステージか・レシピ名が出る
  function toRecipeBook() {
    const lit = RecipeBook.litIds(Save.data.cards);
    $("rbook-title").textContent = tx("recipeBook.title");
    $("rbook-back").textContent = tx("recipeBook.back");
    $("rbook-info").textContent = tx("recipeBook.tapHint");
    $("rbook-count").textContent = `${tx("recipeBook.head")} ${lit.size}/12`;
    Sound.play("recipeBook");   // レシピブックの曲（11/3-6。もどるとステージ一覧のタイトルの曲）
    RecipeBook.renderBook($("rbook-ring"), { lit, onTap: id => {   // 11/1: 3世界の本の絵（読み込めないときは円い台座）
      const st = window.STAGES.find(x => x.id === id);
      $("rbook-info").textContent = tx(lit.has(id) ? "recipeBook.litInfo" : "recipeBook.emptyInfo", { id, stage: st.name, recipe: st.recipe });
    } });
    showScreen("recipebook");
  }
  // 12個そろったとき（今は仮の1画面）
  function toEnding() {
    Sound.play("ending");
    $("ending-title").textContent = tx("ending.title");
    $("ending-line").textContent = tx("ending.line");
    $("ending-next").textContent = tx("ending.next");
    RecipeBook.renderBook($("ending-book"), { lit: RecipeBook.litIds(Save.data.cards) });   // 3世界の本（10/31-7。前は扇形の円い台座）
    showScreen("ending");
  }

  // ステージ一覧: 12ステージ。遊べるのは V01 ではステージ1だけ
  // ステージ一覧（10/22-1）: 世界ごとのページ。今いる世界だけ出す。世界のカード（40枚）がそろうとワープのボタン
  const worldStages = id => window.STAGES.filter(s => s.world === id);
  const worldDone = id => worldStages(id).every(s => window.WORDS.filter(w => w.stage === s.id).every(w => Save.data.cards[w.id]));
  function toStages() {
    Battle.stop();
    Sound.play("stages");   // ステージ一覧の曲（map.mp3。11/7-4）
    const wid = Math.min(window.WORLDS.length, Math.max(1, Save.data.world || 1));
    setWorldColor(wid);   // ステージ一覧の色は、出している世界の色（11/7-16）
    Sound.loadWorld(wid);   // この世界の3曲（発見・救出・クイズ）と fanfare を、いま読み始める。ステージを押したときには読み終わっているように（11/7-14。世界をまたいで戻ったときも、ここを通る）
    const wd = window.WORLDS.find(w => w.id === wid);
    $("stages-world-title").textContent = tx("worlds.title", { id: wd.id, name: wd.name });
    $("screen-stages").style.backgroundImage = `url(assets/bg_world${wd.id}.jpg)`;
    // 11/22-10 決定B: 新しいカードを取ってから図鑑をまだ開いていない間は、右上に赤い「NEW」の小さな札（新しく取ったときに1回だけ軽くはずむ）
    const nCards = Save.cardCount(), isNew = nCards > (Save.data.zukanSeen || 0), bounce = isNew && nCards > (Save.data.zukanBounce || 0);
    $("btn-zukan").innerHTML = `${tx("zukan.button")}<small>${Save.cardCount()}/${window.WORDS.length}</small>` + (isNew ? `<span class="zk-new">${tx("zukan.newBadge")}</span>` : "");   // 11/7-33: 数は2行目に小さく（3つ並べても入るように）   // 下の「タイトルへ」の横（10/25-20）
    // いちばん上に、今いる世界の帯の絵（11/1。前は台座の扇形）。宝石が枠にはまる。タップでレシピブックへ
    const litSet = RecipeBook.litIds(Save.data.cards);
    $("stages-lead").textContent = tx("recipeBook.lead");
    RecipeBook.renderBand($("stages-gems"), { lit: litSet, world: wid });
    $("stages-gems-head").textContent = tx("recipeBook.head"); $("stages-gems-count").textContent = `${litSet.size}/12`;   // 見出し「宝石 ○/12」（10/25-20・10/31-3）
    $("stages-gems").onclick = toRecipeBook;
    $("stages-total").innerHTML = totalChip();   // 合計点の札（11/7-31 決定: 12ステージの最高得点の合計。11/7-33: 下の帯の左。押せない）
    const box = $("stages-list");
    box.innerHTML = "";
    // 11/27-2（指摘126）: 次に遊ぶステージ（今いる世界で、まだクリアしていない最初のステージ）の行に、だいだい色の太い枠。1つだけ。全部クリア済みなら付けない
    const nextSt = worldStages(wid).find(s => (s.open || openAll) && !Save.data.best[s.id]);
    worldStages(wid).forEach(s => {
      const row = document.createElement("button");
      const open = s.open || openAll;   // デバッグ: すべてのステージを開く
      row.className = "stage-row" + (open ? "" : " locked notready");
      row.disabled = !open;
      const b = Save.data.best[s.id];
      const got = window.WORDS.filter(w => w.stage === s.id && Save.data.cards[w.id]).length;
      const no = document.createElement("span"); no.className = "no"; no.textContent = s.id;
      const main = document.createElement("span"); main.className = "main";
      const nm = document.createElement("span"); nm.className = "nm"; nm.textContent = s.name;
      const sub = document.createElement("span"); sub.className = "sub";
      if (open) sub.innerHTML = `<span class="si">${tx("results.cardsLine", { got, n: 10 })}</span>` + (b ? `<span class="si row-best">${tx("results.rowBest", { n: (b.score || 0).toLocaleString() })}</span>` : "");   // 11/7-31: そのステージの最高得点を小さく   // 11/7-19: 難易度とベストの点数の表記はやめた。そろったカードの数だけ
      else sub.textContent = tx("worlds.notReady");
      // 10/25-17: 印はやめた。クリアした（救出の旅を最後まで終えた）ステージは枠が光り「ステージクリア」。カードが10枚そろったステージは「10のことば」と宝石の絵（10/25-19）
      if (b) row.classList.add("cleared");
      if (nextSt && s.id === nextSt.id) row.classList.add("next-up");
      // 11/7-39 決定: 宝石は枠の右端（縦の中央）。まだないステージは、うすい宝石の影
      const marks = document.createElement("span"); marks.className = "marks";
      const lit = litSet.has(s.id);
      marks.innerHTML = (b ? `<span class="row-clear">${tx("stagesTag.cleared")}</span>` : "") + `<span class="row-gem">${gemImg(s.id, lit)}</span>`;   // 宝石があれば宝石の絵（11/7-19: 「10のことば」「ステージクリア」の札はやめた。クリアした枠が光るのはそのまま）
      main.append(nm, sub);   // 枠は2行（ステージ名／カード ○/10　最高 ○点）。11/7-39: 宝石は3行目をやめて右端に
      row.append(no, main, marks);
      if (open) row.addEventListener("click", () => { Sound.se("start"); selectStage(s.id); toBattle(); });
      box.appendChild(row);
    });
    // （初めて光ったときの案内は、10/25-19 に「ステージクリア」の表記にかえてやめた）
    // 11/7-43 決定: 世界の行き来は、画面の上のワープのボタン（「◀ 世界○へワープ」「世界○へワープ ▶」）。行き先の世界の色・帯の絵・宝石のアイコン、まわりに光の粒。
    //   次の世界へ進めるのは今までどおり、この世界のカードがそろったとき（宝石4つ）。まだなら灰色で「宝石があと○こ」。前の世界へはいつでも
    const nav = $("stages-warps"); nav.innerHTML = "";
    const gemsHere = worldStages(wid).filter(s => litSet.has(s.id)).length;
    [[wid - 1, "prev"], [wid + 1, "next"]].forEach(([to, dir]) => {
      const slot = document.createElement("div"); slot.className = "wp-slot " + dir;
      const wd2 = window.WORLDS.find(w => w.id === to);
      if (wd2) {
        const open = dir === "prev" || worldDone(wid) || openAll;
        const b = document.createElement("button");
        const ready = dir === "next" && worldDone(wid);   // 11/27-2（指摘127）: この世界の4ステージが全部そろった → 次の世界へのボタンの光を強く
        b.className = "wp-btn wdeco" + (open ? "" : " locked") + (ready ? " ready" : ""); b.dataset.w = to; b.disabled = !open;
        // 11/22-2: 帯の絵は切らずに全部見せる（前は高さ24pxで上下が切れていた）。
        //   宝石は帯の枠にはまった形で出す（上の帯と同じ。その世界でできた宝石だけ）。前の右はしの大きな宝石のアイコンはやめた
        b.innerHTML = `<span class="wp-txt">${dir === "prev" ? "◀ " : ""}${tx("worlds.warpTo", { id: to })}${dir === "next" ? " ▶" : ""}</span>`
          + `<span class="wp-band"></span>`
          + (open ? "" : `<span class="wp-need">${tx("worlds.warpNeed", { n: Math.max(1, worldStages(wid).length - gemsHere) })}</span>`);
        RecipeBook.renderBand(b.querySelector(".wp-band"), { lit: litSet, world: to });
        if (open) b.addEventListener("click", () => { Sound.se("start"); warpTo(to); });
        slot.appendChild(b);
        if (open) for (let i = 0; i < (ready ? 16 : 8); i++) {   // まわりに小さな光の粒がゆっくり舞う（常に）。11/27-2: 全部そろったときは2倍の16
          const sp = document.createElement("i"); sp.className = "wp-spark";
          const P = [[8, -4], [38, -6], [72, -3], [98, 30], [90, 104], [50, 106], [14, 103], [1, 45], [23, -5], [55, -5], [88, -2], [99, 70], [70, 105], [32, 105], [2, 80], [0, 12]][i];   // ボタンのふちのまわり（上・右・下・左）。9こ目からは、そのあいだ
          sp.style.left = `${P[0]}%`; sp.style.top = `${P[1]}%`; sp.style.animationDelay = `${-(i * 0.71).toFixed(2)}s`; sp.style.animationDuration = `${3.2 + (i % 3) * 0.7}s`;
          slot.appendChild(sp);
        }
      }
      nav.appendChild(slot);
    });
    showScreen("stages");
    $("screen-stages").scrollTop = 0;
    const zb = $("btn-zukan");
    zb.classList.remove("zk-bounce");
    if (bounce) { void zb.offsetWidth; zb.classList.add("zk-bounce"); Save.data.zukanBounce = nCards; Save.store(); }
    if (Save.data.zukanTip === "pending") setTimeout(() => { if ($("screen-stages").classList.contains("active") && Save.data.zukanTip === "pending") zukanTip(); }, 450);
  }
  // 11/22-10 決定B: ステージ1を初めてクリアして一覧に戻ったとき1回だけ、「カード図鑑」のボタンを丸で囲んで吹き出し（ほかのチュートリアルと同じ形。タップで消える）
  function zukanTip() {
    Save.data.zukanTip = true; Save.store();
    const b = $("btn-zukan").getBoundingClientRect();
    if (!b.width) return;
    const ov = document.createElement("div"); ov.id = "zukan-tip";
    const cx = b.left + b.width / 2, cy = b.top + b.height / 2, r = Math.max(b.width, b.height) / 2 + 12;
    const vw = window.innerWidth, bw = Math.min(vw - 32, 343);
    ov.innerHTML = `<div class="zt-ring" style="left:${cx - r}px;top:${cy - r}px;width:${r * 2}px;height:${r * 2}px"></div>`
      + `<div class="zt-bubble" style="left:${Math.max(16, Math.min(vw - 16 - bw, cx - bw / 2))}px;width:${bw}px;bottom:${window.innerHeight - (cy - r) + 16}px"><img src="assets/fuwari_1.png" alt=""><p>${Cards.phraseHTML(tx("zukan.tip"))}</p></div>`;
    ov.addEventListener("click", () => ov.remove());
    document.body.appendChild(ov);
  }
  // ワープの会話の演出（10/25-18）: その世界へ初めてワープするときだけ。2回目からは下の短い光
  //   11/22-11 決定F: 紙芝居方式。1画面ずつ、画面をタップすると次へ（自動では進まない）。文は一度に全部出す。画面の下に小さく「タップで次へ ▶」、最後の画面は「タップで出発！」。
  //   最後の画面のタップで出発（ふわりがはばたき、背景が次の世界へ流れる。この出発の演出だけは自動で、タップで飛ばせる）
  //   会話の文は texts.js の worlds.warpTalk、秒数はここの WARP_TALK
  const WARP_TALK = { first: 0.6, title: 2.5, end: 3.5, frame: 0.18 };   // first ＝ 1画面目を出すまでの秒、title・end ＝ 出発してから世界の名前・次の画面までの秒
  let wtTimers = [];
  function warpTalk(id) {
    const T = WARP_TALK, talk = (window.TEXTS.worlds.warpTalk || {})[id] || [];
    const box = $("warp-talk"), bubble = $("wt-bubble"), hero = $("wt-hero"), fu = $("wt-fuwari"), strip = $("wt-strip"), chars = $("wt-chars");
    const at = (sec, fn) => wtTimers.push(setTimeout(fn, sec * 1000));
    wtTimers.forEach(clearTimeout); wtTimers = [];
    $("wt-bg1").style.backgroundImage = `url(assets/bg_world${id - 1}.jpg)`;
    $("wt-bg2").style.backgroundImage = `url(assets/bg_world${id}.jpg)`;
    strip.classList.remove("go"); chars.classList.remove("fly"); bubble.classList.remove("on"); $("wt-title").classList.remove("on"); box.querySelector(".wt-flash").classList.remove("on");
    hero.src = heroSrc("think"); fu.src = "assets/fuwari_1.png";
    const wd = window.WORLDS.find(w => w.id === id);
    $("wt-title").textContent = tx("worlds.title", { id, name: wd ? wd.name : "" });
    box.classList.remove("hidden");
    Sound.play("warp");   // ワープの会話もステージ一覧と同じ曲（11/7-4）
    const finish = () => {
      wtTimers.forEach(clearTimeout); wtTimers = [];
      box.onclick = null; box.classList.add("hidden");
      Save.data.world = id; Save.store(); toStages();
    };
    const next = $("wt-next");
    next.classList.remove("on");
    let page = -1, ready = false, departed = false;
    const show = i => {   // i 画面目を出す（文は一度に全部）
      page = i; const ln = talk[i];
      bubble.textContent = ln.text; bubble.classList.toggle("hero", ln.who === "hero"); bubble.dataset.w = id; bubble.classList.add("on");   // 11/27-2（指摘135）: 枠の色は行き先の世界の色（話す人で変えない）
      hero.src = heroSrc(ln.who === "hero" ? "point" : "think");   // 主人公が話すときは「指さす」
      next.textContent = tx(i === talk.length - 1 ? "worlds.warpTalk.talkGo" : "worlds.warpTalk.talkNext"); next.classList.add("on");
      ready = true;
    };
    const depart = () => {   // 出発: ふわりがはばたき、背景が次の世界へ流れる
      departed = true;
      bubble.classList.remove("on"); next.classList.remove("on");
      chars.classList.add("fly"); strip.classList.add("go");
      Sound.se("power");
      let f = 0; const iv = setInterval(() => { f = (f + 1) % 3; fu.src = `assets/fuwari_${f + 1}.png`; }, T.frame * 1000);
      wtTimers.push(setTimeout(() => clearInterval(iv), T.end * 1000));
      at(T.title, () => { $("wt-title").classList.add("on"); Sound.se("shine"); });
      at(T.end - 0.6, () => box.querySelector(".wt-flash").classList.add("on"));
      at(T.end, finish);
    };
    box.onclick = () => {
      if (departed) { finish(); return; }   // 出発の演出はタップで飛ばせる
      if (!ready) return;
      if (page < talk.length - 1) { Sound.se("start"); show(page + 1); } else depart();
    };
    if (talk.length) at(T.first, () => show(0)); else at(T.first, depart);
  }

  // 11/7-43: 画面がさっと白く光る（0.35秒で白く → 次へ → 0.45秒で消える）
  function whiteFlash(next) {
    const f = document.createElement("div"); f.className = "white-flash"; document.body.appendChild(f);
    Sound.se("power");
    requestAnimationFrame(() => f.classList.add("on"));
    setTimeout(() => { next(); f.classList.add("off"); setTimeout(() => f.remove(), 500); }, 380);
  }
  // ワープの演出: 白く光って、次の世界の背景に切りかわる（約1.6秒）
  function warpTo(id) {
    const from = Save.data.world || 1;
    setWorldColor(id);   // ワープの会話・「世界○へ」の文字は、行き先の世界の色（11/7-16）
    // 初めては会話の演出（10/25-18）。11/7-43: 画面が白く光ってから会話に入る。前の世界へ戻るときは会話なし（下の短い光）
    if (id > from && !Save.data.warpSeen[id]) { Save.data.warpSeen[id] = true; Save.store(); whiteFlash(() => warpTalk(id)); return; }
    const fx = $("warp");
    fx.style.backgroundImage = `url(assets/bg_world${id}.jpg)`;
    $("warp-text").textContent = tx("worlds.warping", { id });
    fx.classList.remove("on"); void fx.offsetWidth; fx.classList.add("on");
    Sound.se("power");
    setTimeout(() => { Save.data.world = id; Save.store(); toStages(); }, 700);
    setTimeout(() => fx.classList.remove("on"), 1700);
  }

  // ===== オープニング（10/31-6）: 絵1枚＋その下の文の11画面。タップで次へ、右上の「とばす」、最後のあとはタイトルへ =====
  const OP_ART = 1137 / 640;   // 絵の縦横比（11/27-6: 24枚とも 640×1137）
  const STORY_FONT = 15, STORY_LH = 1.4, STORY_BAND_LH = 28.5, STORY_BAND_PAD = 10, STORY_TALK_TOP = 6;   // 11/28-6: 帯の行の高さ 15×1.9、帯の上下の余白10px（前は 21・5）。白地の上の余白は6pxのまま（8px以上だと375×667でエンディングが25回になり、シーン12の会話がはみ出すため）   // 11/27-1e: オープニング・エンディング共通の字の大きさと行間（帯の行の高さ 15×1.4）
  // ===== 11/27-6 決定: 絵は表示時に拡大縮小せず、あらかじめ同じ型に切った画像にする（オープニング・エンディング共通） =====
  //   型: 640×1137 の JPEG。上から0〜77%が絵、77%〜100%が白地（全部同じクリーム色 #fcf5e8 ＝ 画面の地の色）。作り方は docs/story_images.py
  //   表示は、この画像を枠（画面の幅いっぱい。入らなければ高さに合わせる）にそのまま置くだけ。画面ごとの拡大縮小・左右のぼかし埋めはしない
  //   画面の幅が広いときの左右の余白は、画面の地の色（白地と同じクリーム色）
  //   絵の枠・白地・帯・「タップで次へ」「○/13」「とばす」の位置は、全画面で同じpx
  const STORY_LINE = 0.77;     // 白地の上辺（絵の高さに対する割合）
  const STORY_BAND_ROWS = { op: 3, ed: 2 };   // 11/27-6 決定: ナレーションの帯の高さ（行の数。行の高さ 15px×1.4）。行が少ない画面でも高さは同じ
  const STORY_TALK_MAX = 3;    // 1回に出す会話は3つまで（11/27-1b・11/27-1e）
  // 枠と白地の位置（画面の大きさだけで決まる。どの画面でも同じ）
  function storyGeo(sc) {
    const W = sc.clientWidth, H = sc.clientHeight;
    let iw = W, ih = W * OP_ART;
    if (ih > H) { ih = H; iw = H / OP_ART; }
    const line = Math.round(ih * STORY_LINE * 10) / 10;
    return { W, H, line, left: (W - iw) / 2, iw, ih, tw: Math.min(iw, 520) - 24 };
  }
  // 絵を枠にそのまま置く（11/27-6。絵ごとの拡大縮小はしない）
  function storyPlace(g, img, paper) {
    Object.assign(img.style, { width: `${g.iw}px`, height: `${g.ih}px`, left: `${g.left}px`, top: "0px" });
    paper.style.top = `${g.line}px`;
  }
  // 会話の高さを測る（白地の幅・字の大きさで）
  function storyTextH(txt, html) { const keep = txt.innerHTML; txt.innerHTML = html; const h = txt.scrollHeight; txt.innerHTML = keep; return h; }
  // 会話を、白地に入る回に分ける: いちばん少ない回の数で。同じ回の数なら、数がなるべくそろう分け方（同じなら前の回が多め）。1回に3つまで
  function storySplit(lines, fits) {
    const n = lines.length;
    if (!n) return [[]];
    const parts = (a, k) => k === 1 ? [[n - a]] : [].concat(...[1, 2, 3].filter(s => a + s < n).map(s => parts(a + s, k - 1).map(r => [s, ...r])));
    for (let k = Math.ceil(n / STORY_TALK_MAX); k <= n; k++) {
      const cands = parts(0, k).filter(z => z.every(s => s >= 1 && s <= STORY_TALK_MAX))
        .sort((x, y) => (Math.max(...x) - Math.min(...x)) - (Math.max(...y) - Math.min(...y)) || y[0] - x[0]);
      for (const sizes of cands) {
        const groups = []; let a = 0; for (const s of sizes) { groups.push(lines.slice(a, a + s)); a += s; }
        if (groups.every((gr, j) => fits(gr, j === k - 1))) return groups;
      }
    }
    return lines.map(l => [l]);
  }

  const opSrc = i => `assets/op_${String(i + 1).padStart(2, "0")}.jpg`;
  const opPre = [];
  function opPreload(i) { if (i < window.TEXTS.opening.screens.length && !opPre[i]) opPre[i] = Object.assign(new Image(), { src: opSrc(i) }); }
  let opIdx = 0, opPart = 0, opParts = [];
  // 11/27-1e 決定: 話す人の名前のない文（地の文）は、エンディングと同じ帯（絵の上部）に。会話だけを白地に、1回に3つまで（こえたら次のタップ。文は変えない）
  //   帯はその絵の最初の回だけ。会話のない絵（画面5）は帯だけ
  const OP_WHO = /^([^「」、。！？\s（）]{1,6}(?:（[ぁ-んー]+）)?)(「[\s\S]*」)$/;   // 11/22-1: 名前にふりがなのかっこ書きがあっても（「美容師（びようし）」）話す人の名前に
  const OP_FOOT = 40;          // 下の「タップで次へ」「○/11」の場所
  function opChunks(lines) {
    const narr = lines.filter(l => !OP_WHO.test(l)), talk = lines.filter(l => OP_WHO.test(l));
    const sc = $("screen-opening"), g = storyGeo(sc), txt = $("op-text");
    Object.assign(txt.style, { width: `${g.tw}px`, fontSize: `${STORY_FONT}px`, lineHeight: String(STORY_LH) });
    const room = g.H - OP_FOOT - (g.line + STORY_TALK_TOP);   // 11/27-5: 白地の高さ（線から下、下の文字の上まで）
    const bands = storyBandGroups($("op-band"), g, narr, opHTML, STORY_BAND_ROWS.op);   // 11/27-7: 帯に入らない地の文は次のタップへ
    const talks = storySplit(talk, gr => storyTextH(txt, gr.map(opLineHTML).join("")) <= room + 0.5);
    return storyParts(bands, talks);
  }
  // 11/27-1e: ルビをつけた文（「洗（あら）った」のかっこ書きは漢字の上のルビに。11/7-30）。「——」は前の1字とくっつけて行の頭に来ないように（11/7-30）
  //   改行はエンディングと同じ: 文字単位でふつうに折り返す（語のまとまりで止めない）。禁則は CSS の line-break: strict
  const opHTML = t => Ruby.html(Ruby.inline(t)).replace(/([^\s<>;])(―+|—+)/g, '<span class="rbw">$1$2</span>');
  // 会話: 話す人の名前は文頭に色つき（エンディングと同じ。名前のあとは白地の幅いっぱいで、字下げなし）
  function opLineHTML(l) {
    const m = l.match(OP_WHO);
    return m ? `<p><span class="ed-who">${opHTML(m[1])}</span>${opHTML(m[2])}</p>` : `<p>${opHTML(l)}</p>`;
  }
  // 11/27-5・11/27-6: 絵の枠と白地は全画面で同じ（storyGeo）。文の量で絵の大きさを変えない
  function layoutOpening() {
    const sc = $("screen-opening"), txt = $("op-text");
    if (!sc.clientWidth || !sc.clientHeight) return;
    const g = storyGeo(sc);
    Object.assign(txt.style, { width: `${g.tw}px`, fontSize: `${STORY_FONT}px`, lineHeight: String(STORY_LH), top: `${g.line + STORY_TALK_TOP}px` });
    storyPlace(g, $("op-img"), $("op-paper"));
    const band = $("op-band");
    Object.assign(band.style, { left: `${g.left}px`, width: `${g.iw}px`, fontSize: `${STORY_FONT}px`, lineHeight: `${STORY_BAND_LH}px` });
    storyBand(band, opParts[opPart].narr.map(opHTML), STORY_BAND_ROWS.op);
    const r = txt.getBoundingClientRect(), s0 = sc.getBoundingClientRect();
    return { fit: r.bottom - s0.top <= g.H - OP_FOOT + 0.5, over: Math.round(r.bottom - s0.top - (g.H - OP_FOOT)) };
  }
  function showOpeningPage(i) {
    const list = window.TEXTS.opening.screens;
    opIdx = i;
    opPreload(i); opPreload(i + 1); opPreload(i + 2);   // 見ているあいだに次の絵を先に読む
    const img = $("op-img");
    img.classList.remove("in"); void img.offsetWidth; img.classList.add("in");
    img.style.visibility = "";
    img.onerror = () => { img.style.visibility = "hidden"; };   // 絵が読めなくても、文は読める
    img.src = opSrc(i);
    opParts = opChunks(list[i]);
    $("op-page").textContent = `${i + 1}/${list.length}`;   // 数字は絵の枚数のまま
    showOpeningPart(0);
  }
  // 同じ絵のまま、文だけ切りかえる（10/31-8）
  function showOpeningPart(k) {
    opPart = k;
    const txt = $("op-text");
    txt.innerHTML = opParts[k].talk.map(opLineHTML).join("");
    $("op-tap").textContent = tx(k + 1 < opParts.length ? "opening.more" : "opening.tap");
    const r = layoutOpening();
    storyTalkIn("op", txt, $("op-band"));   // 11/27-7: 帯があれば、ワイプが終わってから会話
    return r;
  }
  // 確かめ用（11/27-1e・11/27-5）: オープニングの全部の回が入るか、帯の段の数・会話の数
  window.__opFit = fn => {   // fn: 各回で呼ぶ確かめの関数（結果は x に）
    showScreen("opening"); const out = [];
    window.TEXTS.opening.screens.forEach((_, i) => {
      showOpeningPage(i);
      opParts.forEach((p, k) => {
        const r = showOpeningPart(k), band = $("op-band");
        out.push(Object.assign({ screen: i + 1, part: k + 1, narr: p.narr.length, talk: p.talk.length, rows: band.children.length,
          bandBottom: Math.round(band.getBoundingClientRect().bottom), textTop: Math.round($("op-text").getBoundingClientRect().top),
          lines: +band.dataset.lines || 0 }, r, fn ? { x: fn() } : {}));
      });
    });
    return out;
  };
  function toOpening() {
    $("op-skip").textContent = tx("opening.skip");
    showScreen("opening");
    Sound.play("opening");   // タイトルの曲の打楽器なし（11/3-7）
    showOpeningPage(0);
  }
  function endOpening() {
    Save.data.openingSeen = true; Save.store();
    if (Save.data.introSeen) toTitle(); else showScreen("intro");   // 最初の起動では、このあと目的の画面と主人公選び（終わるとタイトルへ）
  }

  // ===== エンディング（11/27-1 決定・指摘94。11/27-1b で画面の分け方を作り直し）: 紙芝居。絵の下の白地に会話、絵の上部にナレーションの帯 =====
  //   11/27-1b 決定: めくる回数は20回以内。字の大きさは全画面で固定（14px・行間1.4）。絵は白地（下3分の1）以外を隠さない（ナレーションの細い帯だけ上にのせる）
  //   1画面 ＝ そのシーンの会話3つまで（白地に。話す人の名前は文頭に色つき）。白地に入らないシーンは、なるべく同じ数ずつに分ける（11/27-5 から、その場で測って決める）
  //   ナレーションは、そのシーンの最初の画面で、絵の上部に半透明の黒い帯（白い字）。いくつもあれば続けて1本の帯に。2行をこえるときは帯を2段に
  //   文は texts.js の ending.lines（シナリオのまま。ふりがなは data/ruby.js）。話す人は who（"" はナレーション）
  //   曲: シーン1〜7 は recipe（1回だけ）、シーン8〜12 は title（くり返し）。切りかえは Sound.play の場面転換（0.3秒で小さく → 0.4秒の無音）
  // 11/27-1e 決定: オープニングとエンディングの字は15px・行間1.4にそろえる。ただしエンディングは画面数が20をこえるなら14pxのまま
  //   → 15px にすると 375×667 で21画面になるので、エンディングの会話は14pxのまま（帯は15px）
  const ED_FONT = 14;
  const ED_TITLE_FROM = 8;     // この絵の番号（シーン8）から title の曲
  const ED_FOOT = 32, ED_FOOT_LAST = 84;   // 下の「タップで次へ」の場所。最後の画面は「タイトルへ」のボタンの場所（ボタンは文の下、白地の中）
  const edSrc = n => `assets/ending/e${String(n).padStart(2, "0")}.jpg`;
  const edPre = {};
  function edPreload(n) { if (n >= 1 && n <= 13 && !edPre[n]) edPre[n] = Object.assign(new Image(), { src: edSrc(n) }); }
  let edIdx = 0, edImg = 0, edSong = "", edList = [];
  // 画面の一覧: シーンごとに会話を白地に入る回に分ける（storySplit）。ナレーションはそのシーンの最初の画面に。最後のシーンの最後の回は「タイトルへ」の場所も空ける
  function edPages() {
    const scenes = [], pages = [];
    for (const l of window.TEXTS.ending.lines) {
      let s = scenes[scenes.length - 1];
      if (!s || s.scene !== l.scene) scenes.push(s = { scene: l.scene, img: l.img, narr: [], talk: [] });
      (l.who ? s.talk : s.narr).push(l);
    }
    const sc = $("screen-story"), g = storyGeo(sc), txt = $("ed-text");
    Object.assign(txt.style, { width: `${g.tw}px`, fontSize: `${ED_FONT}px`, lineHeight: String(STORY_LH) });
    const room = foot => g.H - foot - (g.line + STORY_TALK_TOP);
    scenes.forEach((s, si) => {
      const lastScene = si === scenes.length - 1;
      const bands = storyBandGroups($("ed-band"), g, s.narr, l => Ruby.html(l.text), STORY_BAND_ROWS.ed);   // 11/27-7: 帯に入らない地の文は次のタップへ
      const talks = storySplit(s.talk, (gr, lastGroup) => storyTextH(txt, gr.map(edTalkHTML).join("")) <= room(lastScene && lastGroup ? ED_FOOT_LAST : ED_FOOT) + 0.5);
      storyParts(bands, talks).forEach(p => pages.push(Object.assign({ scene: s.scene, img: s.img }, p)));
    });
    return pages;
  }
  // 11/27-1c 決定: 会話は文字単位でふつうに折り返す（語のまとまりで改行を止める処理 Cards.phraseHTML は使わない。ルビは漢字のかたまりの上につくので、そのかたまりの中では折り返さない）
  const edTalkHTML = l => `<p><span class="ed-who">${Ruby.html(l.who)}</span>「${Ruby.html(l.text)}」</p>`;
  // ===== ナレーションの帯（オープニング・エンディング共通） =====
  //   11/27-6 決定: 帯は高さを固定した1つの箱（オープニング3行分、エンディング2行分）。上辺の位置も固定。文は帯の左上から。
  //   地の文がいくつもあるときも、同じ箱の中に行として入れる（段ごとに別の帯にしない）。分け方は、行の数がいちばん少なくなる分け方
  //   （同じ行の数なら、文の切れ目で改行する分け方。最大3つに分ける）。行が少ない画面でも帯の高さは変えない
  //   出るときは左から右へのワイプ（11/27-1f。CSS の .ed-band-row。1.2秒・端は24pxぼかす。行のまとまりが複数なら上から0.33秒ずつずらす。11/28-3 で1.2秒・0.33秒）。帯はタップを受けないので、途中でも次へ進める
  //   11/28-5 決定: 文が複数あるときは、帯全体を一度にワイプせず、文を1本ずつ順に左から右へワイプで出す（折り返した文は2行まとめて1回）。帯の箱は先に出しておく
  const STORY_WIPE = 0.9, STORY_WIPE_STEP = 0.2, STORY_TALK_GAP = 0.5;   // 11/28-5: 文1本のワイプ0.9秒（CSS の .ed-band-s と同じ）・文と文の間0.2秒・最後の文のあと会話まで0.5秒   // 11/28-3: ワイプ1.2秒（CSS の band-wipe と同じ）・段のずれ0.33秒。11/28-4: ワイプ後から会話までの間0.5秒（11/28-3 は1.3）（11/28-1 は0.9・0.25・1.0）
  function storyBandBest(box, texts) {   // いちばん行の少ない分け方を帯に描いて、その行の数を返す
    const draw = parts => {
      box.innerHTML = parts.map((r, j) => `<div class="ed-band-row">${r.map(t => `<span class="ed-band-s">${t}</span>`).join("　")}</div>`).join("");
      return [...box.children].reduce((t, e) => t + Math.round(e.clientHeight / STORY_BAND_LH), 0);
    };
    const n = texts.length, cuts = k => k === 1 ? [[]] : k === 2 ? [...Array(n - 1)].map((_, i) => [i + 1]) : [].concat(...[...Array(n - 2)].map((_, i) => [...Array(n - 2 - i)].map((_, j) => [i + 1, i + 2 + j])));
    const part = c => [0, ...c, n].slice(0, -1).map((x, i) => texts.slice(x, [...c, n][i]));
    let best = null;
    for (let k = 1; k <= Math.min(3, n); k++) for (const c of cuts(k)) { const m = draw(part(c)); if (!best || m <= best.m) best = { m, c }; }
    return draw(part(best.c));
  }
  function storyBand(box, texts, rows) {   // texts: ルビつきの HTML の文。rows: 帯の高さ（行の数）
    box.style.display = texts.length ? "" : "none";
    box.style.height = `${rows * STORY_BAND_LH + STORY_BAND_PAD * 2}px`;   // 上下の内側の余白 5px ずつ。11/27-7: 高さは固定（入らない文は storyBandGroups で次のタップに回してある）
    if (!texts.length) { box.innerHTML = ""; box.dataset.lines = 0; return; }
    box.dataset.lines = storyBandBest(box, texts);   // 確かめ用: 行の数
    box.querySelectorAll(".ed-band-s").forEach((e, k) => {   // 11/28-5: 文ごとに順に（0.9秒＋0.2秒ずつずらす）
      e.style.animationDelay = `${(k * (STORY_WIPE + STORY_WIPE_STEP)).toFixed(2)}s`;
      e.addEventListener("animationend", () => e.classList.add("open"));
    });
  }
  // 11/27-7 決定: 帯の高さは固定のまま。帯に入らない地の文は次のタップで帯を入れ替えて出す（文の切れ目で区切る。順番はそのまま）
  function storyBandGroups(box, g, items, html, rows) {
    Object.assign(box.style, { display: "", left: `${g.left}px`, width: `${g.iw}px`, fontSize: `${STORY_FONT}px`, lineHeight: `${STORY_BAND_LH}px` });
    const groups = []; let cur = [];
    for (const it of items) {
      if (cur.length && storyBandBest(box, cur.concat(it).map(html)) > rows) { groups.push(cur); cur = []; }
      cur.push(it);
    }
    if (cur.length) groups.push(cur);
    box.innerHTML = "";
    return groups;
  }
  // 回の一覧: 帯の入れ替えの回（会話なし）→ 帯の最後の回で会話の1つめ → 会話の続き（帯なし）
  function storyParts(bands, talks) {
    const out = bands.slice(0, -1).map(b => ({ narr: b, talk: [] }));
    talks.forEach((t, j) => out.push({ narr: j ? [] : (bands[bands.length - 1] || []), talk: t }));
    return out;
  }
  // 11/27-7 決定: ナレーションを読んでから会話に進めるよう、帯のワイプが終わってから会話を出す
  //   帯が新しく出る回: ワイプ（文1本0.9秒、文と文の間0.2秒。11/28-5）が終わって0.5秒後に（11/28-4）、会話を0.4秒でふわっと出す。帯のない回は会話をすぐ出す
  //   会話が出る前（帯のワイプ中も）にタップされたら、動きを飛ばしてその回の全部を出す（次へは進まない）。もう一度タップで次へ
  //   11/28-2 決定: 同じ画面の中の会話（2〜3つ）は一度に出さず、1つずつ順に出す（タップの回数は変えない）。
  //   1つ目が0.4秒でふわっと出たあと0.9秒置いて2つ目、さらに0.9秒置いて3つ目（11/28-3）（帯のない回も、1つ目はすぐ・以降は同じ間隔）。
  //   会話が全部出る前のタップは、残りをすぐ全部出す（次へは進まない）
  const STORY_TALK_FADE = 0.4, STORY_TALK_NEXT = 0.9;   // 11/28-3: ふわっと0.4秒（CSS の talk-in と同じ）・会話と会話の間0.9秒（11/28-2 は0.3・0.7）
  const storyWait = {};
  function storyTalkIn(kind, txt, band) {
    const w = storyWait[kind] || (storyWait[kind] = {});
    clearTimeout(w.timer);
    const rows = band.style.display === "none" ? 0 : band.querySelectorAll(".ed-band-s").length;   // 11/28-5: 文の数
    const ps = [...txt.children];
    w.txt = txt; w.band = band; w.ps = ps;
    txt.classList.remove("in"); txt.style.visibility = "";
    ps.forEach(e => { e.classList.remove("talk-in"); e.style.visibility = "hidden"; });
    let i = 0;
    const step = () => {
      const e = ps[i++];
      if (e) { e.style.visibility = ""; void e.offsetWidth; e.classList.add("talk-in"); }
      w.busy = i < ps.length;
      if (w.busy) w.timer = setTimeout(step, (STORY_TALK_FADE + STORY_TALK_NEXT) * 1000);
    };
    w.busy = true;
    if (!rows) step();
    else w.timer = setTimeout(step, (STORY_WIPE * rows + STORY_WIPE_STEP * (rows - 1) + STORY_TALK_GAP) * 1000);
  }
  function storySkip(kind) {   // 動きの途中なら全部を出して true（そのタップでは次へ進まない）
    const w = storyWait[kind];
    if (!w || !w.busy) return false;
    clearTimeout(w.timer); w.busy = false;
    w.band.querySelectorAll(".ed-band-s").forEach(e => { e.style.animation = "none"; e.classList.add("open"); });
    w.ps.forEach(e => { if (e.style.visibility === "hidden") { e.style.visibility = ""; e.classList.remove("talk-in"); } });
    return true;
  }
  // 11/27-5・11/27-6: 絵の枠と白地は全画面で同じ（storyGeo）。絵は枠にそのまま置く（storyPlace）。会話は白地の上辺から下
  function layoutStory() {
    const sc = $("screen-story"), txt = $("ed-text"), pg = edList[edIdx];
    if (!sc.clientWidth || !sc.clientHeight || !pg) return {};
    const g = storyGeo(sc);
    storyPlace(g, $("ed-img"), $("ed-paper"));
    Object.assign(txt.style, { width: `${g.tw}px`, fontSize: `${ED_FONT}px`, lineHeight: String(STORY_LH), top: `${g.line + STORY_TALK_TOP}px` });   // 11/27-1c: 左右の余白は12pxずつ
    const band = $("ed-band");
    Object.assign(band.style, { left: `${g.left}px`, width: `${g.iw}px`, fontSize: `${STORY_FONT}px`, lineHeight: `${STORY_BAND_LH}px` });   // 11/27-1e: 帯の字も15px。11/28-6: 行の高さ28.5px
    storyBand(band, pg.narr.map(l => Ruby.html(l.text)), STORY_BAND_ROWS.ed);
    const last = edIdx === edList.length - 1, reserve = last ? ED_FOOT_LAST : ED_FOOT;
    const r = txt.getBoundingClientRect(), s0 = sc.getBoundingClientRect();
    return { fit: r.bottom - s0.top <= g.H - reserve + 0.5, over: Math.round(r.bottom - s0.top - (g.H - reserve)) };
  }
  function showStoryPage(i) {
    const pg = edList[i];
    edIdx = i;
    if (pg.img !== edImg) {   // 次の絵
      edImg = pg.img;
      edPreload(edImg + 1); edPreload(edImg + 2);
      const img = $("ed-img");
      img.classList.remove("in"); void img.offsetWidth; img.classList.add("in");
      img.style.visibility = "";
      img.onerror = () => { img.style.visibility = "hidden"; };
      img.src = edSrc(edImg);
      $("ed-page").textContent = `${edImg}/13`;   // 絵の枚数のまま（2画面に分けたシーンは同じ数が続く）
      const song = edImg >= ED_TITLE_FROM ? "title" : "ending";
      if (song !== edSong) { edSong = song; Sound.play(song); }
    }
    const txt = $("ed-text");
    txt.innerHTML = pg.talk.map(edTalkHTML).join("");
    const last = i === edList.length - 1;
    $("ed-tap").textContent = last ? "" : tx("ending.tap");
    $("ed-go").classList.toggle("hidden", !last);
    const r = layoutStory();
    storyTalkIn("ed", txt, $("ed-band"));   // 11/27-7: 帯があれば、ワイプが終わってから会話
    return r;
  }
  // 確かめ用: 全部の画面が白地に入るか
  window.__edFit = fn => { showScreen("story"); edList = edPages(); edImg = 0; const out = edList.map((p, i) => Object.assign({ scene: p.scene, talk: p.talk.length }, showStoryPage(i), { lines: +$("ed-band").dataset.lines || 0 }, fn ? { x: fn(i) } : {})); return out; };
  function toStory() {
    $("ed-skip").textContent = tx("ending.skip");
    $("ed-go").textContent = tx("ending.toTitle");
    edImg = 0; edSong = "";
    edPreload(1); edPreload(2);
    showScreen("story");
    edList = edPages();   // 11/27-5: 画面の大きさで白地の高さが決まるので、画面を出してから分ける
    showStoryPage(0);
  }
  function endStory() {
    Save.data.endingSeen = true; Save.store();
    $("btn-ending").classList.remove("hidden");
    toTitle();
  }

  // カード図鑑（10/22-1）: 今いる世界の、ステージごとの10枚。持っているカードは語句と一言メモ、ないものは「？」
  // 12ステージの最高得点の合計（11/7-31）
  function totalChip() { return `<span class="lb">${tx("results.totalLabel")}</span><b>${totalBest().toLocaleString()}<small>点</small></b>`; }   // 救出の旅の「スコア」の札と同じ見た目（11/7-32）
  function totalBest() { return Object.entries(Save.data.best).filter(([id]) => +id >= 1 && +id <= 12).reduce((a, [, b]) => a + ((b && b.score) || 0), 0); }
  // 11/7-40 決定: 図鑑を開くと、まず「扉」（世界1〜3の大きなボタン。世界の色・帯の絵・集めた数・宝石の数）。いちばん上に合計点の札（緑）。
  //   今いる世界のボタンを少し強調。ボタンを押すと、その世界の4ステージ分のカード（上に「◀ 図鑑の扉へ」）
  function toZukan() {
    Save.data.zukanSeen = Save.data.zukanBounce = Save.cardCount(); Save.store();   // 11/22-10: 図鑑を開いた → 「NEW」の札は消える
    Sound.play("zukan");   // カード図鑑はタイトルの曲（11/7-4）
    const here = Save.data.world || 1, lit = RecipeBook.litIds(Save.data.cards);
    const img = `<img class="zk-title-img" src="assets/zukan_title.png" alt="${tx("zukan.title")}">`;
    $("zukan-title").innerHTML = `${img}<br><span class="zk-door-total score-chip flat">${totalChip()}</span>`;
    $("zukan-title").querySelector("img").onerror = e => e.target.replaceWith(document.createTextNode(tx("zukan.title")));
    $("zukan-nav").innerHTML = "";
    const box = $("zukan-list");
    box.innerHTML = "";
    const door = document.createElement("div"); door.className = "zk-door";
    window.WORLDS.forEach(w => {
      const sts = worldStages(w.id), ids = new Set(sts.map(s => s.id));
      const words = window.WORDS.filter(x => ids.has(x.stage)), got = words.filter(x => Save.data.cards[x.id]).length;
      const gems = sts.filter(s => lit.has(s.id)).length;
      const b = document.createElement("button");
      b.className = "zk-door-btn wdeco" + (w.id === here ? " here" : ""); b.dataset.w = w.id;
      b.innerHTML = `<span class="zd-name">${tx("worlds.title", { id: w.id, name: w.name })}</span>`
        + `<span class="zd-band"></span>`
        + `<span class="zd-nums">${w.id === here ? `<span class="zd-here">${tx("zukan.here")}</span>` : ""}<span>${tx("zukan.doorCards", { got, n: words.length })}</span><span>${tx("zukan.doorGems", { got: gems, n: sts.length })}</span></span>`;
      RecipeBook.renderBand(b.querySelector(".zd-band"), { lit, world: w.id });
      b.addEventListener("click", () => { Sound.se("start"); toZukanWorld(w.id); });
      door.appendChild(b);
    });
    box.appendChild(door);
    $("screen-zukan").classList.add("door");   // 11/7-41: 扉は1画面に入るよう、下のボタンの上の余白をつめる
    $("btn-zukan-back").textContent = tx("zukan.back");
    showScreen("zukan");
    $("screen-zukan").scrollTop = 0;
  }
  function toZukanWorld(wid) {
    // 見出しは制作側の絵 g_title（11/1）。絵が読めなければ今までの文字
    const sub = `<span class="zk-sub-row"><small>${tx("worlds.title", { id: wid, name: window.WORLDS.find(w => w.id === wid).name })}</small><span class="score-chip flat">${totalChip()}</span></span>`;   // 11/7-32: 世界の行の右端に合計点の札
    $("zukan-nav").innerHTML = "";
    const bk = document.createElement("button"); bk.className = "ub back ub-s"; bk.textContent = tx("zukan.toDoor"); bk.addEventListener("click", toZukan);   // 11/7-40
    $("zukan-nav").appendChild(bk);
    $("screen-zukan").classList.remove("door");
    $("zukan-title").innerHTML = `<img class="zk-title-img" src="assets/zukan_title.png" alt="${tx("zukan.title")}"><br>${sub}`;
    $("zukan-title").querySelector("img").onerror = () => { $("zukan-title").innerHTML = `${tx("zukan.title")}<br>${sub}`; };
    const box = $("zukan-list");
    box.innerHTML = "";
    worldStages(wid).forEach(s => {
      const ws = window.WORDS.filter(w => w.stage === s.id).sort((a, b) => (a.order || 0) - (b.order || 0));
      const sec = document.createElement("div"); sec.className = "zukan-stage";
      const h = document.createElement("h3"); h.textContent = `${s.id}　${s.name}`;
      const done = ws.every(w => Save.data.cards[w.id]);
      const rc = document.createElement("p"); rc.className = "rc"; rc.textContent = done ? tx("zukan.recipe", { name: s.recipe }) : tx("zukan.recipeYet");
      // 世界1は、ステージの見出しを制作側の絵 gw1_1〜4 に（11/1）。絵の「レシピ：〜」の行は消してあり、同じ場所にゲームが「宝石：〜」を描く
      let head = h;
      if (s.world === 1 && s.id <= 4) {
        head = document.createElement("div"); head.className = "zk-head";
        const im = document.createElement("img"); im.src = `assets/zukan_s${s.id}.png`; im.alt = h.textContent;
        im.onerror = () => { head.replaceWith(h, rc); };
        rc.classList.add("on-art");
        head.append(im, rc);
      }
      const list = document.createElement("div"); list.className = "cards-list";
      ws.forEach(w => {
        const c = document.createElement("div");
        if (Save.data.cards[w.id]) {
          c.className = "card";
          const wd = Cards.wordEl(w);
          const m = document.createElement("div"); m.className = "m"; m.innerHTML = Cards.phraseHTML(w.memo);
          const art = Cards.artEl(w); if (art) { c.appendChild(art); c.classList.add("has-pic"); }   // カードの絵（11/6-6）
          c.append(wd, m);
        } else { c.className = "card empty"; c.appendChild(Cards.missMarks()); }   // 11/27-2（指摘131）: 絵の場所に大きな「？」と、右上に「未獲得」の札（前は「？」の字だけ・薄い点線の枠）
        list.appendChild(c);
      });
      if (head === h) sec.append(h, rc, list); else sec.append(head, list);
      box.appendChild(sec);
    });
    $("btn-zukan-back").textContent = tx("zukan.back");
    showScreen("zukan");
    $("screen-zukan").scrollTop = 0;
  }

  // ===== バトルの一時停止メニュー =====
  function openPause() {
    if (!$("screen-battle").classList.contains("active")) return;
    Battle.pause();
    Sound.suspend();
    $("pm-debug").classList.toggle("hidden", !debugMode);
    $("pause-menu").classList.remove("hidden");
  }
  function closePause(after) {
    $("pause-menu").classList.add("hidden");
    Sound.resume();
    after && after();
  }
  function quitBattle(to) {   // バトルをやめる（記録はのこさない）
    Battle.stop();
    closePause(to);
  }

  // ===== デバッグメニュー =====
  function refreshDebugButtons() {
    $("dbg-open-all").textContent = `すべてのステージを開く: ${openAll ? "オン" : "オフ"}`;
    $("dbg-invincible").textContent = `無敵: ${BATTLE.debugInvincible ? "オン" : "オフ"}`;
    $("dbg-odai").textContent = `お題バトル: ${BATTLE.odai ? "オン" : "オフ"}`;
    const el = $("title-stage");
    el.querySelectorAll(".title-tag.dbg").forEach(x => x.remove());
    if (debugMode) { const t = document.createElement("span"); t.className = "title-tag dbg"; t.textContent = "デバッグ"; el.appendChild(t); }
  }
  function openDebug() { refreshDebugButtons(); $("debug-menu").classList.remove("hidden"); }

  // ?debug（10/31-10 試作だけ）: 世界1の宝石4つ・カード40枚から始める（時間止めの「手に入れた！」は見たことにする）
  function debugStart() {
    if (!/[?&]debug/.test(window.location.search)) return;
    const d = Save.data;
    window.WORDS.filter(w => w.stage <= 4).forEach(w => { d.cards[w.id] = true; delete d.retake[w.id]; });
    [1, 2, 3, 4].forEach(id => { d.cleared[id] = true; d.gemsSeen[id] = true; if (!d.best[id]) d.best[id] = { score: 0 }; });
    if (!d.hero) d.hero = "boy";
    d.introSeen = true; d.openingSeen = true;
    if (!d.skillsSeen.stop) { d.skillsSeen.stop = true; d.skill = "stop"; }
    Save.store();
  }

  function init() {
    Save.load();
    debugStart();
    Tune.load();
    selectStage(1);

    fitHeight();
    window.addEventListener("resize", fitHeight);
    if (window.visualViewport) window.visualViewport.addEventListener("resize", fitHeight);

    // ドラッグ中に画面がスクロールしないようにする（クイズなどスクロールできる画面は除く）
    document.addEventListener("touchmove", e => {
      if (!e.target.closest || !e.target.closest(".screen.scroll, .tune, .overlay")) e.preventDefault();
    }, { passive: false });
    // ダブルタップでの拡大を防ぐ
    document.addEventListener("dblclick", e => e.preventDefault());

    // タイトルの曲（mp3）は、最初の画面が出たあと（load のあと）に読む。読めるまでは合成曲（11/6-6）
    const nextWorld = () => Math.min(window.WORLDS.length, Math.max(1, Save.data.world || 1));   // 次に遊ぶ世界（ステージ一覧で出す世界）。そのあとに、その世界の発見の曲も（11/7-14）
    if (document.readyState === "complete") Sound.preloadCommon(nextWorld()); else window.addEventListener("load", () => Sound.preloadCommon(nextWorld()));
    // 音は「スタート」をタップしたときに解禁する（iOSの制限）
    $("btn-start").addEventListener("click", () => {
      Sound.unlock();
      Sound.se("start");
      toStages();
    });
    $("btn-stages-back").addEventListener("click", toTitle);

    // バトルの一時停止メニュー
    $("btn-pause").addEventListener("click", openPause);
    $("pm-continue").addEventListener("click", () => closePause(() => Battle.resume()));
    // 音のオン・オフ（タイトルと一時停止メニュー）
    const refreshSound = () => document.querySelectorAll(".sound-btn").forEach(b => {
      b.textContent = window.TEXTS.sound[Sound.muted ? "off" : "on"];
      b.classList.toggle("muted", Sound.muted);
    }) || (document.querySelector(".title-note").style.visibility = Sound.muted ? "hidden" : "");   // 「音が出ます」は音がオフなら消す（11/7-30）
    const toggleSound = () => { Sound.setMuted(!Sound.muted); SoundPref.set(Sound.muted); refreshSound(); };
    $("btn-sound").addEventListener("click", toggleSound);
    $("pm-sound").addEventListener("click", toggleSound);
    Sound.setMuted(SoundPref.muted());
    refreshSound();
    // 説明をもう一度: その場で説明を紙芝居のように見せ、次にステージ1を遊ぶときも、もう一度チュートリアルを出す
    // ステージ1でおさらい: 今のバトルをやめて、ステージ1を案内つきで始める（見た記録に関係なく全部出す）
    $("pm-tutorial").textContent = window.TEXTS.pause.review;
    $("pm-tutorial").addEventListener("click", () => quitBattle(() => { selectStage(1); reviewNext = true; toBattle(); }));
    // デバッグ: 案内の文を紙芝居で見る
    $("dbg-slides").textContent = window.TEXTS.pause.slides;
    $("dbg-slides").addEventListener("click", () => closePause(() => Battle.tutorialSlides()));
    // 目的の画面（初めて開いたときだけ）と、主人公を選ぶ画面
    $("intro-lines").innerHTML = window.TEXTS.intro.lines.map(l => `<p>${l.replace(/\n/g, "<br>")}</p>`).join("");
    $("intro-tap").textContent = window.TEXTS.intro.tap;
    $("screen-intro").addEventListener("click", () => showScreen("hero"));
    $("hero-title").textContent = window.TEXTS.intro.heroTitle;
    ["boy", "girl"].forEach(h => {
      $(`hero-${h}-name`).textContent = window.TEXTS.intro[h];
      $(`hero-${h}`).addEventListener("click", () => { Save.data.hero = h; Save.data.introSeen = true; Save.store(); toTitle(); });
    });
    $("btn-zukan").addEventListener("click", toZukan);
    // （右上の「レシピブック」ボタンは 10/25-17 に消した。ステージ一覧のいちばん上の宝石をタップ）
    $("rbook-back").addEventListener("click", toStages);
    $("ending-next").addEventListener("click", toStages);
    // 目的の画面の台座（空）と一言
    RecipeBook.renderBook($("intro-book"), { lit: new Set() });   // 3世界の本の空の枠（10/31-8。前は扇形の円い台座）
    $("intro-book-caption").innerHTML = tx("intro.bookCaption").replace(/\n/g, "<br>");
    // デバッグ: すべてのカードをそろえる（12個の宝石の演出を確かめる用。宝石がはまる演出は、まだ見ていないステージで出る）
    $("dbg-all-cards").addEventListener("click", () => {
      window.WORDS.forEach(w => { Save.data.cards[w.id] = true; });
      Save.store();
      titleCounts();
      $("dbg-all-cards").textContent = "すべてのカードをそろえた";
    });
    $("btn-zukan-back").addEventListener("click", toStages);
    // オープニング（10/31-6）
    $("screen-opening").addEventListener("click", () => {
      if (storySkip("op")) return;   // 11/27-7: 帯のワイプ・会話の出る途中なら、全部を出すだけ
      if (opPart + 1 < opParts.length) showOpeningPart(opPart + 1);   // 同じ絵で文の続き
      else if (opIdx + 1 < window.TEXTS.opening.screens.length) showOpeningPage(opIdx + 1); else endOpening();
    });
    $("op-skip").addEventListener("click", e => { e.stopPropagation(); endOpening(); });
    $("btn-opening").textContent = tx("opening.link");
    $("btn-opening").addEventListener("click", toOpening);
    // エンディング（11/27-1）: 画面をタップで次のセリフ。最後のセリフでは「タイトルへ」だけ
    $("screen-story").addEventListener("click", () => { if (storySkip("ed")) return; if (edIdx + 1 < edList.length) showStoryPage(edIdx + 1); });   // 11/27-7: 動きの途中なら全部を出すだけ
    $("ed-skip").addEventListener("click", e => { e.stopPropagation(); endStory(); });
    $("ed-go").addEventListener("click", e => { e.stopPropagation(); endStory(); });
    $("btn-ending").textContent = tx("ending.link");
    $("btn-ending").classList.toggle("hidden", !Save.data.endingSeen);   // 一度見たあとだけ
    $("btn-ending").addEventListener("click", toStory);
    window.addEventListener("resize", () => { if ($("screen-story").classList.contains("active")) layoutStory(); });
    window.addEventListener("resize", () => { if ($("screen-opening").classList.contains("active")) layoutOpening(); });
    opPreload(0);   // 1枚目はタイトルといっしょに読む
    $("btn-hero").textContent = window.TEXTS.intro.rechoose;
    $("btn-hero").addEventListener("click", () => showScreen("hero"));
    $("pm-retry").addEventListener("click", () => quitBattle(toBattle));
    $("pm-stages").addEventListener("click", () => quitBattle(toStages));
    $("pm-title").addEventListener("click", () => quitBattle(toTitle));
    $("dbg-skip-recon").addEventListener("click", () => closePause(() => Battle.debug.skipRecon()));
    $("dbg-skip-boss").addEventListener("click", () => closePause(() => Battle.debug.skipToBoss()));
    $("dbg-clear").addEventListener("click", () => closePause(() => Battle.debug.clearAll()));

    // クイズのとちゅうでやめる
    $("btn-quiz-quit").addEventListener("click", () => {
      if (!window.confirm("クイズをやめて、ステージ一覧にもどりますか？（このバトルの記録はのこりません）")) return;
      Sound.setTempo(1);
      Quiz.stop();
      toStages();
    });

    // タイトルの絵（10/31-3）: 背景かロゴが読み込めなかったら、前の図形のタイトルにもどす
    ["title-bg", "title-logo"].forEach(id => {
      const img = $(id), off = () => { $("screen-title").classList.remove("art"); fitTitleStage(); };
      img.addEventListener("error", off);
      if (img.complete && !img.naturalWidth) off();
    });
    // デバッグ: タイトルの文字（絵のときはロゴ）を5回続けて押す（1.5秒以内）
    document.querySelectorAll(".title-main, #title-logo").forEach(t => t.addEventListener("click", () => {
      const now = Date.now();
      titleTaps = titleTaps.filter(x => now - x < 1500).concat(now);
      if (titleTaps.length >= 5) { titleTaps = []; debugMode = true; openDebug(); }
    }));
    $("dbg-tune").addEventListener("click", () => { $("debug-menu").classList.add("hidden"); Tune.open(); });
    $("dbg-open-all").addEventListener("click", () => { openAll = !openAll; refreshDebugButtons(); });
    $("dbg-invincible").addEventListener("click", () => { BATTLE.debugInvincible = !BATTLE.debugInvincible; refreshDebugButtons(); });
    $("dbg-odai").addEventListener("click", () => { BATTLE.odai = !BATTLE.odai; refreshDebugButtons(); });
    $("dbg-reset").addEventListener("click", () => $("btn-reset").click());
    $("dbg-off").addEventListener("click", () => { debugMode = false; openAll = false; BATTLE.debugInvincible = false; $("debug-menu").classList.add("hidden"); refreshDebugButtons(); });
    $("dbg-close").addEventListener("click", () => $("debug-menu").classList.add("hidden"));

    // 記録を消す（試すとき用）
    $("btn-reset").addEventListener("click", () => {
      if (!window.confirm("集めたカードの記録を消しますか？")) return;
      Save.data.cards = {};
      Save.data.cleared = {};
      Save.data.retake = {};
      Save.data.best = {};
      Save.data.found = {};   // 発見の記録も消す（10/25-15）
      Save.data.glowHint = false;
      Save.data.warpSeen = {};   // ワープの会話の演出も、もう一度見られるように（10/25-18）
      Save.data.gemsSeen = {};   // レシピの演出を見た記録も消す（もう一度演出が見られるように）
      Save.data.skillsSeen = {}; Save.data.skill = "clear";   // 必殺ワザの「手に入れた！」も、もう一度（10/31-10 試作）
      Save.store();
      TutSave.reset();   // チュートリアルを見た記録も消す（この版の分）
      titleCounts();
    });

    // アプリが裏に回ったら、バトルと音を止める
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        if ($("screen-battle").classList.contains("active")) Battle.pause();
        Sound.suspend();
      } else {
        Sound.resume();
      }
    });
    window.addEventListener("pagehide", () => Battle.pause());

    if (tuneMode) {
      $("btn-tune").classList.remove("hidden");
      $("btn-tune").addEventListener("click", () => Tune.open());
    }
    Tune.bind(showTuneTag);

    $("title-world").textContent = `世界${world.id}　${world.name}`;
    $("title-stage").textContent = stage.name;
    titleCounts();
    showTuneTag();
    // 記録がない最初の起動のときは、オープニングから（10/31-6）→ 目的の画面 → 主人公選び → タイトル
    if (/[?&]ending\b/.test(window.location.search)) toStory();   // 11/27-1: 確かめ用。?ending でエンディングを直接出す（記録は「見た」になる）
    else if (!Save.data.openingSeen && !Save.data.introSeen && !Save.cardCount()) toOpening();
    else showScreen(Save.data.introSeen ? "title" : "intro");   // 初めて開いたときは、目的の画面から
  }

  return { init };
})();

Main.init();
