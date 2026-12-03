/**
 * サイトデータの整合性監査
 *
 * 使い方: npm run audit
 * すべてのチェックを実行し、問題があれば一覧表示して exit code 1 で終了する。
 * CI（ビルド前）とデータ更新後のセルフチェックの両方で使う。
 *
 * チェック内容:
 *   1. 翻訳キー差分   … messages/ja.json と en.json のキーが一致するか
 *   2. EN日本語残留   … 英語向けデータに日本語が混入していないか
 *   3. 画像参照       … データが参照する画像ファイルが実在するか
 *   4. スキルデータ欠損 … ja/en で ヒーロー・スキル構造が揃っているか
 *   5. ヒーロー名規約  … name=日本語 / name_en あり / 禁止表記が復活していないか
 *   6. 外部画像       … 公式CDNなど外部ホストの画像を直リンクしていないか
 *   7. 画像拡張子     … WebP へ移した配下を .png / .jpg で参照していないか
 *   8. 最終更新日     … 掲載内容を触ったのに site.lastUpdated が今日でないか
 *   9. スペル採用集計  … listNotes の数字が hero_item_builds.json の実数と合うか
 *  10. レーン講評日付   … laneTierPages の講評が現行統計の取得日と揃っているか
 *  11. スキル表の見出し … 表の headers が値の列数と一致し、空の見出しが混ざっていないか
 *  12. 掲載文の用語     … 別ゲームの語や、少数派に割れた言い方が復活していないか
 *  13. ビルド解説       … buildNotes.ts がビルドの本数と揃い、選ぶ条件が排他か
 *  14. ENの日本語残留  … src/content/*.ts の en: に日本語が混じっていないか
 *  15. ガイド更新日   … ガイド4本の本文を触ったのに guides.*.updatedAt が当日でないか
 *  16. デザイン規約   … 直した文字色・極小文字・main・th scope・nav の名前が戻っていないか
 *  17. サイトマップ   … staticPaths と実ルートが両方向で一致するか
 *  18. 広告と法務    … AdSense とプライバシーポリシー、権利表記が食い違っていないか
 *  19. パッチ要約    … 最新パッチのヒーロー項目が、トップのカードが読む書式に従っているか
 *  21. 統計の健全性   … hero_stats_camp.json の比率が 0〜100 か、tier / lane が欠けていないか
 *  22. クライアントJSON … 'use client' のファイルが src/data の JSON を直接 import していないか（上限 23）
 *  20. パッチの版    … patches.json と patch_meta.json の version が1対1で対応するか
 *  23. FAQ           … faq.ts の根拠・数値・日英・1文目・禁止語・重複・置き場のページ
 *  24. 初心者向け    … beginnerHeroes.ts の難易度が、ゲーム内表示（skills/ja.json）と日英とも一致するか
 *  25. ヒーロー総数   … 本文の「全N体」「all N heroes」が hok_heroes.json の件数と一致するか
 *  26. 言語依存     … localeCompare / toLocaleString に言語を渡しているか（React #418 の再発防止）
 *  27. スキル索引    … 横断検索のスキル名の索引が skills/*.json と一致するか
 *  28. 更新履歴     … site.lastUpdated の日の行が changelog.ts にあり、新しい順か
 *  29. 制御文字     … src・scripts・messages にタブと改行以外の制御文字が紛れていないか
 *  30. 前置き       … サイト統合（hub-game.com/hok）で basePath が付かない所をルート相対・旧ドメインで書いていないか
 *  31. アクセス解析  … gtag の config に content_group: 'hok' があるか（4サイト共通の測定 ID でサイトを見分ける）
 *  32. 閉じたサイト … Wild Rift（/wildrift）とポータルのページ（hub-game.com/ja・/en）へのリンクが残っていないか
 *  33. 公式Tierの基準 … 「出現率 + BAN率 × 0.5」の順位で、今の統計の公式 Tier が全員再現できるか（Tier表の説明文の裏付け）
 *  34. 一覧の体数   … listNotes.ts の体数が hok_heroes.json・hero_base_stats.json の件数と合うか
 *  35. パッチ一覧   … 書き出した /patches の <main>（script を除く）に過去の版の本文が出ていないか（ビルド後だけ）
 *  36. 書き直した解説 … heroWriteups に載った体の解説が3節で、文体の混在・誇張・Gで立つ・数値の写し・「ので、」の重ね・同じ文の重複・ラベルの「吸収」・CDのある装備の「たびに」・書き出しの型・日付入りの調整の文が無いか
 *  37. 最新版の版ページ … 最新版の /patches/<日付> を書き出さず、リンクとサイトマップが /patches を向き、旧 URL を _redirects が送っているか
 *  38. 生成 AI の語   … 読者に見える文（messages・src/content・書き出した HTML）に「生成 AI」「generative AI」が無いか
 *  39. Tier 表の上の注記 … 書き出した Tier 表で、表より上に「調整前の統計」の注記が無く、表の下に1行で出ているか
 *
 *  検査4は hero_stats_camp.json の欠けも見る。公式ランキングにまだ無い新ヒーローは
 *  data_freshness.json の campStats.unrankedHeroIds に載っていれば通す。
 */
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath, pathToFileURL } from 'url';
import { siteToday } from './site_date.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));

const CJK = /[぀-ヿ㐀-䶿一-鿿]/;
const problems = [];
const warnings = [];
const report = (check, msg) => problems.push(`[${check}] ${msg}`);
const warn = (check, msg) => warnings.push(`[${check}] ${msg}`);

// 既知の未解決（素材待ち）。解決したらここから削除すること。
// 画像が無い間は UI 側のフォールバック表示で凌いでいる。
const KNOWN_MISSING_IMAGES = new Set([
  '/images/items/1217.webp', // 秘法のページ
  '/images/items/1218.webp', // 元流の結晶
]);

/* ---------- 1. 翻訳キー差分 ---------- */
{
  const flat = (o, p = '') =>
    Object.entries(o).reduce((acc, [k, v]) => {
      const key = p ? `${p}.${k}` : k;
      if (v && typeof v === 'object' && !Array.isArray(v)) Object.assign(acc, flat(v, key));
      else acc[key] = v;
      return acc;
    }, {});
  const ja = flat(readJson('messages/ja.json'));
  const en = flat(readJson('messages/en.json'));
  for (const k of Object.keys(ja)) if (!(k in en)) report('i18nキー', `en.json に欠落: ${k}`);
  for (const k of Object.keys(en)) if (!(k in ja)) report('i18nキー', `ja.json に欠落: ${k}`);
  for (const [k, v] of Object.entries(en)) {
    if (typeof v === 'string' && CJK.test(v)) report('i18nキー', `messages/en.json に日本語: ${k} = ${v.slice(0, 40)}`);
  }
}

/* ---------- 2. EN 向けデータの日本語残留 ---------- */
{
  // 公式グローバル名が未確定で意図的に日本語のままにしているアイテム
  const allowedJa = new Set(['迅速の槍', 'フォージセイバー', '月神の杖', '天地石', '原初の玉石', '抗魔のマント']);
  const scan = (obj, p, out) => {
    for (const k in obj) {
      const v = obj[k];
      if (typeof v === 'string' && CJK.test(v) && !allowedJa.has(v)) out.push(`${p}.${k} = ${v.slice(0, 40)}`);
      else if (v && typeof v === 'object') scan(v, `${p}.${k}`, out);
    }
  };
  const hits = [];
  scan(readJson('src/data/skills/en.json'), '', hits);
  hits.slice(0, 20).forEach((h) => report('EN日本語残留', `skills/en.json ${h}`));
  if (hits.length > 20) report('EN日本語残留', `…他 ${hits.length - 20} 件`);

  const items = readJson('src/data/hok_items.json');
  items.forEach((it) => {
    if (it.name_en && CJK.test(it.name_en)) report('EN日本語残留', `hok_items ${it.id} name_en に日本語: ${it.name_en}`);
  });
}

/* ---------- 3. 画像参照の実在チェック ---------- */
{
  const exists = (rel) => fs.existsSync(path.join(root, 'public', rel.replace(/^\//, '')));
  const checkIcon = (label, icon) => {
    if (typeof icon === 'string' && icon.startsWith('/') && !exists(icon)) {
      if (KNOWN_MISSING_IMAGES.has(icon)) warn('画像404(既知)', `${label} → ${icon}`);
      else report('画像404', `${label} → ${icon}`);
    }
  };
  readJson('src/data/hok_items.json').forEach((it) => checkIcon(`item ${it.id} ${it.name}`, it.icon));
  readJson('src/data/hok_spells.json').forEach((sp) => checkIcon(`spell ${sp.id}`, sp.icon));
  // アルカナは 2026-08-14 に中国版CDN由来のアイコンを削除したが、
  // グローバル版公式から取り直して 2026-08-15 に復活させたため、チェックに戻した
  readJson('src/data/hok_arcanas.json').forEach((a) => checkIcon(`arcana ${a.id} ${a.name}`, a.icon));
  readJson('src/data/hok_heroes.json').forEach((h) => checkIcon(`hero ${h.id} ${h.name}`, h.image));
  // スキルデータ内の icon 参照（ローカルパスのみ）
  for (const lang of ['ja', 'en']) {
    const data = readJson(`src/data/skills/${lang}.json`);
    for (const id in data) {
      for (const sk of ['passive', 'skill1', 'skill2', 'skill3', 'skill4']) {
        const s = data[id]?.[sk];
        if (s?.icon) checkIcon(`skills/${lang} ${id}.${sk}`, s.icon);
        (s?.forms || []).forEach((f, i) => f?.icon && checkIcon(`skills/${lang} ${id}.${sk}.forms[${i}]`, f.icon));
      }
    }
  }
}

/* ---------- 4. スキルデータの ja/en 構造欠損 ---------- */
{
  const ja = readJson('src/data/skills/ja.json');
  const en = readJson('src/data/skills/en.json');
  const heroes = readJson('src/data/hok_heroes.json');
  for (const h of heroes) {
    const id = String(h.id);
    for (const [lang, data] of [['ja', ja], ['en', en]]) {
      const d = data[id];
      if (!d) { report('データ欠損', `skills/${lang}.json にヒーロー ${id} (${h.name}) が無い`); continue; }
      if (!d.passive && !d.skill1) report('データ欠損', `skills/${lang}.json ${id} (${h.name}) に passive/skill1 が無い`);
    }
    // 片言語だけ meta（カウンター解説）が無いケース
    const jaMeta = !!(ja[id]?.meta && (ja[id].meta.counters || ja[id].meta.synergy));
    const enMeta = !!(en[id]?.meta && (en[id].meta.counters || en[id].meta.synergy));
    if (jaMeta !== enMeta) report('データ欠損', `${id} (${h.name}) の meta が片言語のみ (ja:${jaMeta} en:${enMeta})`);
  }

  // Tier表と一覧は camp を hok_heroes の id で直接引く。取りこぼしの保険を
  // 消した代わりに、両方向のずれをここで見張る（現状はどちらも0件）
  const camp = readJson('src/data/hero_stats_camp.json');
  // 実装直後で公式ランキングにまだ無いヒーローは data_freshness.json の unrankedHeroIds に載せ、
  // Tier表から外している。載っているのに統計がある（載せっぱなし）ときも落とす
  const unranked = new Set(readJson('src/data/data_freshness.json').campStats.unrankedHeroIds ?? []);
  for (const h of heroes) {
    const id = String(h.id);
    if (unranked.has(id)) {
      if (camp[id]) report('データ欠損', `${id} (${h.name}) は統計があるのに data_freshness.json の unrankedHeroIds に残っている`);
      continue;
    }
    if (!camp[id]) report('データ欠損', `hero_stats_camp.json にヒーロー ${id} (${h.name}) が無い（新ヒーローなら unrankedHeroIds に載せる）`);
  }
  const heroIds = new Set(heroes.map(h => String(h.id)));
  for (const id of unranked) {
    if (!heroIds.has(id)) report('データ欠損', `unrankedHeroIds の ${id} が hok_heroes.json に無い`);
  }
  for (const k of Object.keys(camp)) {
    // ヒーロー詳細の「同レーン」導線が camp を直接列挙するため、
    // 孤児キーがあると存在しないヒーローへリンクが出る
    if (!heroIds.has(k)) report('データ欠損', `hero_stats_camp.json のキー ${k} が hok_heroes.json に無い`);
  }
}

/* ---------- 5. ヒーロー名の規約 ---------- */
{
  const heroes = readJson('src/data/hok_heroes.json');
  for (const h of heroes) {
    if (!h.name_en) report('名前規約', `${h.id} name_en が無い`);
    if (!CJK.test(h.name) && !/[ァ-ヶ]/.test(h.name)) report('名前規約', `${h.id} name が日本語でない: ${h.name}`);
    if (h.jpName !== undefined) report('名前規約', `${h.id} 廃止済み jpName フィールドが復活している`);
    if (h.enName !== undefined) report('名前規約', `${h.id} 廃止済み enName フィールドが復活している`);
  }
  // 過去に混入した誤表記が復活していないか（正: 大司命/白龍/Augran/Ao'yin/Chicha）
  const forbidden = ['オーグラン', 'アオイン', 'Chixia', '"Ao Yin"', '"Da Si Ming"', '"Bai Long"'];
  const dataFiles = [
    'src/data/hok_heroes.json', 'src/data/hero_stats_camp.json', 'src/data/patches.json',
    'src/data/patch_meta.json',
    'src/data/skills/ja.json', 'src/data/skills/en.json',
  ];
  for (const f of dataFiles) {
    const c = fs.readFileSync(path.join(root, f), 'utf8');
    for (const t of forbidden) {
      if (c.includes(t)) report('名前規約', `${f} に誤表記「${t.replace(/"/g, '')}」が混入`);
    }
  }
  // パッチの version_en 欠落（EN表示が日本語に落ちる）
  readJson('src/data/patches.json').forEach((p) => {
    if (p.version && !p.version_en) report('名前規約', `patches ${p.id}: version_en が無い（EN表示が日本語になる）`);
  });
}

/* ---------- 6. 外部ホストの画像を掲載していないか ---------- */
{
  // 公式CDN（game.gtimg.cn など）への直リンクは、再ホストと違って相手のCDNに負荷がかかるため
  // 権利者側で最初に気づかれる。2026-08 に参照を0件にしたので、復活したらここで止める。
  // next.config.ts の images.remotePatterns では止まらない（unoptimized: true のとき
  // next/image は最適化器を通らず、hasRemoteMatch による検証が走らないため）。
  const SELF = 'hok.hub-game.com';
  // サイト統合（2026-09-27）で hub-game.com/hok の下に入る。移行期間は旧ホストも残す
  const ALLOW_HOST = new Set([
    SELF,
    'hub-game.com',
    'placehold.co', // 画像が無いときのフォールバック。公式アセットではない
  ]);
  const IMG_URL = /https?:\/\/([a-z0-9.-]+)[^\s"'`)]*\.(png|jpe?g|webp|gif|avif)/gi;
  const targets = [];
  const walkDir = (rel) => {
    const abs = path.join(root, rel);
    if (!fs.existsSync(abs)) return;
    for (const e of fs.readdirSync(abs, { withFileTypes: true })) {
      const r = `${rel}/${e.name}`;
      if (e.isDirectory()) walkDir(r);
      else if (/\.(tsx?|jsx?|json)$/.test(e.name)) targets.push(r);
    }
  };
  ['src', 'messages'].forEach(walkDir);

  for (const f of targets) {
    const c = fs.readFileSync(path.join(root, f), 'utf8');
    const hits = new Map();
    for (const m of c.matchAll(IMG_URL)) {
      const host = m[1].toLowerCase();
      if (ALLOW_HOST.has(host)) continue;
      if (!hits.has(host)) hits.set(host, m[0]);
    }
    for (const [host, sample] of hits) {
      report('外部画像', `${f} が ${host} の画像を直リンクしている: ${sample.slice(0, 90)}`);
    }
  }
}

/* ---------- 7. 掲載画像の拡張子が .webp のままか ---------- */
{
  // 2026-08-15 に public/images 配下を WebP へ移した（20MB → 3.4MB）。
  // 実ファイルはもう .png / .jpg では存在しないので、テンプレートリテラルで
  // 組み立てたパスに拡張子を直書きすると 404 になる。実際 HeroDetailClient の
  // `/images/skills/${hero?.key || id}_${idx}.png` が一括置換から漏れて
  // 全ヒーローのスキルアイコンが消えかけた。3 の実在チェックは変数入りのパスを
  // 追えないので、ここで拡張子そのものを見る。
  // /images 直下の og-image.jpg などは WebP を読めない SNS があるため対象外。
  const CONVERTED = 'skills|heroes|arcana|items|summoners';
  const BAD_EXT = new RegExp(`/images/(?:${CONVERTED})/[^"'\`]*?\\.(png|jpe?g)`, 'gi');
  const files = [];
  const walk = (rel) => {
    const abs = path.join(root, rel);
    if (!fs.existsSync(abs)) return;
    for (const e of fs.readdirSync(abs, { withFileTypes: true })) {
      const r = `${rel}/${e.name}`;
      if (e.isDirectory()) walk(r);
      else if (/\.(tsx?|jsx?|json)$/.test(e.name)) files.push(r);
    }
  };
  ['src', 'messages'].forEach(walk);

  for (const f of files) {
    const c = fs.readFileSync(path.join(root, f), 'utf8');
    const hits = [...new Set((c.match(BAD_EXT) || []).map((h) => h.trim()))];
    hits.slice(0, 3).forEach((h) => report('画像拡張子', `${f} が変換前の拡張子を指している: ${h.slice(0, 70)}`));
    if (hits.length > 3) report('画像拡張子', `${f} … 他 ${hits.length - 3} 件`);
  }
}

/* ---------- 8. サイト最終更新日 ---------- */
// トップの「最終更新」バッジと、再訪時の赤点（TabBar）がこの日付を見ている。
// 更新したのに日付を上げ忘れると、読者には「止まっているサイト」に映る。
// 掲載内容に触った未コミットの変更があるなら、その日のうちに上げさせる。
// 中身に関係のない作業（スクリプト整理など）は SKIP_FRESHNESS_CHECK=1 で飛ばす。
{
  const { site } = readJson('src/data/data_freshness.json');
  // 日本時間の今日。実行環境のローカル時間で取ると、CI（UTC）が JST の当日日付を
  // 「未来」と誤判定して落ちる。site_date.mjs のコメントを参照。
  const today = siteToday();

  if (!/^\d{4}-\d{2}-\d{2}$/.test(site.lastUpdated)) {
    report('最終更新日', `site.lastUpdated の書式が不正: ${site.lastUpdated}`);
  } else if (site.lastUpdated > today) {
    report('最終更新日', `site.lastUpdated が未来の日付になっている: ${site.lastUpdated}`);
  } else if (!process.env.SKIP_FRESHNESS_CHECK) {
    let changed = [];
    try {
      const out = execSync('git status --porcelain -- src public messages', {
        cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
      });
      changed = out.split('\n')
        .map((l) => l.slice(3).trim())
        .filter(Boolean)
        .filter((f) => !f.includes('data_freshness.json'));
    } catch {
      // git が使えない環境では判定しない
    }
    if (changed.length > 0 && site.lastUpdated !== today) {
      const sample = changed.slice(0, 3).join(', ') + (changed.length > 3 ? ` 他${changed.length - 3}件` : '');
      report('最終更新日',
        `掲載内容に未コミットの変更（${sample}）があるのに site.lastUpdated が ${site.lastUpdated} のまま。` +
        `\n      → 読者に見える変更なら \`npm run touch:updated\` で ${today} に上げてからコミットする。` +
        `\n      → 中身に関係のない作業なら SKIP_FRESHNESS_CHECK=1 npm run audit`);
    }
  }
}

/* ---------- 9. スペル採用集計と実データの照合 ---------- */
/*
 * listNotes.ts の「実際に選ばれているスペル」は hero_item_builds.json を数えた結果を
 * 地の文に書き写している。2026-08-25、ビルドを3体追加したのに集計文を更新し忘れ、
 * 「ウィークネスはどれにも入っていない」という記述が、同じサイトの
 * フロレンティーノのページ（2つ目のビルドがウィークネス）と矛盾したまま公開された。
 * 書き写しである以上ズレるので、実数と突き合わせて落とす。
 */
{
  const builds = readJson('src/data/hero_item_builds.json');
  const spells = readJson('src/data/hok_spells.json');
  const notes = fs.readFileSync(path.join(root, 'src/content/listNotes.ts'), 'utf8');

  const sets = Object.values(builds).flat();
  const count = {};
  for (const set of sets) count[set.spell] = (count[set.spell] || 0) + 1;

  // 総数は日英どちらの本文にも出るので、まずそこを見る
  if (!notes.includes(`おすすめビルド${sets.length}通り`) || !notes.includes(`the ${sets.length} recommended builds`)) {
    report('スペル集計',
      `hero_item_builds.json のセット総数は ${sets.length} 通りだが、listNotes.ts の本文がその数字になっていない。` +
      `\n      → src/content/listNotes.ts の spells セクション（ja/en 両方）を数え直した値に更新する。`);
  }

  // 「どれにも入っていない」と書いたスペルが、実際には採用されていないか
  for (const spell of spells) {
    const used = count[spell.id] || 0;
    if (used === 0) continue;
    const claimsZeroJa = new RegExp(`${spell.japanese_name}[^。]*どれにも入っていま`).test(notes);
    const claimsZeroEn = new RegExp(`${spell.english_name}[^.]*appear in none of the`).test(notes);
    if (claimsZeroJa || claimsZeroEn) {
      report('スペル集計',
        `listNotes.ts は ${spell.japanese_name}（${spell.english_name}）を「どれにも入っていない」と書いているが、` +
        `hero_item_builds.json では ${used} 通りで採用されている。`);
    }
  }
}

/* ---------- 9-1. ジャングル装備の集計 ---------- */
/*
 * listNotes.ts と guide/ja.json が、ジャングル装備の採用数を地の文に書き写している。
 * この数字は2回続けて古くなった。1度目は 2026-08-28 のビルド差し替えで（49通りのまま）、
 * 2度目はその修正のときに「主戦場が JUNGLE のヒーローだけ」で数えてしまい8通り落とした。
 * カイザー・李元芳・孔明・蒼・楊戩はレーン持ちだが、ジャングル型のビルドも持っている。
 *
 * 正しい数え方は「スマイトを取るビルド」。ジャングル装備はスマイトが無いと買えないので、
 * この2つの集合は一致する。一致すること自体もここで確かめる。
 */
{
  const builds = readJson('src/data/hero_item_builds.json');
  const notes = fs.readFileSync(path.join(root, 'src/content/listNotes.ts'), 'utf8');
  const guide = fs.readFileSync(path.join(root, 'src/data/guide/ja.json'), 'utf8');
  const JUNGLE_ITEMS = { 1533: 'グリードバイト', 1531: 'ルーンソード', 1532: '巨人のグリップ' };

  const smite = [];
  const withItem = [];
  const heroes = new Set();
  const per = {};
  for (const [heroId, sets] of Object.entries(builds)) {
    sets.forEach((set, i) => {
      const hit = set.items.filter((id) => JUNGLE_ITEMS[id]);
      if (set.spell === 'smite') smite.push(`${heroId}:${i}`);
      if (hit.length) {
        withItem.push(`${heroId}:${i}`);
        heroes.add(heroId);
        for (const id of hit) per[JUNGLE_ITEMS[id]] = (per[JUNGLE_ITEMS[id]] || 0) + 1;
      }
    });
  }
  const same = smite.length === withItem.length && smite.every((k) => withItem.includes(k));
  if (!same) {
    report('ジャングル装備',
      `スマイトを取るビルド（${smite.length}通り）とジャングル装備を積むビルド（${withItem.length}通り）が一致しない。` +
      `\n      → 掲載文が「この2つは同じ」と書いているので、本文の書き直しが要る。`);
  }
  const need = [
    [`スマイトを取る${withItem.length}通り`, 'listNotes.ts', notes],
    [`グリードバイト${per['グリードバイト'] || 0}・ルーンソード${per['ルーンソード'] || 0}`, 'guide/ja.json', guide],
    [`おすすめビルド${withItem.length}通り`, 'guide/ja.json', guide],
    [`${heroes.size}体ぶん`, 'listNotes.ts', notes],
  ];
  const missing = need.filter(([text, , body]) => !body.includes(text));
  if (missing.length) {
    report('ジャングル装備',
      `ジャングル装備の集計が本文と合わない（実データ: ${withItem.length}通り / ${heroes.size}体 / ` +
      Object.entries(per).map(([k, v]) => `${k}${v}`).join('・') + `）。\n      ` +
      missing.map(([text, file]) => `${file} に「${text}」が見つからない`).join('\n      '));
  }
}

/* ---------- 9-2. おすすめビルドのアルカナ ---------- */
/*
 * アルカナの装着枠は赤10・青10・緑10の30で固定なので、1ビルドの中で
 * 同じ色の個数を足すと必ず10になる。スクショから読み取ったデータなので、
 * 数字の読み違いはここで必ず露見する（実際、最初の抽出では34セットが落ちた）。
 * 装備6枠とスペル1つも欠けていないかを併せて見る。
 */
{
  const builds = readJson('src/data/hero_item_builds.json');
  const arcana = readJson('src/data/hok_arcanas.json');
  const items = readJson('src/data/hok_items.json');
  const spells = readJson('src/data/hok_spells.json');
  const typeById = new Map(arcana.map(a => [a.id, a.type]));
  const itemIds = new Set(items.map(i => i.id));
  const spellIds = new Set(spells.map(s => s.id));

  const bad = [];
  for (const [heroId, sets] of Object.entries(builds)) {
    sets.forEach((set, i) => {
      const where = `ヒーローID ${heroId} のビルド${i + 1}`;
      if (set.items.length !== 6) bad.push(`${where}: 装備が ${set.items.length} 個`);
      for (const id of set.items) if (!itemIds.has(id)) bad.push(`${where}: 装備ID ${id} が hok_items.json に無い`);
      if (!spellIds.has(set.spell)) bad.push(`${where}: スペル ${set.spell} が hok_spells.json に無い`);
      const sum = {};
      for (const a of set.arcana || []) {
        const t = typeById.get(a.id);
        if (!t) { bad.push(`${where}: アルカナID ${a.id} が hok_arcanas.json に無い`); continue; }
        sum[t] = (sum[t] || 0) + a.count;
      }
      for (const color of ['red', 'blue', 'green']) {
        if (sum[color] !== 10) bad.push(`${where}: ${color} の合計が ${sum[color] ?? 0}（10のはず）`);
      }
    });
  }
  if (bad.length) {
    report('おすすめビルド',
      `hero_item_builds.json に ${bad.length} 件の不整合。\n      ` + bad.slice(0, 8).join('\n      '));
  }
}

/* ---------- 13. おすすめビルドの解説 ---------- */
/*
 * buildNotes.ts はビルドの並び順で解説を持つ。ビルドを撮り直して本数が変わると、
 * 解説が1本ずれて「ビルド2の説明がビルド1に付く」という壊れ方をする。見た目では
 * 気づけないので、ここで本数を突き合わせる。
 *
 * when（どういうときに選ぶか）は2本で排他になっていないと役に立たない。
 * 同じ条件が並んでいたら、読者はどちらを選べばいいか決められない。
 * TS を正規表現で読むのは荒いが、このファイルの書式は1種類しかないので足りる。
 */
{
  const builds = readJson('src/data/hero_item_builds.json');
  const src = fs.readFileSync(path.join(root, 'src/content/buildNotes.ts'), 'utf8');
  const bad = [];

  const BLOCK_RE = new RegExp(String.raw`^ {2}'(\d+)': \[\r?$([\s\S]*?)^ {2}\],\r?$`, 'gm');
  const NOTE_RE = /^ {6}ja: \{/gm;
  const WHEN_RE = /^ {8}when: '(.*)',\r?$/gm;

  for (const m of src.matchAll(BLOCK_RE)) {
    const [, heroId, body] = m;
    const expected = builds[heroId]?.length ?? 0;
    const written = (body.match(NOTE_RE) ?? []).length;
    if (expected === 0) {
      bad.push(`ヒーローID ${heroId}: hero_item_builds.json にビルドが無いのに解説がある`);
      continue;
    }
    if (written !== expected) {
      bad.push(`ヒーローID ${heroId}: ビルド ${expected} 本に対して解説 ${written} 本`);
    }
    // when が同一だと、2本のうちどちらを選ぶかが決まらない
    const whens = [...body.matchAll(WHEN_RE)].map((w) => w[1]);
    const dup = whens.filter((w, i) => whens.indexOf(w) !== i);
    for (const d of new Set(dup)) {
      bad.push(`ヒーローID ${heroId}: 選ぶ条件が2本とも「${d}」で排他になっていない`);
    }
  }

  if (bad.length) {
    report('ビルド解説',
      `buildNotes.ts に ${bad.length} 件の不整合。\n      ` + bad.slice(0, 8).join('\n      '));
  }
}

/* ---------- 10. レーン別Tier表の講評と統計取得日の整合 ---------- */
/*
 * laneTierPages.ts の講評（commentary）は 2026-08-14 取得の hero_stats_camp.json の
 * 実数（勝率・出現率・BAN率・Tier）を地の文に書き写している。統計を差し替えると
 * 講評だけが古い数字で残るため、宣言された日付と data_freshness.json の取得日を突き合わせる。
 */
{
  const freshness = readJson('src/data/data_freshness.json');
  const src = fs.readFileSync(path.join(root, 'src/content/laneTierPages.ts'), 'utf8');
  const m = src.match(/LANE_COMMENTARY_STATS_DATE = '([0-9-]+)'/);
  if (!m) {
    report('レーン講評', 'laneTierPages.ts に LANE_COMMENTARY_STATS_DATE が見つからない。');
  } else if (m[1] !== freshness.campStats.updatedAt) {
    report('レーン講評',
      `統計の取得日は ${freshness.campStats.updatedAt} だが、レーン講評は ${m[1]} 時点の数字のまま。` +
      `
      → src/content/laneTierPages.ts の commentary を現行データで書き直し、LANE_COMMENTARY_STATS_DATE を上げる。`);
  }
}

/* ---------- 11. スキル表の見出し ---------- */
// ヒーロー詳細は先頭に「詳細」列を必ず描くので、データ側の headers に空文字が入ると
// 表全体が1列ずれる（フロレンティーノ等15件で実際に起きていた）。headers が空だと
// Lv. 見出しが丸ごと消え、2列の表が「Lv.1で2倍」に読めてしまう。
{
  const KEYS = ['passive', 'skill1', 'skill2', 'skill3', 'skill4'];
  for (const lang of ['ja', 'en']) {
    const data = readJson(`src/data/skills/${lang}.json`);
    for (const [hid, hero] of Object.entries(data)) {
      for (const key of KEYS) {
        const skill = hero?.[key];
        if (!skill) continue;
        const nodes = [[null, skill], ...(skill.forms ?? []).map((f, i) => [i, f])];
        for (const [fi, node] of nodes) {
          const table = node?.table;
          const rows = table?.rows;
          if (!table || !Array.isArray(rows) || rows.length === 0) continue;
          const where = `${lang} ${hid} ${hero.hero_name} ${key}${fi === null ? '' : `[${fi}]`}`;
          const cols = rows[0]?.values?.length ?? 0;
          const headers = table.headers ?? [];
          if (headers.length === 0) {
            report('スキル表の見出し', `${where}: 値は${cols}列あるのに headers が空。Lv. 見出しが表示されない。`);
          } else if (headers.some((h) => String(h).trim() === '')) {
            report('スキル表の見出し', `${where}: headers に空文字が入っている。表示が1列ずれる。`);
          } else if (headers.length !== cols) {
            report('スキル表の見出し', `${where}: headers ${headers.length}個に対し値は${cols}列。`);
          }
          const bad = rows.filter((r) => (r.values?.length ?? 0) !== cols);
          if (bad.length) {
            report('スキル表の見出し', `${where}: 行によって列数が違う（${bad.map((r) => r.label).join(', ')}）。`);
          }
        }
      }
    }
  }
}

/* ---------- 12. 掲載文の用語 ---------- */
/*
 * 2026-08-30 の点検で、掲載文に34箇所の用語ずれが見つかった。内訳は2種類ある。
 *
 * ひとつは「このゲームに無い語」。ワード（設置型の視界アイテムが存在しない）、
 * 陣営（狩り場はキャンプ）、資源・リソース（通貨と経験値をまとめて呼ぶ語が無い）、
 * 反殺（中国語）、中衛（日本語MOBAに無い区分）、遠隔（中国語「远程」の直訳）。
 * 文法は正常で、語の組み合わせも正常なので、読んでいるだけでは出てこない。
 *
 * もうひとつは「少数派に割れた言い方」。ブッシュ8対茂み142のように、
 * 片方が圧倒的多数なら少数派が誤り。放っておくと書くたびに増える。
 *
 * ゲーム内表示の書き起こし（skills/ja.json の passive / skillN / status_text）は
 * 対象外。ゲームがそう書いているものを揃えにいくと事故になる。
 */
{
  const NG = [
    // [禁止語, 採用語, 例外の正規表現]
    ['ワード', '視界の通らない角度など具体的に', null],
    ['陣営', 'キャンプ', null],
    ['資源', 'ゴールドと経験値・ファーム・取り分など具体的に', null],
    ['リソース', '同上', null],
    ['反殺', '返り討ちにあう', null],
    ['中衛', '前衛 / 後衛', null],
    ['遠隔', '遠距離', null],
    ['ギャンク', 'ガンク', null],
    ['チャンピオン', 'ヒーロー', /チャンピオンシップ/],
    ['ルーン', 'アルカナ', /ルーンソード/],
    ['ブルーバフ', '青バフ', null],
    ['レッドバフ', '赤バフ', null],
    ['ブッシュ', '茂み', /アンブッシュ|Backline|Frontline|フロントライン|バックライン/],
    ['スロー', 'スロウ', null],
    ['バトルスペル', 'サモナースペル', null],
    ['サモナースキル', 'サモナースペル', null],
    ['テレポート', 'ワープ', null],
    ['バックライン', '後衛', /Backline/],
    ['フロントライン', '前衛', /Frontline/],
    ['トドメ', 'ラストヒット（CS）', null],
    ['バロン', 'このゲームには存在しない', null],
    ['抑制装置', 'このゲームには存在しない', null],
    ['ネクサス', 'クリスタル', null],
    ['所持金', 'ゴールド', null],
    ['購買力', 'ゴールド', null],
    ['物理防御突破', '物理防御貫通', null],
    // 2026-08-30 の校正で3か所見つかった。散文だけの略記で、ゲーム内表記には一度も出ない。
    // 英語の本文にも AD / AP は出るので、前後が英字のものは除く
    ['AD', '物理攻撃', /[A-Za-z]AD|AD[A-Za-z]/],
    ['AP', '魔法攻撃', /[A-Za-z]AP|AP[A-Za-z]/],
  ];
  // 書き起こしのキー。ここはゲームの表示そのものなので触らない
  const TRANSCRIBED = /(^|\.)(passive|skill[1-4]|status_text|stats|cooldown_text)(\.|$)/;
  const walk = (node, keys, out) => {
    if (typeof node === 'string') out.push([keys.join('.'), node]);
    else if (Array.isArray(node)) node.forEach((v, i) => walk(v, [...keys, i], out));
    else if (node && typeof node === 'object') for (const [k, v] of Object.entries(node)) walk(v, [...keys, k], out);
  };

  const prose = [];
  {
    const out = [];
    walk(readJson('src/data/skills/ja.json'), [], out);
    for (const [key, text] of out) if (!TRANSCRIBED.test(key)) prose.push([`src/data/skills/ja.json:${key}`, text]);
  }
  for (const file of ['src/data/guide/ja.json', 'src/data/patches.json', 'src/data/patch_meta.json', 'messages/ja.json']) {
    const out = [];
    walk(readJson(file), [], out);
    for (const [key, text] of out) prose.push([`${file}:${key}`, text]);
  }
  // search_alias は検索用の旧表記を意図して持っているので外す
  for (const hero of readJson('src/data/hok_heroes.json')) {
    prose.push([`src/data/hok_heroes.json:${hero.id}.name`, `${hero.name} ${hero.title ?? ''}`]);
  }
  const contentDir = path.join(root, 'src/content');
  for (const f of fs.readdirSync(contentDir).sort()) {
    // コメント行は読者に見えないので外す
    const body = fs.readFileSync(path.join(contentDir, f), 'utf8')
      .split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
    prose.push([`src/content/${f}`, body]);
  }

  const found = [];
  for (const [where, text] of prose) {
    // 英語のフィールドと英文は対象外。AD / bonus AD のように、英語では正しい語がある
    if (/_en(\.|$)/.test(where) || !/[぀-ヿ一-鿿]/.test(text)) continue;
    for (const [ng, ok, exception] of NG) {
      let i = -1;
      while ((i = text.indexOf(ng, i + 1)) !== -1) {
        const around = text.slice(Math.max(0, i - 12), i + ng.length + 12);
        if (exception && exception.test(around)) continue;
        found.push(`${where}  「${ng}」→ ${ok}\n      …${around.replace(/\n/g, ' ')}…`);
      }
    }
  }
  if (found.length) {
    report('掲載文の用語', `別ゲームの語または少数派の言い方が ${found.length} 件。\n      ` + found.slice(0, 10).join('\n      '));
  }
}

/* ---------- 14. src/content の EN に日本語が混じっていないか ---------- */
/*
 * 検査2は JSON（skills / guide / patches）だけを見ている。掲載文の大半は
 * src/content/*.ts に移っていて、buildNotes.ts だけで en: ブロックが227件ある。
 * ここに日本語が混じっても、型は通るし本番でも英語ページを開くまで分からない。
 * スモークは116体中2体しか踏まないので、静的に全部見るのはこの検査だけになる。
 *
 * 掲載文を messages/*.json へ移す案は採らない。src/content の値は
 * `{ ja: ...; en: ... }` の型で日英が対になっており、型が抜けを止めている。
 * JSON に移すとその強制が消える。塞ぐのは「EN に日本語が混じる」穴だけでよい。
 *
 * 行単位の正規表現では書けない。en: の値は複数行のオブジェクトや配列で、
 * `en: string` のような型定義側の出現も除く必要がある。文字列とコメントを
 * 読み飛ばしながら括弧を数える。
 */
{
  const contentDir = path.join(root, 'src/content');
  // 検査2と同じ許容語。EN の文中に日本語のアイテム名が出るのは正しい。
  // ただし en: の値は段落まるごとなので完全一致では効かない。
  // 許容語を消してから残りに CJK があるかを見る
  const allowed = ['迅速の槍', 'フォージセイバー', '月神の杖', '天地石', '原初の玉石', '抗魔のマント'];

  /**
   * src の i 文字目から始まる値を、括弧の対応を数えて切り出す。
   * コメントは返り値に含めない。日本語のコード注釈を掲載文と取り違えるため
   * （最初の実装ではこれで listNotes.ts の5件を誤検知した）
   */
  const readValue = (src, i) => {
    const out = [];
    let depth = 0;
    while (i < src.length) {
      const c = src[i];
      if (c === '/' && src[i + 1] === '/') { const e = src.indexOf('\n', i); if (e < 0) break; i = e; continue; }
      if (c === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i); if (e < 0) break; i = e + 2; continue; }
      if (c === "'" || c === '"' || c === '`') {
        const q = c; const from = i; i++;
        while (i < src.length && src[i] !== q) { if (src[i] === '\\') i++; i++; }
        i++; out.push(src.slice(from, i)); continue;
      }
      if (c === '{' || c === '[' || c === '(') { depth++; out.push(c); i++; continue; }
      if (c === '}' || c === ']' || c === ')') { if (depth === 0) break; depth--; out.push(c); i++; continue; }
      if (c === ',' && depth === 0) break;
      out.push(c); i++;
    }
    return out.join('');
  };

  const bad = [];
  let blocks = 0;
  for (const f of fs.readdirSync(contentDir).filter((x) => x.endsWith('.ts'))) {
    const src = fs.readFileSync(path.join(contentDir, f), 'utf8');
    // 型定義の中の en: は除く。type / interface ブロックを先に潰しておく
    const body = src.replace(/(?:export\s+)?(?:type|interface)\s+\w+[\s\S]*?\n\};?\n/g, '\n');
    const re = /(^|[{,\n]\s*)en\s*:\s*/g;
    let m;
    while ((m = re.exec(body)) !== null) {
      const at = m.index + m[0].length;
      const value = readValue(body, at);
      // 型注釈（en: string / en: BuildNote など）は値を持たないので飛ばす
      if (/^[A-Za-z_$][\w$<>\[\]|\s.]*$/.test(value.trim())) continue;
      blocks++;
      let stripped = value;
      for (const w of allowed) stripped = stripped.split(w).join('');
      if (CJK.test(stripped)) {
        const line = body.slice(0, m.index).split('\n').length;
        const hit = stripped.match(/[぀-ヿ㐀-䶿一-鿿][^\n]{0,40}/);
        bad.push(`src/content/${f}:${line}  ${hit ? hit[0] : value.slice(0, 40)}`);
      }
    }
  }
  if (bad.length) {
    report('ENの日本語残留', `src/content の en: に日本語が ${bad.length} 件（走査 ${blocks} ブロック）。\n      ` + bad.slice(0, 10).join('\n      '));
  }
}

/* ---------- 15. ガイド4本の更新日 ---------- */
/*
 * ガイドの dateModified は data_freshness.json の guides ブロックで手で維持する。
 * site.lastUpdated と混ぜていないので、検査8ではこの上げ忘れを拾えない。
 *
 * 検査8と同じ git status --porcelain 方式で見る。git log を使わないのは、
 * CI の shallow clone で git log -1 -- path が当てにならないため。
 *
 * この検査は完全ではない。61ce3ae は skills/ja.json を180行直しながら
 * data_freshness.json を触らずコミットされていて、既存の検査8はそれを止めていない。
 * こちらも同じ穴を持つ（コミット後に気づいても遡っては直せない）。
 */
{
  const fresh = readJson('src/data/data_freshness.json');
  const today = siteToday();
  // ガイドごとに「本文が入っているファイル」だけを並べる。
  // layout.tsx はメタデータと構造化データの置き場なので含めない。
  // それでも色や a11y だけを触ったコミットでは反応してしまうので、
  // そのときは日付を上げずに SKIP_FRESHNESS_CHECK=1 で通す（検査8と同じ運用）。
  // CI は checkout 直後で作業ツリーが綺麗なため、この検査は手元でしか鳴らない
  const GUIDE_SOURCES = {
    guide: ['src/data/guide/', 'src/app/[locale]/guide/GuideClient.tsx'],
    bosses: ['src/app/[locale]/guide/bosses/page.tsx'],
    beginnerHeroes: ['src/content/beginnerHeroes.ts', 'src/app/[locale]/guide/beginner-heroes/page.tsx'],
    // 語の説明は guide と同じ JSON にあるので src/data/guide/ も見る（触ると guide と両方の日付が要る）
    glossary: ['src/data/guide/', 'src/app/[locale]/guide/glossary/'],
  };

  // 固定ページも同じ扱い。sitemap の lastmod がここだけを見るので、
  // 本文を直して日付を上げ忘れると「変わっていない」と申告し続けることになる
  const PAGE_SOURCES = {
    about: ['src/app/[locale]/about/page.tsx'],
    terms: ['src/app/[locale]/terms/page.tsx'],
    privacy: ['src/app/[locale]/privacy/page.tsx'],
    legal: ['src/app/[locale]/legal/page.tsx'],
    contact: ['src/app/[locale]/contact/page.tsx'],
    asianGames2026: ['src/content/asianGames2026.ts', 'src/app/[locale]/esports/asian-games-2026/'],
  };

  for (const [block, label] of [['guides', 'ガイド更新日'], ['pages', 'ページ更新日']]) {
    for (const [key, updated] of Object.entries(fresh[block] || {})) {
      if (key.startsWith('_')) continue;
      const at = updated.updatedAt;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(at)) {
        report(label, `${block}.${key}.updatedAt の書式が不正: ${at}`);
      } else if (at > today) {
        report(label, `${block}.${key}.updatedAt が未来の日付: ${at}`);
      }
    }
  }

  // sitemap が参照するキーが欠けていると、その日付だけ静かに contentDate に落ちる
  for (const key of Object.keys(PAGE_SOURCES)) {
    if (!fresh.pages?.[key]?.updatedAt) {
      report('ページ更新日', `data_freshness.json の pages.${key} が無い（sitemap.ts が参照している）`);
    }
  }

  if (!process.env.SKIP_FRESHNESS_CHECK) {
    let changed = [];
    try {
      const out = execSync('git status --porcelain -- src', {
        cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
      });
      changed = out.split('\n').map((l) => l.slice(3).trim()).filter(Boolean);
    } catch {
      // git が使えない環境では判定しない
    }
    for (const [block, sources, label] of [
      ['guides', GUIDE_SOURCES, 'ガイド更新日'],
      ['pages', PAGE_SOURCES, 'ページ更新日'],
    ]) {
      for (const [key, globs] of Object.entries(sources)) {
        const hit = changed.filter((f) => globs.some((g) => f.startsWith(g)));
        if (hit.length === 0) continue;
        const at = fresh[block]?.[key]?.updatedAt;
        if (at !== today) {
          report(label,
            `${hit.slice(0, 2).join(', ')} を触っているのに ${block}.${key}.updatedAt が ${at}（今日は ${today}）`);
        }
      }
    }
  }
}

/* ---------- 16. 直した状態が戻っていないか ---------- */
/*
 * 項目2・4・5・7・19 で直したものは、次に誰かが同じ書き方をすれば静かに戻る。
 * 見た目では気づけないので、ここで止める。
 *
 * 禁止クラスは除外の正規表現を書かず、件数の上限で見る。
 * `<Icon size={20} className={isActive ? "..." : "text-slate-400"} />` のような
 * 行は lucide のアイコンだが、それを機械的に判別する式は書けない。
 * 除外を広げるほど検査が空になるので、今日の実測値を上限として持ち、
 * 増えたら落とす。減らしたらこの数字も下げること。
 */
{
  const srcFiles = [];
  const walkSrc = (dir) => {
    for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const rel = `${dir}/${e.name}`;
      if (e.isDirectory()) walkSrc(rel);
      else if (/\.(tsx|ts|css)$/.test(e.name)) srcFiles.push(rel);
    }
  };
  walkSrc('src');
  const textOf = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
  const countAll = (needle) =>
    srcFiles.reduce((n, f) => n + textOf(f).split(needle).length - 1, 0);

  // 上限。0 のものは「一度も使わない」の意味
  const CEILINGS = [
    ['text-slate-400', 7, 'アイコン・placeholder の残り。文字には使わない（下限は slate-500）。'
      + '2026-09-26 の夜の配色への作り直しで 23 → 7'],
    ['text-brand-600', 0, '金の文字は brand-700 にそろえる（夜の配色でも読めるが、段を1つに決めておく）'],
    ['animate-in', 0, '@keyframes の定義が無い。付けても何も起きない'],
    ['dark:', 0, '明暗の切り替えは提供しない。夜の配色の単一テーマ（globals.css のヘッダーコメント）'],
    ['touch-action:', 0, 'pinch-zoom を殺す。拡大して読む人がスキル表を読めなくなる。'
      + 'コロン付きで見るのは、globals.css に「付けない理由」のコメントがあるため'],
  ];
  for (const [needle, max, why] of CEILINGS) {
    const n = countAll(needle);
    if (n > max) {
      report('デザイン規約', `${needle} が ${n} 件（上限 ${max}）。${why}`);
    }
  }

  // 文字は 14px（text-sm）以上。運営者の方針「補足でも text-sm まで」（2026-09-26、MLBB Hub と同じ）。
  // 部品のコード（.tsx / .ts）だけを数える。globals.css には古いHTML用に残したクラスの一覧があるため。
  // ふりがな（<rt>）だけは本文との比で決まるので例外（text-[8px] か text-[0.5em]）
  const codeFiles = srcFiles.filter((f) => !f.endsWith('.css'));
  const countCode = (needle) => codeFiles.reduce((n, f) => n + textOf(f).split(needle).length - 1, 0);
  const SMALL_TEXT = [
    ['text-xs', 0], ['text-[9px]', 0], ['text-[10px]', 0], ['text-[11px]', 0], ['text-[12px]', 0], ['text-[13px]', 0],
    ['text-[8px]', 1], // ヒーロー一覧のふりがな（rt）1件だけ
  ];
  for (const [needle, max] of SMALL_TEXT) {
    const n = countCode(needle);
    if (n > max) {
      report('デザイン規約', `${needle} が ${n} 件（上限 ${max}）。文字は 14px（text-sm）以上。例外はふりがなの rt だけ`);
    }
  }
  // 選択中を墨の塗りで出さない。夜の配色では白く光るピルになる（src/components/common/tones.ts の SELECTED を使う）。
  // コメントに書いた説明（tones.ts の1件）は数えないよう、行コメントとブロックコメントの行を落として見る
  const stripComments = (t) => t.split(/\r?\n/).filter((l) => !/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(l)).join('\n');
  const inkPill = codeFiles.filter((f) => /bg-slate-900\s+text-white|text-white\s+bg-slate-900/.test(stripComments(textOf(f))));
  if (inkPill.length) report('デザイン規約', `選択中を墨の塗り（bg-slate-900 text-white）で出している: ${inkPill.join(', ')}。SELECTED を使う`);

  // シェルの土台。項目2で入れたものが消えていないか
  const shell = textOf('src/components/mobile/MobileAppShell.tsx');
  if (!shell.includes('href="#main-content"')) report('デザイン規約', 'シェルからスキップリンクが消えている');
  if (!shell.includes('id="main-content"')) report('デザイン規約', 'シェルの main から id="main-content" が消えている');

  // <main> はシェルの1件だけ。global-error と global-not-found はロケール層の
  // 外にある独立ドキュメントなので main を持つのが正しく、総数では見られない
  // NotFoundBody はロケール層の外（global-not-found / not-found）で使う部品なので
  // NotFoundBody はロケール層の外（global-not-found / not-found）で使う部品なので
  // main を持つのが正しい。コメント内の「<main>」への言及は数えないよう、
  // 行コメントを落としてから開きタグの形だけを見る
  const MAIN_ALLOWED = new Set(['src/components/NotFoundBody.tsx']);
  // 分割は /\r?\n/ で行う。'\n' で割ると CRLF のファイルでは各行末に \r が残り、
  // 続く /\/\/.*$/ が効かなくなる（正規表現の . は \r にマッチせず、
  // m フラグも無いので $ は \r の手前を行末と見なさない）。
  // このリポジトリは checkout 時に CRLF へ正規化されるので、実質すべての行が該当する。
  // 実際 HomeClient.tsx の「シェルがすでに <main> を持っている」というコメントが
  // 本物の <main> として数えられ、手元でだけ監査が落ちていた（2026-09-05 に判明）。
  const stripLineComments = (t) => t.split(/\r?\n/).map((l) => l.replace(/\/\/.*$/, '')).join('\n');
  const MAIN_TAG = /<main[\s>]/;
  const mainOwners = srcFiles.filter((f) =>
    (f.startsWith('src/app/[locale]/') || f.startsWith('src/components/'))
    && !MAIN_ALLOWED.has(f)
    && MAIN_TAG.test(stripLineComments(textOf(f))));
  if (mainOwners.length !== 1 || !mainOwners[0].endsWith('MobileAppShell.tsx')) {
    report('デザイン規約', `ロケール配下の <main> は MobileAppShell の1件だけにする。今: ${mainOwners.join(', ') || 'なし'}`);
  }

  // 表の見出し。<th から対応する > までをまとめて見る（複数行のタグがあるため）
  let thTotal = 0, thNoScope = 0;
  for (const f of srcFiles.filter((x) => x.endsWith('.tsx'))) {
    const t = textOf(f);
    let i = 0;
    while ((i = t.indexOf('<th', i)) !== -1) {
      if (t.startsWith('<thead', i)) { i += 6; continue; }
      const end = t.indexOf('>', i);
      thTotal++;
      if (!t.slice(i, end).includes('scope=')) {
        thNoScope++;
        report('デザイン規約', `${f}:${t.slice(0, i).split('\n').length} の <th> に scope が無い`);
      }
      i = end;
    }
  }
  if (thTotal === 0) report('デザイン規約', '<th> が1件も無い。表が素の td だけになっていないか確認する');

  // nav には名前を付ける。同じページに3つ以上並ぶので、無いと読み上げで区別できない
  for (const f of srcFiles.filter((x) => x.endsWith('.tsx'))) {
    const t = textOf(f);
    let i = 0;
    while ((i = t.indexOf('<nav', i)) !== -1) {
      const end = t.indexOf('>', i);
      if (!t.slice(i, end).includes('aria-label')) {
        report('デザイン規約', `${f}:${t.slice(0, i).split('\n').length} の <nav> に aria-label が無い`);
      }
      i = end;
    }
  }
}

/* ---------- 17. sitemap と実ルートの突き合わせ ---------- */
/*
 * sitemap.ts の staticPaths は手で並べている。ページを足したのに載せ忘れると
 * 検索エンジンに見つけてもらえず、消したページを残すと404が sitemap に載る。
 * 両方向で突き合わせる。
 */
{
  const sitemapSrc = fs.readFileSync(path.join(root, 'src/app/sitemap.ts'), 'utf8');
  const block = sitemapSrc.slice(sitemapSrc.indexOf('const staticPaths'), sitemapSrc.indexOf('];', sitemapSrc.indexOf('const staticPaths')));
  const listed = new Set([...block.matchAll(/'([^']*)'/g)].map((m) => m[1]));

  // 実ルート。動的セグメントは sitemap 側で別に展開しているので除く
  const routes = new Set();
  const walkRoutes = (dir, prefix) => {
    for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      if (!e.isDirectory()) continue;
      if (e.name.startsWith('[')) continue; // [id] / [lane] は個別に展開済み
      const next = `${prefix}/${e.name}`;
      if (fs.existsSync(path.join(root, dir, e.name, 'page.tsx'))) routes.add(next);
      walkRoutes(`${dir}/${e.name}`, next);
    }
  };
  const localeDir = 'src/app/[locale]';
  if (fs.existsSync(path.join(root, localeDir, 'page.tsx'))) routes.add('');
  walkRoutes(localeDir, '');

  // /links は noindex なので意図的に載せていない（sitemap.ts にコメントあり）
  const INTENTIONAL_OMIT = new Set(['/links']);
  for (const r of routes) {
    if (listed.has(r) || INTENTIONAL_OMIT.has(r)) continue;
    report('サイトマップ', `${r} のページがあるのに sitemap.ts の staticPaths に無い`);
  }
  for (const l of listed) {
    if (routes.has(l)) continue;
    report('サイトマップ', `sitemap.ts に ${l} があるが、対応する page.tsx が無い`);
  }
}

/* ---------- 18. 広告と法務の整合 ---------- */
/*
 * AdSense を読み込んでいるのにプライバシーポリシーに書いていない、
 * あるいは同意管理を外した、という食い違いは審査で直接効く。
 * 権利表記が掲載文の整理で丸ごと消えるのも止める。
 */
{
  const layout = fs.readFileSync(path.join(root, 'src/app/[locale]/layout.tsx'), 'utf8');
  const privacy = fs.readFileSync(path.join(root, 'src/app/[locale]/privacy/page.tsx'), 'utf8');

  const hasAds = layout.includes('adsbygoogle');
  const claimsAds = privacy.includes('Google AdSense') && privacy.includes('AdSense について');
  if (hasAds && !claimsAds) {
    report('広告と法務', 'AdSense を読み込んでいるのに、プライバシーポリシーの日英どちらかに AdSense の記載が無い');
  }
  if (!hasAds && claimsAds) {
    report('広告と法務', 'プライバシーポリシーは AdSense を使うと書いているのに、レイアウトが読み込んでいない');
  }
  if (hasAds && !layout.includes("gtag('consent', 'default'")) {
    report('広告と法務', '広告を出しているのに Consent Mode の既定値が無い（GDPR 対象地域で必要）');
  }

  // 権利表記。守りたいのは表記が丸ごと消えること。出現数は見ない
  const REQUIRED = [
    ['src/app/[locale]/legal/page.tsx', ['Tencent', 'Level Infinite']],
    ['src/components/layout/Footer.tsx', ['Tencent', 'Level Infinite']],
    ['src/app/[locale]/terms/page.tsx', ['Tencent']],
  ];
  for (const [rel, words] of REQUIRED) {
    const t = fs.readFileSync(path.join(root, rel), 'utf8');
    for (const w of words) {
      if (!t.includes(w)) report('広告と法務', `${rel} から「${w}」の表記が消えている`);
    }
  }
}

/* ---------- 19. 最新パッチの要約行の書式 ---------- */
/*
 * トップの「最新パッチ バフ対象」カードは、本文の1行目から
 * 「**ルナ — スキル2の火力を…**」の区切りの後ろを取って要約にしている。
 * 書式が崩れると静かに本文まるごとの表示へ戻り、見た目では気づきにくい。
 *
 * 見るのは最新パッチのヒーロー項目だけ。過去の版は56件中20件しか
 * 従っておらず、遡って直す予定も無い。
 */
{
  const patches = readJson('src/data/patches.json');
  const metas = readJson('src/data/patch_meta.json');
  const latest = [...metas].sort((a, b) => (a.created_at < b.created_at ? 1 : -1))[0];
  if (latest) {
    const rows = patches.filter((p) => p.version === latest.version && p.is_hero);
    for (const r of rows) {
      const first = String(r.description || '').split('\n')[0].replace(/\*\*/g, '').trim();
      if (!first.includes(' \u2014 ')) {
        report('パッチ要約', `${latest.version} の「${r.hero_name || r.id}」の1行目に「 \u2014 」の区切りが無い。`
          + 'トップのカードが本文まるごとの表示に落ちる');
      }
    }
    // 英語側も同じ書式で書く。英語トップのカードが同じ処理を通る
    for (const r of rows) {
      const en = String(r.description_en || '');
      if (!en) continue;
      const first = en.split('\n')[0].replace(/\*\*/g, '').trim();
      if (!first.includes(' \u2014 ')) {
        report('パッチ要約', `${latest.version} の「${r.hero_name_en || r.id}」の英語1行目に「 \u2014 」の区切りが無い`);
      }
    }
  }
}

/* ---------- 20. パッチの版と meta の突き合わせ ---------- */
/*
 * patches.json の version と patch_meta.json の version は1対1で対応する。
 * meta を書き忘れると、これまではその版のメタ分析が静かに消えるだけだったが、
 * 版ページ /patches/[date] を作った今は、URLが1本まるごと生成されなくなる。
 * 現状の担保は PATCH_NOTES_WORKFLOW.md の目視だけなので、機械で見る。
 */
{
  const patches = readJson('src/data/patches.json');
  const metas = readJson('src/data/patch_meta.json');
  const inPatches = new Set(patches.map((p) => p.version).filter(Boolean));
  const inMeta = new Set(metas.map((m) => m.version));

  for (const v of inPatches) {
    if (!inMeta.has(v)) report('パッチの版', `patches.json に「${v}」があるが patch_meta.json に無い。版ページが生成されない`);
  }
  for (const v of inMeta) {
    if (!inPatches.has(v)) report('パッチの版', `patch_meta.json に「${v}」があるが patches.json に項目が1件も無い。空の版ページになる`);
  }
  // 版ページのスラッグは created_at の YYYY-MM-DD。重複すると片方が消える
  const slugs = metas.map((m) => String(m.created_at).slice(0, 10));
  const dup = slugs.filter((x, i) => slugs.indexOf(x) !== i);
  if (dup.length) report('パッチの版', `patch_meta.json の created_at の日付が重複している: ${[...new Set(dup)].join(', ')}`);
  for (const m of metas) {
    if (!/^\d{4}-\d{2}-\d{2}/.test(String(m.created_at))) {
      report('パッチの版', `patch_meta.json の created_at が YYYY-MM-DD で始まっていない: ${m.version} → ${m.created_at}`);
    }
  }
}

/* ---------- 21. 統計の健全性（MLBB Hub の検査9 を 2026-09-05 に移植） ---------- */
{
  // hero_stats_camp.json の比率は百分率（52.37）。範囲外・欠け・取得日の書式を見る
  const camp = readJson('src/data/hero_stats_camp.json');
  const fresh = readJson('src/data/data_freshness.json');
  let bad = 0;
  let missing = 0;
  for (const s of Object.values(camp)) {
    for (const k of ['win_rate', 'pick_rate', 'ban_rate']) if (typeof s[k] !== 'number' || s[k] < 0 || s[k] > 100) bad++;
    if (!s.tier || !s.lane) missing++;
  }
  if (bad) report('統計', 'hero_stats_camp.json に 0〜100 の範囲外の比率が ' + bad + ' 件');
  if (missing) report('統計', 'hero_stats_camp.json に tier か lane の無い体が ' + missing + ' 件');
  const d = fresh.campStats && fresh.campStats.updatedAt;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(d))) report('統計', 'data_freshness.campStats.updatedAt の書式が不正: ' + d);
}

/* ---------- 22. 'use client' からの JSON import（MLBB Hub の検査10 を 2026-09-05 に移植） ---------- */
{
  // クライアント部品が src/data の JSON を直接 import するとバンドルに丸ごと載る。
  // 移植時点で 8 ファイル 23 箇所が抱えていた（data_freshness を除く。検索モーダルが patches.json 183KB まで読む）。
  // まず増やさないことを止め、減らしたら BASELINE を下げる。data_freshness.json（12KB）だけは例外
  //
  // 2026-09-05: items/page.tsx をサーバー部品に割って 23 → 21。
  // 2026-09-15: arcana/page.tsx も FAQ を出すためにサーバー部品に割って 21 → 20。
  //
  // ただしこの検査は箇所数しか見ないので、次の2つを取り違えないこと。
  //  - 検索モーダルの 8 箇所（430KB）は ssr:false の dynamic で分離済みで、
  //    実測ではどのページのチャンクにも載っていない。数は多いが実害はもう無い
  //  - 逆に、'use client' でないファイル経由の持ち込みはここでは見えない。
  //    実際 ItemSimulatorClient は @/lib/itemSimulator から値を1つ import しただけで、
  //    そのモジュールが読む hok_items.json 105KB を 7 ページへ配っていた（同日に分離）
  // 実際に載っている量は scratch/measure_json_weight.mjs で測る。
  // 2026-09-25: ヒーロー詳細が全ヒーロー分の JSON を直接読むのをやめ（page.tsx で必要な分だけ渡す）、
  // 20 → 15。横断検索のスキル名の索引で1つ増えたが、検索モーダルは開いたときだけ読み込む
  // 2026-09-28: トップ（HomeClient）が hok_heroes.json と hero_stats_camp.json を読むのをやめ（src/lib/homeSections.ts で組み立てて渡す）、15 → 13
  const BASELINE = 13;
  const ALLOW = new Set(['@/data/data_freshness.json']);
  const files = (function walk(dir, out) {
    for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const r = dir + '/' + e.name;
      if (e.isDirectory()) walk(r, out);
      else if (/\.tsx?$/.test(e.name)) out.push(r);
    }
    return out;
  })('src', []);
  const hits = [];
  for (const f of files) {
    const c = fs.readFileSync(path.join(root, f), 'utf8');
    if (!/^\s*['"]use client['"]/m.test(c)) continue;
    for (const m of c.matchAll(/from\s+['"](@\/data\/[^'"]+\.json)['"]/g)) {
      if (!ALLOW.has(m[1])) hits.push(f + ' → ' + m[1]);
    }
  }
  if (hits.length > BASELINE) {
    report('クライアントJSON', "'use client' からの JSON import が " + hits.length + ' 箇所（上限 ' + BASELINE + '）。サーバーで読んで props で渡す');
    hits.slice(0, 6).forEach((h) => report('クライアントJSON', h));
  } else if (hits.length > 0) {
    warn('クライアントJSON', "'use client' からの JSON import が " + hits.length + ' 箇所。減らしたら scripts/audit.mjs の BASELINE を下げる');
  }
}

/* ---------- 23. FAQ ---------- */
/*
 * src/content/faq.ts を1問ずつ見る。問いを書く前に作った検査で、0件のあいだは何も止めない。
 *
 * 数値の照合は「根拠ファイルのどこかに同じ数が単独で出てくるか」までしか見ていない。
 * 4 や 10 のような小さい数は、大きなファイルならたいてい見つかる。正しさの保証にはならない。
 * 数値は {slotName} で差し込むのが原則で、これは直書きを許す例外の最低限の網。
 *
 * faq.ts は TypeScript のまま import する（Node 24 の型除去）。
 * そのため faq.ts から @/ の別名や JSON を import してはいけない。
 */
{
  const faq = await import(pathToFileURL(path.join(root, 'src/content/faq.ts')).href);
  const entries = faq.FAQ_ENTRIES;
  const slotNames = new Set(faq.FAQ_SLOT_NAMES);
  const categories = new Set(faq.FAQ_CATEGORIES);
  const LOCALE_DIR = 'src/app/[locale]';
  const SLOT = /\{(\w+)\}/g;
  // 1文目の字数は、差し込む値をいちばん長い YYYY-MM-DD（10字）として数える
  const SLOT_WIDTH = 10;
  const FIRST_SENTENCE_MAX = 50;

  // 1,500 と 1500、007 と 7 を同じ数として扱う
  const numbersIn = (s) => (s.normalize('NFKC').replace(SLOT, ' ').replace(/(\d),(?=\d{3}(?!\d))/g, '$1')
    .match(/\d+(?:\.\d+)?/g) ?? []).map((n) => String(Number(n)));
  const fileNumbers = new Map();
  const numbersOfFile = (f) => {
    if (!fileNumbers.has(f)) fileNumbers.set(f, new Set(numbersIn(fs.readFileSync(path.join(root, f), 'utf8'))));
    return fileNumbers.get(f);
  };
  const slotsIn = (s) => [...s.matchAll(SLOT)].map((m) => m[1]);
  const same = (a, b) => [...a].sort().join(',') === [...b].sort().join(',');

  // 統計と版に紐づく語。category 'site' は「サイトがその数字をどう扱うか」を答えるので Tier などを使ってよい
  const STAT_WORDS = { ja: [/tier/i, /ティア/, /勝率/, /ピック率/, /出現率/, /BAN率/i], en: [/\btier/i, /\bwin rate/i, /\bpick rate/i, /\bban rate/i] };
  const NG_WORDS = {
    ja: [/今のパッチ/, /現パッチ/, /最新パッチ/, /最強/, /最多/, /唯一/],
    en: [/\b(current|this|latest) patch/i, /\bstrongest\b/i, /\bbest\b/i, /\bthe only\b/i, /\bthe most\b/i],
  };
  // 確認日を答えに書かない。統計の日付は差し込み口で出す
  const DATE = {
    ja: /\d{4}[-/年]\d{1,2}|\d{1,2}月\d{1,2}日/,
    en: /\b\d{4}-\d{2}-\d{2}\b|\b(January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}\b/,
  };
  const OPENERS = { ja: /^(これは|それは)/, en: /^(This|That|It)\b/ };
  const questionKey = (q) => q.normalize('NFKC').toLowerCase().replace(/[\s。、,.・?!「」『』()]/g, '');

  const ids = new Set();
  const questions = { ja: new Map(), en: new Map() };
  for (const e of entries) {
    const at = `faq.ts ${e.id}`;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(String(e.id))) report('FAQ', `${at}: id は英小文字とハイフンで書く`);
    if (ids.has(e.id)) report('FAQ', `${at}: id が重複している`);
    ids.add(e.id);
    if (!categories.has(e.category)) report('FAQ', `${at}: category「${e.category}」が FAQ_CATEGORIES に無い`);

    // 根拠ファイルが実在する。scratch/ は git に入らず CI に無いので根拠にできない
    const sources = Array.isArray(e.sources) ? e.sources : [];
    if (sources.length === 0) report('FAQ', `${at}: sources が空。答えの裏付けになるファイルを書く`);
    const existing = sources.filter((f) => {
      const ok = typeof f === 'string' && !f.startsWith('scratch/') && fs.existsSync(path.join(root, f)) && fs.statSync(path.join(root, f)).isFile();
      if (!ok) report('FAQ', `${at}: 根拠ファイル ${f} が無い`);
      return ok;
    });

    // 日英が揃っている
    const filled = ['ja', 'en'].every((l) => ['q', 'a'].every((k) => typeof e[l]?.[k] === 'string' && e[l][k].trim()));
    if (!filled) { report('FAQ', `${at}: ja / en の q と a のどれかが空`); continue; }
    const text = { ja: `${e.ja.q}\n${e.ja.a}`, en: `${e.en.q}\n${e.en.a}` };
    if (CJK.test(text.en)) report('FAQ', `${at}: en に日本語が混じっている … ${text.en.match(/[぀-ヿ㐀-䶿一-鿿][^\n]{0,30}/)[0]}`);
    if (!CJK.test(text.ja)) report('FAQ', `${at}: ja に日本語が無い。訳し忘れ`);
    for (const l of ['ja', 'en']) {
      for (const s of slotsIn(text[l])) if (!slotNames.has(s)) report('FAQ', `${at}: ${l} の {${s}} が FAQ_SLOT_NAMES に無い`);
    }
    if (!same(new Set(slotsIn(text.ja)), new Set(slotsIn(text.en)))) report('FAQ', `${at}: 差し込み口が日英で違う`);

    // 数値は差し込み口か根拠ファイルにある値
    const nums = { ja: numbersIn(text.ja), en: numbersIn(text.en) };
    if (!same(nums.ja, nums.en)) report('FAQ', `${at}: 直書きの数が日英で違う ja [${nums.ja}] / en [${nums.en}]`);
    for (const n of new Set([...nums.ja, ...nums.en])) {
      if (!existing.some((f) => numbersOfFile(f).has(n))) report('FAQ', `${at}: ${n} が根拠ファイルに無い。差し込み口にするか、根拠ファイルを足す`);
    }

    for (const l of ['ja', 'en']) {
      // 1文目は索引に単独で出る
      const first = faq.firstSentence(e[l].a, l);
      if (OPENERS[l].test(first)) report('FAQ', `${at}: ${l} の答えが指示語で始まっている。索引では何の話か分からない … ${first.slice(0, 20)}`);
      if (l === 'ja') {
        const len = [...first.replace(SLOT, 'x'.repeat(SLOT_WIDTH))].length;
        if (len > FIRST_SENTENCE_MAX) report('FAQ', `${at}: 答えの1文目が ${len} 字（${FIRST_SENTENCE_MAX} 字まで）`);
      }
      // 統計・版に紐づく語、評価する言い回し、確認日
      const words = [...(e.category === 'site' ? [] : STAT_WORDS[l]), ...NG_WORDS[l]];
      for (const w of words) if (w.test(text[l])) report('FAQ', `${at}: ${l} に「${text[l].match(w)[0]}」がある`);
      if (DATE[l].test(e[l].a)) report('FAQ', `${at}: ${l} の答えに日付「${e[l].a.match(DATE[l])[0]}」を直書きしている`);
      // 同じ質問が2回出てこない
      const key = questionKey(e[l].q);
      if (questions[l].has(key)) report('FAQ', `${at}: ${l} の質問が ${questions[l].get(key)} と同じ`);
      else questions[l].set(key, e.id);
    }

    // 置き場のページが実在し、FAQ を出している。'use client' のページは layout.tsx から出してよい
    if (typeof e.page !== 'string' || !/^\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(e.page)) {
      report('FAQ', `${at}: page「${e.page}」はロケールを除いた静的なパスで書く（例 /guide/bosses）`);
      continue;
    }
    const dir = path.join(root, LOCALE_DIR, e.page);
    if (!fs.existsSync(path.join(dir, 'page.tsx'))) { report('FAQ', `${at}: 置き場 ${e.page} のページが無い`); continue; }
    const pageSrc = ['page.tsx', 'layout.tsx'].map((f) => path.join(dir, f)).filter((f) => fs.existsSync(f))
      .map((f) => fs.readFileSync(f, 'utf8')).join('\n');
    const esc = e.page.replace(/[/-]/g, '\\$&');
    if (!new RegExp(`<PageFaq\\b[^>]*\\bpage=(?:"${esc}"|'${esc}'|\\{\\s*['"]${esc}['"]\\s*\\})`).test(pageSrc)) {
      report('FAQ', `${at}: ${e.page} の page.tsx か layout.tsx が <PageFaq page="${e.page}" /> を出していない`);
    }
  }

  // /faq は索引。FAQPage の構造化データは付けない
  if (entries.length > 0) {
    const indexPage = path.join(root, LOCALE_DIR, 'faq', 'page.tsx');
    if (!fs.existsSync(indexPage)) {
      report('FAQ', '問いがあるのに /faq のページが無い');
    } else {
      const src = fs.readFileSync(indexPage, 'utf8');
      if (!/<FaqIndex\b/.test(src)) report('FAQ', '/faq が索引 <FaqIndex /> を出していない');
      // コメントで FAQPage に触れるのは許す。値として書いたときだけ止める
      if (/['"`]FAQPage['"`]/.test(src)) report('FAQ', '/faq に FAQPage の構造化データを付けている。全文を持つページだけに付ける');
    }
  }
}

/* ---------- 24. 初心者向けヒーローの難易度 ---------- */
/*
 * beginnerHeroes.ts は難易度を日英それぞれに手で書いている。2026-09-15 の点検で、
 * 英語版だけ趙雲が Normal になっていた（ゲーム内表示はイージー）。
 * 日本語は skills/ja.json の difficulty と、英語はその対訳と一致するかを見る。
 */
{
  const { BEGINNER_HEROES } = await import(pathToFileURL(path.join(root, 'src/content/beginnerHeroes.ts')).href);
  const skillsJa = readJson('src/data/skills/ja.json');
  const heroesBySlug = new Map(readJson('src/data/hok_heroes.json').map((h) => [h.slug, h]));
  const EN = { 'イージー': 'Easy', 'ノーマル': 'Normal', 'ハード': 'Hard', 'ベリーハード': 'Very Hard' };
  for (const lang of ['ja', 'en']) {
    for (const lane of BEGINNER_HEROES[lang]) {
      for (const pick of lane.picks) {
        const hero = heroesBySlug.get(pick.slug);
        if (!hero) { report('初心者向けヒーロー', `${lang} ${pick.slug}: hok_heroes.json に無い`); continue; }
        const actual = skillsJa[hero.id]?.difficulty;
        const expected = lang === 'ja' ? actual : EN[actual];
        if (pick.difficulty !== expected) {
          report('初心者向けヒーロー', `${lang} ${pick.slug}: 難易度が「${pick.difficulty}」だが、ゲーム内表示は「${actual}」`);
        }
      }
    }
  }
}

/* ---------- 25. ヒーロー総数の表記 ---------- */
/*
 * 「全116体」のように総数を本文へ直書きした箇所が、ヒーローを足したときに古いまま残る。
 * 2026-09-24 に元流の子2体（583・585）を足した際、メタ説明・一覧の導入・トップの説明など
 * 10か所が 116 のままだった。総数は hok_heroes.json の件数と一致させる。
 * コメント行と、日付（2026-08-24 など）を含む行は見ない。どちらも当時の件数を記録したもので、
 * 今の総数とずれていて正しい（更新履歴の当時の件数など）。
 * 過去の調査の件数（「116体中42体で食い違っていた」など）は「全N体」の形をとらないので拾わない。
 */
{
  const total = readJson('src/data/hok_heroes.json').length;
  const files = ['messages/ja.json', 'messages/en.json'];
  (function walk(dir) {
    for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const rel = `${dir}/${e.name}`;
      if (e.isDirectory()) walk(rel);
      else if (/\.(ts|tsx)$/.test(e.name)) files.push(rel);
    }
  })('src/content');
  (function walk(dir) {
    for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const rel = `${dir}/${e.name}`;
      if (e.isDirectory()) walk(rel);
      else if (/\.tsx$/.test(e.name)) files.push(rel);
    }
  })('src/app');
  const PATTERNS = [/全(\d+)(?:体|ヒーロー)/g, /\ball (\d+)(?: Honor of Kings(?: \(HoK\))?(?: Global)?)? heroes\b/gi];
  for (const rel of files) {
    const lines = fs.readFileSync(path.join(root, rel), 'utf8').split(/\r?\n/);
    lines.forEach((line, i) => {
      const t = line.trim();
      if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*') || t.startsWith('{/*')) return;
      if (/\b20\d\d-\d\d-\d\d\b/.test(line)) return;
      for (const re of PATTERNS) {
        for (const m of line.matchAll(re)) {
          if (Number(m[1]) !== total) report('ヒーロー総数', `${rel}:${i + 1} 「${m[0]}」だが hok_heroes.json は ${total} 体`);
        }
      }
    });
  }
}

/* ---------- 26. 描画中の言語依存 ---------- */
/*
 * localeCompare と toLocaleString は、言語を渡さないと実行環境の既定言語で動く。
 * サーバー（ビルド環境）とブラウザで既定言語が違うと、並び順や数字の区切りが食い違い、
 * ハイドレーションが失敗する（React #418）。2026-09-25 に、ヒーロー一覧の名前順が
 * 英語のブラウザで /ja/heroes を開くと毎回この失敗を起こしていた。
 * src 配下（データを除く）で、言語を渡していない呼び出しを落とす。
 * 描画に関係しない処理（スクリプトやログ）で言語が要らない場合も、明示的に渡すこと。
 */
{
  const files = [];
  (function walk(dir) {
    for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const rel = `${dir}/${e.name}`;
      if (e.isDirectory()) { if (rel !== 'src/data') walk(rel); }
      else if (/\.(ts|tsx)$/.test(e.name)) files.push(rel);
    }
  })('src');
  // 呼び出しの括弧の中身を切り出し、最上位にカンマがあるか（第2引数があるか）を見る
  const argsOf = (text, open) => {
    let depth = 0;
    for (let i = open; i < text.length; i++) {
      const ch = text[i];
      if (ch === '(' || ch === '[' || ch === '{') depth++;
      else if (ch === ')' || ch === ']' || ch === '}') { depth--; if (depth === 0) return text.slice(open + 1, i); }
    }
    return null;
  };
  const topLevelComma = (s) => {
    let depth = 0;
    for (const ch of s) {
      if (ch === '(' || ch === '[' || ch === '{') depth++;
      else if (ch === ')' || ch === ']' || ch === '}') depth--;
      else if (ch === ',' && depth === 0) return true;
    }
    return false;
  };
  for (const rel of files) {
    const text = fs.readFileSync(path.join(root, rel), 'utf8');
    const lineOf = (idx) => text.slice(0, idx).split('\n').length;
    for (const m of text.matchAll(/\.localeCompare\(/g)) {
      const args = argsOf(text, m.index + m[0].length - 1);
      if (args !== null && !topLevelComma(args)) report('言語依存', `${rel}:${lineOf(m.index)} localeCompare に言語が渡されていない`);
    }
    for (const m of text.matchAll(/\.toLocale(?:Date|Time)?String\(\s*\)/g)) {
      report('言語依存', `${rel}:${lineOf(m.index)} ${m[0].slice(1)} に言語が渡されていない`);
    }
  }
}

/* ---------- 27. スキル名の索引 ---------- */
/*
 * 横断検索はスキル名を src/data/generated/skill_index.json から引く（2026-09-25 追加）。
 * skills/*.json のスキル名を直して索引を作り直し忘れると、検索に古い名前が残る。
 * 作り直した結果が今のファイルと一致するかを見る。
 */
{
  const { buildSkillIndex } = await import(pathToFileURL(path.join(root, 'scripts/build_skill_index.mjs')).href);
  const file = path.join(root, 'src/data/generated/skill_index.json');
  // Windows の git はチェックアウト時に改行を CRLF にするので、改行をそろえて比べる
  const cur = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n') : '';
  if (cur !== buildSkillIndex()) {
    report('スキル名の索引', 'src/data/generated/skill_index.json が skills/*.json とずれている。node scripts/build_skill_index.mjs を実行する');
  }
}

/* ---------- 28. 更新履歴 ---------- */
/*
 * 再訪者に出す「サイトが更新されました」の行き先が /updates（src/content/changelog.ts）。
 * site.lastUpdated を上げたのに、その日の行が無いと、赤点を押しても何が変わったか分からない。
 * 日付の書式と、新しい順に並んでいるかも見る。
 */
{
  const { CHANGELOG } = await import(pathToFileURL(path.join(root, 'src/content/changelog.ts')).href);
  const last = readJson('src/data/data_freshness.json').site.lastUpdated;
  if (!CHANGELOG.some((e) => e.date === last)) {
    report('更新履歴', `site.lastUpdated（${last}）の行が src/content/changelog.ts に無い。何が変わったかを1行足す`);
  }
  CHANGELOG.forEach((e, i) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(e.date)) report('更新履歴', `日付の書式が不正: ${e.date}`);
    if (i > 0 && CHANGELOG[i - 1].date <= e.date) report('更新履歴', `新しい順になっていない、または日付が重複: ${CHANGELOG[i - 1].date} → ${e.date}`);
    if (!e.ja?.trim() || !e.en?.trim()) report('更新履歴', `${e.date}: 日本語か英語が空`);
    if (CJK.test(e.en)) report('更新履歴', `${e.date}: 英語に日本語が混じっている`);
  });
}

/* ---------- 29. 制御文字 ---------- */
/*
 * 置換スクリプト経由で正規表現の \b を書こうとして、バックスペース（0x08）がそのまま
 * ソースに入る事故が2回あった（2026-09-24 に audit.mjs、2026-09-25 に HomeClient.tsx）。
 * 見た目では気づけず、正規表現が何にも一致しなくなる。タブ・改行以外の制御文字を落とす。
 */
{
  const CTRL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
  const exts = /\.(ts|tsx|js|mjs|cjs|json|css|md)$/;
  const walk = (dir) => {
    for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const rel = `${dir}/${e.name}`;
      if (e.isDirectory()) walk(rel);
      else if (exts.test(e.name)) {
        const lines = fs.readFileSync(path.join(root, rel), 'utf8').split('\n');
        lines.forEach((line, i) => {
          if (CTRL.test(line)) report('制御文字', `${rel}:${i + 1} に制御文字（0x${line.charCodeAt(line.search(CTRL)).toString(16).padStart(2, '0')}）がある`);
        });
      }
    }
  };
  ['src', 'scripts', 'messages'].forEach(walk);
}

/* ---------- 30. 前置き（サイト統合） ---------- */
/*
 * サイト統合（2026-09-27）で hub-game.com/hok/… の下に入る。前置き（basePath）は Next が付ける所と付けない所がある。
 * 付かない所をルート相対のまま書くと、統合後にポータルの領域を指して 404 になる。今の本番では症状が出ないので、ここで止める。
 * - next/image は src に basePath を付けない。src/components/common/Image.tsx（前置きを付ける包み）を通す
 * - Service Worker の登録（/sw.js）と、画像の読み込み失敗時の src の差し替え（'/images/…'）は withBasePath を通す
 * - ドメインは src/lib/basePath.ts の SITE_ORIGIN から引く（hok.hub-game.com を直書きしない。フィードの id だけは例外）
 */
{
  const C = '前置き';
  const WRAPPER = 'src/components/common/Image.tsx';
  const BASEPATH_LIB = 'src/lib/basePath.ts';
  const walk = (dir, out = []) => {
    for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const rel = `${dir}/${e.name}`;
      if (e.isDirectory()) walk(rel, out);
      else if (/\.(ts|tsx)$/.test(e.name)) out.push(rel);
    }
    return out;
  };
  let n = 0;
  for (const rel of walk('src')) {
    const t = fs.readFileSync(path.join(root, rel), 'utf8');
    if (rel !== WRAPPER && /from ['"]next\/image['"]/.test(t)) report(C, `${rel} が next/image を直接 import している（${WRAPPER} を使う）`);
    if (/serviceWorker\s*\.register\(\s*['"`]\//.test(t)) report(C, `${rel} が Service Worker をルート相対のパスで登録している（withBasePath を通す）`);
    if (/\.src\s*=\s*['"`]\/images\//.test(t)) report(C, `${rel} が画像の src にルート相対のパスを直接入れている（withBasePath か DEFAULT_HERO_IMAGE を使う）`);
    if (rel !== BASEPATH_LIB && /https?:\/\/hok\.hub-game\.com/.test(t)) report(C, `${rel} に hok.hub-game.com の直書きがある（${BASEPATH_LIB} の SITE_ORIGIN を使う）`);
    n++;
  }
  if (!problems.some((p) => p.startsWith(`[${C}]`))) console.log(`  前置き: ${n} ファイル（next/image の直接 import・ルート相対の SW 登録と画像の差し替え・ドメインの直書きなし）`);
}

/* ---------- 31. アクセス解析のサイト名 ---------- */
// 測定 ID は4サイト共通の1つで、サイトは content_group で見分ける（2026-09-27〜）。統合後はホスト名が1つになり、
// これが抜けると HoK の数字がほかのサイトと混ざって見分けられなくなる
{
  const layout = fs.readFileSync(path.join(root, 'src/app/[locale]/layout.tsx'), 'utf8');
  if (layout.includes('googletagmanager.com/gtag/js') && !/gtag\('config',\s*'G-[A-Z0-9]+',\s*\{[^}]*content_group:\s*'hok'/.test(layout)) {
    report('アクセス解析', "src/app/[locale]/layout.tsx の gtag('config') に content_group: 'hok' が無い（4サイト共通の測定 ID でサイトを見分けられなくなる）");
  }
}

/* ---------- 32. 閉じたサイトへのリンク ---------- */
/*
 * 2026-10-31 の案D（hub-game-portal の docs/PLAN_D_2026-10-31.md）で Wild Rift Hub を 410 で閉じ、
 * ポータルは運営者の1ページ（https://hub-game.com/）だけを残して /ja・/en の下を閉じた。
 * 閉じたページへのリンクが残ると、読者は 410・404 に着き、審査でも壊れたリンクとして見られる。
 * https://hub-game.com/ そのもの（運営者のページ）と、/hok・/mlbb の下は許す。
 * コードのコメントと JSON の _ で始まるキーはページに出ないので見ない。
 */
{
  const C = '閉じたサイト';
  const BAD = [
    [/\/wildrift\b|wildrift\.hub-game\.com/, 'Wild Rift Hub（410 で閉じた）'],
    [/https?:\/\/(?:www\.)?hub-game\.com\/(?:ja|en)(?![\w-])/, 'ポータルのページ（閉じた。運営者のページは https://hub-game.com/）'],
    // `${ORIGIN}/ja` の形は見ない。ORIGIN はファイルによって apex（Footer）だったり HoK の URL（feed.xml）だったりする
  ];
  // 行番号を保つため、ブロックコメントは改行を残して空白に置き換える。// の前が : や引用符なら URL なので残す
  const stripComments = (t) => t
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .split('\n').map((l) => l.replace(/(^|[^:'"`\\])\/\/.*$/, '$1')).join('\n');
  const check = (rel, text) => {
    text.split('\n').forEach((line, i) => {
      for (const [re, what] of BAD) if (re.test(line)) report(C, `${rel}:${i + 1} に ${what}へのリンクがある`);
    });
  };
  const walkJson = (rel, v, keyPath) => {
    if (typeof v === 'string') {
      for (const [re, what] of BAD) if (re.test(v)) report(C, `${rel} の ${keyPath} に ${what}へのリンクがある`);
    } else if (v && typeof v === 'object') {
      for (const [k, x] of Object.entries(v)) if (!k.startsWith('_')) walkJson(rel, x, keyPath ? `${keyPath}.${k}` : k);
    }
  };
  let n = 0;
  const walk = (dir) => {
    for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const rel = `${dir}/${e.name}`;
      if (e.isDirectory()) walk(rel);
      else if (/\.(ts|tsx|js|mjs)$/.test(e.name)) { check(rel, stripComments(fs.readFileSync(path.join(root, rel), 'utf8'))); n++; }
      else if (/\.json$/.test(e.name)) { walkJson(rel, JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8').replace(/^\uFEFF/, '')), ''); n++; }
    }
  };
  ['src', 'messages'].forEach(walk);
  if (!problems.some((p) => p.startsWith(`[${C}]`))) console.log(`  閉じたサイト: ${n} ファイル（/wildrift とポータルのページへのリンクなし）`);
}

/* ---------- 33. 公式の Tier の基準 ---------- */
/*
 * Tier表の「Tierの付け方」と FAQ に、公式「HoK Camp」の Tier は「出現率 + BAN率 × 0.5」の全ヒーローの順位を
 * 上から約1割・2割・3割・残りで S / A / B / C に切ったもの、と書いている（当サイトの推定。src/lib/siteTier.ts）。
 * 2026-11-02 に 10/16 版と 10/30 版の全員で一致を確かめた。公式が付け方を変えると説明が嘘になるので、
 * 統計を取り直すたびに、今の統計でこの規則が全員の Tier を再現するかを確かめる。
 * 崩れたら、siteTier.ts の officialTierRuleText と FAQ（tier-vs-win-rate）を今のデータに合わせて直す。
 */
{
  const C = '公式Tierの基準';
  const { OFFICIAL_BAN_WEIGHT, OFFICIAL_SHARES, OFFICIAL_TIER_ORDER, OFFICIAL_NEAR_TIE, officialTierMismatches } = await import(pathToFileURL(path.join(root, 'src/lib/siteTier.ts')).href);
  const stats = readJson('src/data/hero_stats_camp.json');
  const rows = Object.entries(stats).map(([id, s]) => ({ id, ...s }));
  const n = rows.length;
  const counts = Object.fromEntries(OFFICIAL_TIER_ORDER.map((t) => [t, rows.filter((r) => r.tier === t).length]));
  // 体数。上から累積 10% / 30% / 60% の位置（体数の小数は切り捨て）で切った数と、ぴったり一致するか。
  // 2026-11-02 の2版はどちらもこの切り方（120体は 12/24/36/48、119体は 11/24/36/48）。±1 の許容だと切り方の違いを見逃す
  let cum = 0;
  let prevCut = 0;
  for (const [tier, share] of OFFICIAL_SHARES) {
    cum += share;
    const cut = tier === OFFICIAL_TIER_ORDER[OFFICIAL_TIER_ORDER.length - 1] ? n : Math.floor(n * cum + 1e-9);
    const expect = cut - prevCut;
    prevCut = cut;
    if (counts[tier] !== expect) {
      report(C, `公式の Tier ${tier} が ${counts[tier]} 体。累積の割合で切った数（${expect} 体）と合わない。説明文の割合を見直す`);
    }
  }
  // 並べ方。実際の体数で上から切ったとき、全員の Tier が一致するか（Tier表の説明文と同じ関数で数える）
  // 11/27 版で、段の境目の隣どうしが入れ替わる2組（値の差 0.005 と 0）が出た。丸める前の公式の値でも同じで、
  // 重みを変えても説明できない（siteTier.ts の冒頭）。説明文は一致した体数を出すので、ここでは
  // 「合わない体はどれも段の境目の隣どうしで、値の差が OFFICIAL_NEAR_TIE 以下」であることを確かめる。そうでなければ落とす
  const score = (r) => r.pick + OFFICIAL_BAN_WEIGHT * r.ban;
  const entries = rows.map((r) => ({ id: r.id, name: r.jpName, pick: r.pick_rate, ban: r.ban_rate, tier: r.tier }));
  const miss = officialTierMismatches(entries);
  const sorted = [...entries].sort((a, b) => score(b) - score(a) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const edges = [];
  let edge = 0;
  for (const tier of OFFICIAL_TIER_ORDER.slice(0, -1)) {
    edge += counts[tier];
    edges.push(edge);
  }
  // 合わない体の位置が境目のすぐ上か下（edge-1 か edge）で、その境目の2体の値の差が小さいか
  const nearTie = (m) => edges.some((e) => (m.rank === e - 1 || m.rank === e)
    && sorted[e] && Math.abs(score(sorted[e - 1]) - score(sorted[e])) <= OFFICIAL_NEAR_TIE + 1e-9);
  const far = miss.filter((m) => !nearTie(m));
  const label = (m) => `${m.entry.name}（公式 ${m.entry.tier}、規則では ${m.ruleTier}）`;
  if (far.length > 0) {
    report(C, `「出現率 + BAN率 × ${OFFICIAL_BAN_WEIGHT}」の順位で、${far.length} 体の Tier が公式と合わず、段の境目のほぼ同じ値の入れ替わりでもない: ${far.slice(0, 5).map(label).join(' / ')}。src/lib/siteTier.ts の説明文と FAQ を直す`);
  } else if (miss.length > 0) {
    warn(C, `${n} 体中 ${n - miss.length} 体が一致。合わない ${miss.length} 体はどれも段の境目の隣どうしで、値の差が ${OFFICIAL_NEAR_TIE} 以下: ${miss.map(label).join(' / ')}（Tier表の説明文はこの体数を出す）`);
  } else {
    console.log(`  公式Tierの基準: ${n} 体すべてが「出現率 + BAN率 × ${OFFICIAL_BAN_WEIGHT}」の順位で再現できる（S${counts.S}・A${counts.A}・B${counts.B}・C${counts.C}）`);
  }
}

/* ---------- 34. 一覧の解説文の体数 ---------- */
// listNotes.ts の体数は、ListNotes がクライアント部品から読まれるためデータを import せず直書きしている。
// 新ヒーローの追加で「113体」のまま残っていた（2026-11-08 に117体へ直した）。データとずれたら止める。
{
  const C = '一覧の体数';
  const notes = fs.readFileSync(path.join(root, 'src/content/listNotes.ts'), 'utf8');
  const total = readJson('src/data/hok_heroes.json').length;
  const base = Object.keys(readJson('src/data/hero_base_stats.json')).length;
  const expect = [
    [/All (\d+) Honor of Kings Global heroes/, total, '英語の全体数'],
    [/全(\d+)体を6つのロールに分けて/, total, '日本語の全体数'],
    [/shown for the (\d+) heroes whose figures/, base, '英語の基本ステータスの体数'],
    [/For the remaining (\d+) the section is hidden/, total - base, '英語の残りの体数'],
    [/照合できた(\d+)体にだけ載せています/, base, '日本語の基本ステータスの体数'],
    [/残る(\d+)体は既定値で埋めず/, total - base, '日本語の残りの体数'],
  ];
  for (const [re, want, label] of expect) {
    const m = notes.match(re);
    if (!m) report(C, `src/content/listNotes.ts に${label}の文が見つからない。文を変えたらこの検査も直す`);
    else if (Number(m[1]) !== want) report(C, `src/content/listNotes.ts の${label}が ${m[1]}、データでは ${want}`);
  }
}

/* ---------- 35. パッチ一覧に過去の版の本文が無いか ---------- */
// 2026-11-14 に、/patches の一覧から過去の版の本文を外した（AdSense の片づけ A3）。
// 本文は版ページ（/patches/<日付>）だけに置き、一覧は1行ずつにする。版の切り替えと検索のために
// 本文は props（script の中）には残るので、script を除いた <main> の文字だけを見る。
// 書き出したHTMLを読むので、ビルドより古いときと無いとき（CI ではビルドの前に走る）は飛ばす。
// CI はビルドのあとにもう一度この監査を走らせている
{
  const C = 'パッチ一覧の過去の版';
  const metas = readJson('src/data/patch_meta.json');
  const patches = readJson('src/data/patches.json');
  const latest = [...metas].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at), 'en'))[0].version;
  // 本文の行から、比べる断片を作る。強調の ** と行頭の記号を外し、24字に切る。
  // 30字未満の行は拾わない。"What this change means" のような共通の小見出しが、ページの出典の文と重なるため
  const snippetsOf = (text) => String(text || '')
    .split('\n')
    .map((l) => l.replace(/\*\*/g, '').replace(/^\s*[・•]\s*/, '').replace(/\s+/g, ' ').trim())
    .filter((l) => l.length >= 30)
    .map((l) => l.slice(0, 24));
  const decode = (s) => s
    .replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
  const sources = ['src/components/patches/PatchTable.tsx', 'src/app/[locale]/patches/page.tsx', 'src/data/patches.json', 'src/data/patch_meta.json']
    .map((p) => fs.statSync(path.join(root, p)).mtimeMs);
  for (const [locale, field] of [['ja', 'description'], ['en', 'description_en']]) {
    // 前置き（NEXT_PUBLIC_BASE_PATH）付きのビルドは out/ に、無いビルド（手元・CI）は .next/server/app/ に書き出す。新しいほうを読む
    const file = [path.join(root, '.next/server/app', locale, 'patches.html'), path.join(root, 'out', locale, 'patches.html')]
      .filter((f) => fs.existsSync(f))
      .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0];
    const rel = file ? path.relative(root, file).split(path.sep).join('/') : `${locale}/patches.html`;
    if (!file) { warn(C, `${rel} の書き出しが無いので飛ばした（ビルドの後に npm run audit で見る）`); continue; }
    if (fs.statSync(file).mtimeMs < Math.max(...sources)) { warn(C, `${rel} がソースより古いので飛ばした（npm run build のあとに見る）`); continue; }
    const html = fs.readFileSync(file, 'utf8');
    const main = html.match(/<main[\s>][\s\S]*<\/main>/);
    if (!main) { report(C, `${rel} に <main> が見つからない`); continue; }
    const text = decode(main[0].replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');
    const latestSnips = patches.filter((p) => p.version === latest).flatMap((p) => snippetsOf(p[field]));
    const latestSet = new Set(latestSnips);
    // 検査が空振りしていないかの確かめ。最新版の本文は一覧に出ているはず
    const shown = latestSnips.filter((s) => text.includes(s)).length;
    if (latestSnips.length === 0 || shown === 0) {
      report(C, `${locale}: 最新版の本文が一覧の <main> に1つも見つからない（断片 ${latestSnips.length} 件）。検査の作りかページが壊れている`);
      continue;
    }
    const past = patches.filter((p) => p.version !== latest)
      .flatMap((p) => snippetsOf(p[field]).filter((s) => !latestSet.has(s)).map((s) => ({ s, id: p.id })));
    const hits = past.filter(({ s }) => text.includes(s));
    if (hits.length > 0) {
      report(C, `${locale}: /patches の一覧に過去の版の本文が ${hits.length} か所出ている（${hits.slice(0, 3).map((h) => `${h.id}「${h.s}」`).join(' / ')}）。本文は版ページだけに置く`);
    } else {
      console.log(`  パッチ一覧（${locale}）: 過去の版の断片 ${past.length} 件はどれも <main> に無い（最新版は ${shown}/${latestSnips.length} 件を確認）`);
    }
  }
}

/* ---------- 36. 書き直したヒーローの解説 ---------- */
// 2026-11-15 から、当サイトの解説（立ち回り・プレイスタイル・強み・弱点・コンボ・ビルド解説）を3回に分けて書き直している
// （ポータルの docs/REWRITE_PLAN_2026-11-15.md）。書き直した体は data_freshness.json の heroWriteups.updatedAt に載る。
// 2026-11-16 に全員を書き直し終えたので、対象は skills/ja.json の全ヒーロー。heroWriteups に日付が無い体も落とす
// （新しいヒーローを足したら、3節で書いて heroWriteups.updatedAt に日付を入れる）。
//   - 立ち回りは3節（earlyGame・midGame＝中盤以降・teamfight）。lateGame が残っていない
//   - 日本語の1つの欄（2文以上）の中で、敬体と常体・体言止めが混ざっていない（強み・弱点の箇条書きは句なので見ない）
//   - 誇張の語（「定石」を含む）が無い。1つの欄で同じ名詞止め＋「です」（〜相手です・〜状態です）が2回以上無い
//   - ビルド解説に「○○Gで立つ」とスキルの話が無い
//   - 立ち回りに、同じヒーローのスキル説明にある数値（%・秒・スタック・倍・G・ポイント・分、レベル指定）を写していない。
//     回数（1回・1発など）は見ない。役割の境目として残すレベルは WRITEUP_NUM_ALLOW に理由つきで足す
//   以下の4つは 2026-11-16 のポータルの照合（第1回の42体と MLBB の30体）で見つかった型
//   - 1つの欄で「ので、」が3回以上ない（短い文を理由と結果でつなぎ、前に無かった因果を作っていた）
//   - 同じページの別の欄に、ほぼ同じ文がない（3節にまとめたとき、同じ事実を立ち回りとコンボの両方に書いていた）。
//     3字の並びの重なりが8割以上の文を拾う。ここを通っても、言い方を変えた重複は残りうる
//   - ビルド解説のラベルに「吸収」がない（サイトの装備の効果文は「ライフスティール」。「吸収」はシールドに使う語）
//   - ビルド解説で、クールダウンのある装備の効果を「〜たびに」と書いていない（残響の杖・苦痛のマスクなどは毎回は起きない）
{
  const C = '書き直した解説';
  const df = readJson('src/data/data_freshness.json');
  const dates = df.heroWriteups?.updatedAt ?? {};
  const skJa = readJson('src/data/skills/ja.json');
  const ids = Object.keys(skJa);
  const skEn = readJson('src/data/skills/en.json');
  const { BUILD_NOTES } = await import(pathToFileURL(path.join(root, 'src/content/buildNotes.ts')).href);
  const today = siteToday();
  // 太公望はレベル15で役割が変わる（神力付与・天人モード）。その境目を言う「レベル15」は写しではない
  const WRITEUP_NUM_ALLOW = { '148': ['15'] };
  const POLITE = /(です|ます|ません|でした|ました|ましょう|でしょう|ください|ですね|ますね)$/;
  const HYPE = ['絶対', '鉄則', '正解', '一瞬で', '溶け', '溶かす', '消し飛', '確殺', '殲滅', '圧倒的', '最強', '理不尽', '屈指', '随一', '激減', '必ず', '確実に', '厳禁', '暴力', '半壊', '唯一無二', '滅法', '定石'];
  const NUM = /(?:Lv\.?|レベル)\s*(\d+(?:\.\d+)?)|(\d[\d,]*(?:\.\d+)?)\s*(%|％|秒|スタック|倍|G|ポイント|分)/g;
  // 効果文にクールダウン（CD○秒・Cooldown ○）が書かれている装備。名前の長い順に並べ、文を装備名で切る
  const ITEMS = readJson('src/data/hok_items.json');
  const CD_ITEMS = new Set(ITEMS.filter((x) => /CD\s*\d|Cooldown\s*\d/.test(JSON.stringify([x.passive, x.active]))).map((x) => x.name));
  const ITEM_RE = new RegExp('(' + ITEMS.map((x) => x.name).filter(Boolean).sort((a, b) => b.length - a.length)
    .map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')');
  const mixed = (s) => {
    const ss = String(s).split(/(?<=。)/).map((x) => x.trim()).filter((x) => x.endsWith('。') && x.length > 4);
    if (ss.length < 2) return false;
    const k = ss.map((x) => POLITE.test(x.slice(0, -1).replace(/[）」』\s]+$/g, '')));
    return k.some(Boolean) && !k.every(Boolean);
  };
  const skillNums = (S) => {
    const parts = [];
    for (const key of ['passive', 'skill1', 'skill2', 'skill3', 'skill4']) {
      const s = S[key]; if (!s) continue;
      for (const f of s.forms?.length ? [s, ...s.forms] : [s]) {
        parts.push(f.description ?? '', f.cooldown_text ?? '');
        for (const r of f.table?.rows ?? []) parts.push(r.values.join(' '));
      }
    }
    return new Set((parts.join(' ').match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((x) => x.replace(/,/g, '')));
  };
  const bad = [];
  for (const id of ids) {
    if (!dates[id]) bad.push(`${id}: data_freshness.json の heroWriteups.updatedAt に日付が無い（書き直していない体）`);
    else if (!/^\d{4}-\d{2}-\d{2}$/.test(dates[id]) || dates[id] > today) bad.push(`${id}: 日付 ${dates[id]} がおかしい`);
    const J = skJa[id], E = skEn[id];
    if (!J || !E) { bad.push(`${id}: skills に無い`); continue; }
    for (const [lang, S] of [['ja', J], ['en', E]]) {
      const st = S.strategy ?? {};
      if (st.lateGame) bad.push(`${id} ${lang}: lateGame が残っている（立ち回りは3節。画面は lateGame を出さない）`);
      for (const k of ['earlyGame', 'midGame', 'teamfight']) if (!st[k]) bad.push(`${id} ${lang}: strategy.${k} が無い`);
    }
    const fields = [
      ['playstyle.style', J.playstyle?.style], ['playstyle.suited', J.playstyle?.suited],
      ...['earlyGame', 'midGame', 'teamfight'].map((k) => [`strategy.${k}`, J.strategy?.[k]]),
      ...(J.strategy?.combos ?? []).map((c, i) => [`combos[${i}]`, c.description]),
      ...(BUILD_NOTES[id] ?? []).map((b, i) => [`buildNotes[${i}]`, b.ja.text]),
    ];
    for (const [label, text] of fields) {
      if (!text) continue;
      if (mixed(text)) bad.push(`${id} ${label}: 敬体と常体が混ざっている`);
      // 体言止めを敬体にそろえるとき、名詞＋「です」の同じ締め方が並びやすい（2026-11-15、MLBB の照合で見つかった型）
      const ends = {};
      for (const m of String(text).matchAll(/(仕組み|相手|技|形|状態|好機|役目|役割|場面|ところ|時間|もの|手段|動き|仕事|ヒーロー|装備|型|場所|位置|札)です。/g)) ends[m[1]] = (ends[m[1]] ?? 0) + 1;
      for (const [n, c] of Object.entries(ends)) if (c >= 2) bad.push(`${id} ${label}: 「〜${n}です」で締める文が${c}回`);
      const node = (String(text).match(/ので、/g) ?? []).length;
      if (node >= 3) bad.push(`${id} ${label}: 「ので、」が${node}回（因果でつなぐのは前の文にも因果があったときだけ。1つの欄で2回まで）`);
    }
    // 同じページの別の欄にほぼ同じ文がないか（ビルド解説はスペルの言い方が似るので外す）
    {
      const tri = (s) => { const t = s.replace(/[、。・（）「」\s]/g, ''); const g = new Set(); for (let i = 0; i + 3 <= t.length; i++) g.add(t.slice(i, i + 3)); return g; };
      const ss = fields.filter(([l]) => !l.startsWith('buildNotes'))
        .flatMap(([l, t]) => String(t ?? '').split(/(?<=。)/).map((s) => s.trim()).filter((s) => s.length >= 15).map((s) => [l, s, tri(s)]));
      for (let i = 0; i < ss.length; i++) for (let j = i + 1; j < ss.length; j++) {
        if (ss[i][0] === ss[j][0]) continue;
        const [a, b] = [ss[i][2], ss[j][2]];
        let c = 0; for (const x of a) if (b.has(x)) c++;
        if (c / Math.min(a.size, b.size) >= 0.8) bad.push(`${id}: ${ss[i][0]} と ${ss[j][0]} にほぼ同じ文「${ss[i][1].slice(0, 30)}…」`);
      }
    }
    for (const [i, b] of (BUILD_NOTES[id] ?? []).entries()) {
      if (/吸収/.test(b.ja.label)) bad.push(`${id} buildNotes[${i}].label: 「吸収」（ライフスティールのこと。サイトの用語にそろえる）`);
      for (const s of b.ja.text.split(/(?<=。)/)) {
        const parts = s.split(ITEM_RE);
        for (let k = 1; k < parts.length; k += 2) {
          if (CD_ITEMS.has(parts[k]) && /たびに/.test(parts[k + 1] ?? '')) bad.push(`${id} buildNotes[${i}]: クールダウンのある${parts[k]}を「たびに」と書いている`);
        }
      }
    }
    // スキル名の中の語は数えない（イージスの「絶対防御」が「絶対」に当たる）
    const names = ['passive', 'skill1', 'skill2', 'skill3', 'skill4']
      .flatMap((k) => (J[k] ? [J[k].name, ...(J[k].forms ?? []).map((f) => f.name)] : []))
      .filter((n) => n && n.length >= 2);
    const all = names.reduce(
      (x, n) => x.split(n).join('＿'),
      [...fields.map(([, t]) => t), ...(J.strengths ?? []), ...(J.weaknesses ?? []), ...(BUILD_NOTES[id] ?? []).flatMap((b) => [b.ja.label, b.ja.when])].join('\n'),
    );
    for (const w of HYPE) if (all.includes(w)) bad.push(`${id}: 誇張の語「${w}」`);
    for (const b of BUILD_NOTES[id] ?? []) {
      if (/G(?:で|までに)立/.test(b.ja.text)) bad.push(`${id} buildNotes: 「○○Gで立つ」`);
      if (/スキル\s*[1-4]|奥義/.test(b.ja.text + b.ja.when)) bad.push(`${id} buildNotes: スキルの話（ビルド解説はスキルに触れない）`);
    }
    const nums = skillNums(J);
    const allow = WRITEUP_NUM_ALLOW[id] ?? [];
    for (const k of ['earlyGame', 'midGame', 'teamfight']) {
      for (const m of String(J.strategy?.[k] ?? '').matchAll(NUM)) {
        const v = (m[1] ?? m[2]).replace(/,/g, '');
        if (nums.has(v) && !allow.includes(v)) bad.push(`${id} strategy.${k}: スキル説明の数値「${m[0]}」を写している`);
      }
    }
  }
  // 書き出しの型（2026-11-18、ポータルの第2回の照合 #24）。書き直しで、序盤が「ミッドレーンの○○は、」、
  // 集団戦が「集団戦では、」で始まる形が全体の8割にそろっていた。見出しが「序盤の立ち回り」「集団戦の立ち回り」なので
  // 繰り返しにもなる。型の語で始めないことと、同じ書き出し（日本語は最初の5字、英語は12字）が7体以上に並ばないことを見る
  // 中盤以降（見出しは「中盤以降の立ち回り」）も同じ。「中盤以降は」「レーンを離れてからは」で始まる形が39体にそろっていた（2026-11-18 に足した）
  const OPEN_JA = { earlyGame: /^(ミッドレーン|クラッシュレーン|ファームレーン|ジャングル|ローム)(の|を回る|で)/, midGame: /^(中盤|レーンを離れ)/, teamfight: /^集団戦/ };
  const OPEN_EN = { earlyGame: /^(In (the )?(mid|clash|farm) lane|In the jungle|As a roamer)/i, midGame: /^(From the mid|In the mid game|After leaving (the )?lane)/i, teamfight: /^In teamfights/i };
  const OPEN_MAX = 6;
  for (const k of ['earlyGame', 'midGame', 'teamfight']) {
    const heads = new Map();
    for (const id of ids) {
      const ja = String(skJa[id]?.strategy?.[k] ?? ''), en = String(skEn[id]?.strategy?.[k] ?? '');
      if (OPEN_JA[k].test(ja)) bad.push(`${id} ja strategy.${k}: 書き出しが型どおり（「${ja.slice(0, 12)}…」）。レーン名＋名前・「中盤以降」・「集団戦」で始めない`);
      // 立ち回りに「○月○日の調整で〜」を書かない（2026-11-18、ポータルの第3回の照合の決まり）。年が無く次の調整で古くなり、
      // 読み手の動きも変わらない。調整の中身はヒーロー詳細のパッチ履歴の欄に任せる
      if (/\d+月\d+日(の|に)/.test(ja)) bad.push(`${id} ja strategy.${k}: 「○月○日の調整」の文がある。パッチ履歴の欄に任せる`);
      if (/(January|February|March|April|May|June|July|August|September|October|November|December) \d+|\d+ (January|February|March|April|May|June|July|August|September|October|November|December)/.test(en)) bad.push(`${id} en strategy.${k}: 日付入りの調整の文がある`);
      if (OPEN_EN[k].test(en)) bad.push(`${id} en strategy.${k}: 書き出しが型どおり（"${en.slice(0, 20)}…"）`);
      for (const h of [`ja:${ja.slice(0, 5)}`, `en:${en.slice(0, 12)}`]) heads.set(h, [...(heads.get(h) ?? []), id]);
    }
    for (const [h, list] of heads) {
      if (list.length > OPEN_MAX) bad.push(`strategy.${k} の書き出し「${h.slice(3)}」が ${list.length} 体に並ぶ（上限 ${OPEN_MAX}）: ${list.slice(0, 8).join(' ')}`);
    }
  }
  if (bad.length) report(C, `${bad.length} 件:\n      ` + bad.slice(0, 15).join('\n      '));
  else console.log(`  書き直した解説: ${ids.length} 体（文体の混在・誇張・Gで立つ・数値の写し・lateGame・ので、の重ね・同じ文の重複・吸収・CD装備のたびに・書き出しの型・日付入りの調整の文 は 0 件）`);
}

/* ---------- 37. 最新版の版ページを書き出していないか ---------- */
// 2026-11-18（ポータルの案C）。最新版の本文は一覧（/patches）に全文で載るので、最新版の版ページを書き出すと
// 同じ本文のページが2つになる。canonical やサイトマップで外しても、広告のクローラーは URL を読むので重複が残る。
// 最新版は patch_meta.json のいちばん新しい日付で、src/lib/patchLinks.ts だけが決める。ここでは次を見る。
//   - 版ページの書き出し（generateStaticParams）とサイトマップが PAST_PATCH_DATES を使い、_redirects が LATEST_PATCH_DATE を使う
//   - 版ページへのリンクを `/patches/${...}` で直に組み立てていない（patchPageHref を通す）。許すのは上の3つと patchLinks.ts
//   - 文字列で最新版の版ページ（/patches/<最新の日付>）を指していない（更新履歴の path など）
//   - ビルドの後なら、最新版の版ページの HTML が無く、1つ前の版の HTML がある
{
  const C = '最新版の版ページ';
  const metas = readJson('src/data/patch_meta.json');
  const dates = [...new Set(metas.map((m) => String(m.created_at).slice(0, 10)))].sort();
  const latest = dates.at(-1), prev = dates.at(-2);
  const bad = [];
  const need = [
    ['src/app/[locale]/patches/[date]/page.tsx', 'PAST_PATCH_DATES'],
    ['src/app/sitemap.ts', 'PAST_PATCH_DATES'],
    ['src/app/%5Fredirects/route.ts', 'LATEST_PATCH_DATE'],
    // フィードの entry の link（2026-11-18 に、ここだけ最新版の版ページを指していたのを見つけた）
    ['src/app/feed.xml/route.ts', 'patchPageHref'],
  ];
  for (const [f, word] of need) {
    if (!fs.readFileSync(path.join(root, f), 'utf8').includes(word)) bad.push(`${f} が ${word} を使っていない（src/lib/patchLinks.ts を通す）`);
  }
  const allow = new Set(['src/lib/patchLinks.ts', ...need.map(([f]) => f)]);
  const files = (function walk(dir, out) {
    for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const r = dir + '/' + e.name;
      if (e.isDirectory()) walk(r, out);
      else if (/\.(tsx?|mjs)$/.test(e.name)) out.push(r);
    }
    return out;
  })('src', []);
  for (const f of files) {
    const c = fs.readFileSync(path.join(root, f), 'utf8');
    if (!allow.has(f) && /`[^`\n]*\/patches\/\$\{/.test(c)) bad.push(`${f} が版ページの URL を直に組み立てている（patchPageHref を通す）`);
    if (latest && c.includes(`/patches/${latest}`) && f !== 'src/lib/patchLinks.ts') bad.push(`${f} が最新版の版ページ /patches/${latest} を指している（書き出さないので /patches にする）`);
  }
  // ビルドの後なら、書き出した結果も見る（前置き付きは out/、無いものは .next/server/app/）。
  // 検査35と同じく新しいほうだけを読み、src/lib/patchLinks.ts より古い書き出しは飛ばす
  const fresh = ['.next/server/app', 'out']
    .filter((b) => fs.existsSync(path.join(root, b, 'ja', 'patches.html')))
    .sort((a, b) => fs.statSync(path.join(root, b, 'ja', 'patches.html')).mtimeMs - fs.statSync(path.join(root, a, 'ja', 'patches.html')).mtimeMs)
    .slice(0, 1)
    .filter((b) => fs.statSync(path.join(root, b, 'ja', 'patches.html')).mtimeMs >= fs.statSync(path.join(root, 'src/lib/patchLinks.ts')).mtimeMs);
  for (const base of fresh) {
    const dir = path.join(root, base, 'ja', 'patches');
    if (!fs.existsSync(dir) || !latest) continue;
    if (fs.existsSync(path.join(dir, `${latest}.html`))) bad.push(`${base}/ja/patches/${latest}.html が書き出されている（最新版の版ページは作らない）`);
    if (prev && !fs.existsSync(path.join(dir, `${prev}.html`))) bad.push(`${base}/ja/patches/${prev}.html が無い（1つ前の版の版ページは書き出す）`);
  }
  if (bad.length) report(C, bad.join('\n      '));
  else console.log(`  最新版の版ページ: ${latest} は書き出さず、リンクは /patches へ（1つ前の ${prev} は版ページあり）`);
}

/* ---------- 38. 読者に見える文の「生成 AI」 ---------- */
// 2026-11-18 の運営者の判断で、about の「このサイトの作り方」から生成 AI の記述を外した。AI の利用の開示は義務ではなく、
// 載せるかどうかは運営者が決める。書き戻しを止めるため、読者に見える文に「生成 AI」「generative AI」があれば落とす。
// リポジトリの中の記録（AGENTS.md・コードのコメント）は対象にしない。
//   - messages/*.json と src/content/*.ts の文字列（コメントは除く）
//   - ビルドの後なら、書き出した HTML の見える文字（script・style を除く）。新しいほうの書き出しだけを見る
{
  const C = '生成 AI の語';
  const RE = /生成\s*AI|generative\s+AI/i;
  const bad = [];
  for (const f of fs.readdirSync(path.join(root, 'messages')).filter((x) => x.endsWith('.json'))) {
    const t = fs.readFileSync(path.join(root, 'messages', f), 'utf8');
    if (RE.test(t)) bad.push(`messages/${f}`);
  }
  for (const f of fs.readdirSync(path.join(root, 'src/content')).filter((x) => /\.tsx?$/.test(x))) {
    const t = fs.readFileSync(path.join(root, 'src/content', f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    if (RE.test(t)) bad.push(`src/content/${f}`);
  }
  const base = ['.next/server/app', 'out']
    .filter((b) => fs.existsSync(path.join(root, b, 'ja', 'about.html')))
    .sort((a, b) => fs.statSync(path.join(root, b, 'ja', 'about.html')).mtimeMs - fs.statSync(path.join(root, a, 'ja', 'about.html')).mtimeMs)[0];
  let pages = 0;
  if (base) {
    (function walk(dir) {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p);
        else if (e.name.endsWith('.html')) {
          pages++;
          const text = fs.readFileSync(p, 'utf8').replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ');
          if (RE.test(text)) bad.push(path.relative(root, p).split(path.sep).join('/'));
        }
      }
    })(path.join(root, base));
  }
  if (bad.length) report(C, `読者に見える文に「生成 AI」「generative AI」がある（運営者の判断で載せない）: ${bad.slice(0, 8).join(' / ')}`);
  else console.log(`  生成 AI の語: messages・src/content${base ? `・書き出した HTML ${pages} 枚` : '（HTML はビルドの後に見る）'}に無い`);
}

/* ---------- 39. Tier 表の表より上にパッチの注記が出ていないか ---------- */
// 2026-11-18 の運営者の判断。「統計は調整前」の注記を表の上から表の下の1行へ移した。表より上に出すと、
// スマホで表が1画面目から下がり（検索が落ちる）、サイトに不利に読める注記を表の上に置かない決まりにも反する。
// 書き出した Tier 表（総合とレーン別、日英）で、最初のヒーローのマス（/heroes/<slug> へのリンク）より前の
// 見える文に「前の統計です」「predate」が無いこと、調整前の体があるときは表の下に1行で出ていることを見る。
// ビルドの後だけ見る（新しいほうの書き出し）
{
  const C = 'Tier 表の上の注記';
  const df = readJson('src/data/data_freshness.json');
  const hasBasis = (df.campStats.patchBasisHeroIds ?? []).length > 0;
  const base = ['.next/server/app', 'out']
    .filter((b) => fs.existsSync(path.join(root, b, 'ja', 'tier-list.html')))
    .sort((a, b) => fs.statSync(path.join(root, b, 'ja', 'tier-list.html')).mtimeMs - fs.statSync(path.join(root, a, 'ja', 'tier-list.html')).mtimeMs)[0];
  if (!base) warn(C, 'Tier 表の書き出しが無いので飛ばした（ビルドの後に npm run audit で見る）');
  else {
    const bad = [];
    let n = 0;
    for (const locale of ['ja', 'en']) {
      const dir = path.join(root, base, locale);
      const files = ['tier-list.html', ...fs.readdirSync(path.join(dir, 'tier-list')).filter((f) => f.endsWith('.html')).map((f) => `tier-list/${f}`)];
      for (const f of files) {
        // ヘッダーやナビにもヒーローへのリンクがあるので、<main> の中の最初のマスで区切る
        const raw = fs.readFileSync(path.join(dir, f), 'utf8').replace(/<script[\s\S]*?<\/script>/g, ' ');
        const mainAt = raw.search(/<main[\s>]/);
        const html = mainAt >= 0 ? raw.slice(mainAt) : '';
        const first = html.search(/href="[^"]*\/heroes\/[a-z0-9-]+"/);
        if (first < 0) { bad.push(`${locale}/${f}: ヒーローのマスが見つからない（検査の作りかページが壊れている）`); continue; }
        n++;
        const above = html.slice(0, first).replace(/<[^>]+>/g, ' ');
        const below = html.slice(first).replace(/<[^>]+>/g, ' ');
        if (/前の統計です|predate/i.test(above)) bad.push(`${locale}/${f}: 表より上に「調整前の統計」の注記がある（表の下の1行に置く）`);
        if (hasBasis && !/前の統計です|predate/i.test(below)) bad.push(`${locale}/${f}: 調整前の体があるのに、表の下に注記が無い`);
      }
    }
    if (bad.length) report(C, bad.join('\n      '));
    else console.log(`  Tier 表の上の注記: ${n} ページとも、表より上に「調整前の統計」の注記は無い${hasBasis ? '（表の下に1行あり）' : ''}`);
  }
}

/* ---------- 結果 ---------- */
if (warnings.length) {
  console.log(`⚠ 既知の未解決 ${warnings.length} 件（CIは止めない）`);
  warnings.forEach((w) => console.log('  ' + w));
}
if (problems.length === 0) {
  console.log('✓ 監査OK: 新たな問題は見つかりませんでした');
  process.exit(0);
} else {
  console.error(`✗ 監査NG: ${problems.length} 件の問題`);
  problems.forEach((p) => console.error('  ' + p));
  process.exit(1);
}
