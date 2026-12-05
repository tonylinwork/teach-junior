#!/usr/bin/env node
// audit_check — 題庫校對檢查腳本（三站共用同一份，站別自動判斷）
// 規格：D:\Secretary\docs\bank_audit\SPEC.md
//
// 用法（在站的根目錄；高中站在 TeachAssistant/client）：
//   node scripts/audit_check.mjs                       # 檢查全部章節
//   node scripts/audit_check.mjs g1a_ch1_1 g1a_ch1_2   # 只查指定章（檔名可省 .json）
//   node scripts/audit_check.mjs --group b             # 只查 SPEC 分組 b（讀 scripts/audit_groups.json）
//   node scripts/audit_check.mjs --no-warn             # 只印 ERROR
//   node scripts/audit_check.mjs --base main           # 結構比對的基準分支（預設 master，沒有就 main）
//
// ERROR（一定要修到 0）：JSON 壞、控制字元、題型不允許、id/number 錯、答案格式錯、
//   答案字母不在選項內、$ 不成對、KaTeX 渲染失敗、圖片檔不存在、跟 master 比題數/題型/id 變了。
// WARN（逐條看，確認沒問題可以留）：自言自語關鍵詞、解析跟答案疑似不一致、選項數不對、
//   選項重複、\sqrt{2x} 疑似漏大括號、簡體字、SVG 缺 viewBox、每章題數不是標準結構。
// 結束碼：有 ERROR 回 1，否則 0。

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import katex from 'katex';

console.warn = () => {}; // KaTeX 的 "No character metrics" 雜訊
const scriptDir =path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, '..');
const dataDir = path.join(root, 'src', 'data');
const publicDir = path.join(root, 'public');

// ---------- 站別 ----------
const isHigh = fs.existsSync(path.join(dataDir, 'math1_ch1_easy.json'));
const isElem = !isHigh && fs.existsSync(path.join(dataDir, 'g4a_ch1_1.json'));
const site = isHigh ? 'high' : isElem ? 'elementary' : 'junior';

const ALLOWED = {
  junior: new Set(['true_false', 'single_choice', 'multi_choice']),
  elementary: new Set(['true_false', 'single_choice']),
  high: new Set(['true_false', 'single_choice', 'multi_choice', 'fill_in']), // fill_in 只准原本就有的（math2_ch3_medium），靠 master 比對擋新增
};

// ---------- 參數 ----------
const argv = process.argv.slice(2);
let showWarn = true;
let base = null; // 預設：有 master 用 master，否則 main
let group = null;
const only = [];
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--no-warn') showWarn = false;
  else if (a === '--base') base = argv[++i];
  else if (a === '--group') group = argv[++i];
  else only.push(a.replace(/\.json$/, '').replace(/^.*[\\/]/, ''));
}

if (!base) {
  base = 'main';
  try { execSync('git rev-parse --verify --quiet master', { cwd: root, stdio: 'ignore' }); base = 'master'; } catch { /* 沒 master */ }
}

let files = fs.readdirSync(dataDir)
  .filter((n) => n.endsWith('.json') && n !== 'chapters.json' && n !== 'summaryData.json')
  .map((n) => n.replace(/\.json$/, ''))
  .sort();
if (group) {
  const gfile = path.join(scriptDir, 'audit_groups.json');
  const groups = JSON.parse(fs.readFileSync(gfile, 'utf8'));
  if (!groups[group]) { console.error(`audit_groups.json 沒有組 ${group}`); process.exit(2); }
  const set = new Set(groups[group]);
  files = files.filter((f) => set.has(f));
}
if (only.length) {
  const set = new Set(only);
  files = files.filter((f) => set.has(f));
  for (const o of only) if (!fs.existsSync(path.join(dataDir, o + '.json'))) console.log(`ERROR ${o}: 找不到檔案`);
}

// ---------- 工具 ----------
const out = { error: 0, warn: 0 };
const report = (level, file, qid, msg) => {
  if (level === 'WARN') { out.warn++; if (!showWarn) return; } else out.error++;
  console.log(`${level.padEnd(5)} ${file}${qid ? ' ' + qid : ''}: ${msg}`);
};
const decode = (s) => s
  .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#(\d+);/g, (_, d) => String.fromCharCode(+d))
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
  .replace(/&amp;/g, '&');
const TAG = /<\/?[a-zA-Z!][^>]*>/g;
const stripTags = (s) => decode(String(s ?? '').replace(TAG, '')).trim();
// 跟 MathRenderer 一樣：HTML 拆成 text node，每段各自找 $..$（跨 HTML 標籤的 $ 不會配對）
const textNodes = (html) => String(html ?? '')
  .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
  .split(/<\/?[a-zA-Z!][^>]*>/)
  .map(decode);
const mathRe = isHigh
  ? /\$\$([\s\S]*?)\$\$|\$([\s\S]*?)\$/g
  : /\$\$([\s\S]*?)\$\$|\\\[([\s\S]*?)\\\]|\$([\s\S]*?)\$|\\\(([\s\S]*?)\\\)/g;

const SELF_TALK = /(等等|等一下|讓我(們)?(來)?(重新|再|想|算|檢查|驗算)|我們再(算|檢查|看)|重新(計算|檢查|思考|驗算)|再算一次|再檢查|檢查一下|驗算一下|不對，|不對,|嗯|Hmm|hmm|Wait|wait|Let me|let me|Actually|actually|題目(可能)?有誤|題目(似乎|好像)|出題(者)?(可能)?(有誤|錯誤)|題目設定(有|可能)|假設題目|若題目改|如果題目是|修正為|更正為|更正：|修正：|抱歉|其實.{0,12}(一樣|相同|也對|也正確)|答案(應該)?是.{0,10}還是|無正確選項|沒有正確(答案|選項)|選項(有|都)(誤|錯)|兩個(選項|答案)都(對|正確)|\?\?|？？)/;
const SIMPLIFIED = /[们这为没题么说时个过对还发经将从问应实东车门开关见边进让认]/;

const katexErr = (math, display) => {
  let m = math.trim();
  if (!display && /\\frac|\\sqrt|\\sum/.test(m)) m = '\\displaystyle ' + m;
  try { katex.renderToString(m, { displayMode: display, throwOnError: true, trust: true, strict: 'ignore' }); return null; }
  catch (e) { return String(e.message || e).replace(/^KaTeX parse error: /, '').slice(0, 160); }
};

const checkHtmlField = (file, qid, field, html) => {
  const s = String(html ?? '');
  // 控制字元（JSON 裡單反斜線 \t \f \b \r 被吃掉）
  const ctrl = s.match(/[\x00-\x08\x0b\x0c\x0d\x0e-\x1f]/g);
  if (ctrl) report('ERROR', file, qid, `${field} 有控制字元 ${[...new Set(ctrl)].map((c) => 'chr' + c.charCodeAt(0)).join(',')}（LaTeX 反斜線沒雙寫，例 \\frac→換頁+rac）`);
  if (/\t/.test(s)) report('WARN', file, qid, `${field} 有 Tab 字元（多半是 \\times/\\theta/\\tan 漏 escape）`);
  for (const node of textNodes(s)) {
    const re = new RegExp(mathRe.source, 'g');
    let m; let rest = node; let last = 0;
    const pieces = [];
    while ((m = re.exec(node)) !== null) {
      pieces.push(node.slice(last, m.index));
      last = re.lastIndex;
      const display = m[1] !== undefined || (!isHigh && m[2] !== undefined);
      const body = isHigh ? (m[1] ?? m[2]) : (m[1] ?? m[2] ?? m[3] ?? m[4]);
      if (!body || !body.trim()) continue;
      const err = katexErr(body, display);
      if (err) report('ERROR', file, qid, `${field} KaTeX 失敗：${err} ｜ ${body.trim().slice(0, 80)}`);
      if (/\\sqrt\{\d+[a-zA-Z]/.test(body)) report('WARN', file, qid, `${field} \\sqrt{數字+字母} 確認是「根號整個」還是 \\sqrt{n}\\,x：${body.match(/\\sqrt\{[^}]*\}/)[0]}`);
      if (/_\{[^}]*\}_\{/.test(body)) report('WARN', file, qid, `${field} 連續下標（像 a_{n}_{+}_{1}），應為 a_{n+1}`);
    }
    pieces.push(node.slice(last));
    rest = pieces.join('');
    if (/(?<!\\)\$/.test(rest)) report('ERROR', file, qid, `${field} 有落單的 $（$ 不成對，或公式被 HTML 標籤切斷）：…${rest.slice(Math.max(0, rest.search(/(?<!\\)\$/) - 20), rest.search(/(?<!\\)\$/) + 20)}…`);
  }
  const plain = stripTags(s.replace(/<svg[\s\S]*?<\/svg>/gi, ''));
  const st = plain.match(SELF_TALK);
  if (st) report('WARN', file, qid, `${field} 疑似自言自語「${st[0]}」：…${plain.slice(Math.max(0, st.index - 25), st.index + 30)}…`);
  const sp = plain.replace(/\$[^$]*\$/g, '').match(SIMPLIFIED);
  if (sp) report('WARN', file, qid, `${field} 疑似簡體字「${sp[0]}」`);
  // 圖片
  for (const im of s.matchAll(/<img[^>]*src=["']([^"']+)["']/gi)) {
    const src = im[1];
    if (/^(https?:|data:)/.test(src)) { if (/^https?:/.test(src)) report('WARN', file, qid, `${field} 外部圖片 ${src}`); continue; }
    const p = path.join(publicDir, decodeURI(src).replace(/^\//, ''));
    if (!fs.existsSync(p)) report('ERROR', file, qid, `${field} 圖片不存在 ${src}`);
  }
  // SVG
  for (const sv of s.matchAll(/<svg\b([^>]*)>/gi)) {
    const attrs = sv[1];
    if (!/viewBox=/.test(attrs)) report('WARN', file, qid, `${field} <svg> 缺 viewBox（手機縮放會壞）`);
    const w = attrs.match(/\bwidth=["']?(\d+)/);
    if (w && +w[1] > 360 && !/max-width/.test(attrs)) report('WARN', file, qid, `${field} <svg> width=${w[1]} 超過手機寬度，改 width="100%" style="max-width:…"`);
  }
  const opens = (s.match(/<svg\b/gi) || []).length, closes = (s.match(/<\/svg>/gi) || []).length;
  if (opens !== closes) report('ERROR', file, qid, `${field} <svg> 開關標籤數不符 ${opens}/${closes}`);
};

const optionLetters = (content) => {
  const s = String(content ?? '');
  const L = new Set();
  for (const m of s.matchAll(/<p>\s*([A-G])[.．]/g)) L.add(m[1]);
  // 同一個 <p> 裡橫排「A. …　B. …」
  if (L.has('A')) for (const m of s.matchAll(/[\s　]([B-G])[.．]\s/g)) L.add(m[1]);
  for (const m of s.matchAll(/[(（]([A-G])[)）]/g)) L.add(m[1]);
  return L;
};
const optionTexts = (content) => [...String(content ?? '').matchAll(/<p>\s*([A-G])[.．]\s*([\s\S]*?)<\/p>/g)]
  .map((m) => ({ letter: m[1], text: stripTags(m[2]) }));

const gitShow = (rel) => {
  try {
    const top = execSync('git rev-parse --show-toplevel', { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    const relTop = path.relative(top, path.join(root, rel)).split(path.sep).join('/');
    return execSync(`git show ${base}:${relTop}`, { cwd: root, stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 << 20 }).toString();
  } catch { return null; }
};
const shape = (quiz) => (quiz.sections || []).map((s) => `${s.type}:` + (s.questions || []).map((q) => `${q.id}#${q.number}`).join(',')).join('|');

// ---------- chapters.json ----------
const chaptersPath = path.join(dataDir, 'chapters.json');
try {
  const ch = JSON.parse(fs.readFileSync(chaptersPath, 'utf8'));
  const ids = new Set((Array.isArray(ch) ? ch : []).map((c) => c.id));
  if (!only.length && !group) {
    for (const f of files) if (!ids.has(f)) report(isHigh ? 'WARN' : 'ERROR', 'chapters.json', null, `沒列到 ${f}`);
    for (const id of ids) if (!files.includes(id)) report('ERROR', 'chapters.json', null, `列了不存在的 ${id}.json`);
  }
} catch (e) { report('ERROR', 'chapters.json', null, `JSON 壞掉：${e.message}`); }

// ---------- 每章 ----------
let qTotal = 0;
for (const file of files) {
  const rel = `src/data/${file}.json`;
  let raw, quiz;
  try { raw = fs.readFileSync(path.join(dataDir, file + '.json'), 'utf8'); quiz = JSON.parse(raw); }
  catch (e) { report('ERROR', file, null, `JSON 解析失敗：${e.message}`); continue; }
  if (!quiz.title) report('ERROR', file, null, '缺 title');
  if (quiz.summary) checkHtmlField(file, null, 'summary', quiz.summary);
  if (Array.isArray(quiz.warmup)) quiz.warmup.forEach((w, i) => checkHtmlField(file, `warmup${i}`, 'warmup', typeof w === 'string' ? w : JSON.stringify(w)));
  if (!Array.isArray(quiz.sections)) { report('ERROR', file, null, 'sections 不是陣列'); continue; }

  // 跟 master 比結構
  const baseRaw = gitShow(rel);
  if (baseRaw) {
    try {
      const b = JSON.parse(baseRaw);
      if (shape(b) !== shape(quiz)) report('ERROR', file, null, `題目結構（section 題型／題數／id／number）跟 ${base} 不同——校對不准增刪題、不准換題型`);
    } catch { /* master 本來就壞，略過 */ }
  }

  const isExam = /^exam_/.test(file);
  const allowed = isExam ? new Set(['single_choice', 'fill_in']) : ALLOWED[site];
  const counts = {};
  const seenIds = new Set();
  const numbers = [];

  for (const sec of quiz.sections) {
    if (!allowed.has(sec.type)) report('ERROR', file, null, `題型 ${sec.type} 本站不允許`);
    if (!Array.isArray(sec.questions)) { report('ERROR', file, null, `section ${sec.type} 缺 questions`); continue; }
    for (const q of sec.questions) {
      qTotal++;
      const qid = q.id ?? `(#${q.number})`;
      const type = q.type ?? sec.type;
      counts[type] = (counts[type] || 0) + 1;
      if (q.type && q.type !== sec.type) report('ERROR', file, qid, `type ${q.type} 跟所在 section ${sec.type} 不符`);
      if (seenIds.has(q.id)) report('ERROR', file, qid, 'id 重複');
      seenIds.add(q.id);
      numbers.push(q.number);
      if (isExam) { if (!new RegExp(`^${file}_[qn]\\d+$`).test(q.id)) report('ERROR', file, qid, `id 應為 ${file}_q<n> 或 ${file}_n<n>`); }
      else if (!isHigh && q.id !== `${file}_q${q.number}`) report('ERROR', file, qid, `id 應為 ${file}_q${q.number}`);
      if (isHigh && q.id !== `${sec.type}_${q.number}`) report('WARN', file, qid, `id 慣例是 ${sec.type}_${q.number}`);
      if (!stripTags(q.content) && !/<img|<svg/.test(q.content || '')) report('ERROR', file, qid, 'content 是空的');
      if (!stripTags(q.explanation) && !/<img|<svg/.test(q.explanation || '')) report('WARN', file, qid, 'explanation 是空的');

      checkHtmlField(file, qid, 'content', q.content);
      checkHtmlField(file, qid, 'explanation', q.explanation);

      const ans = stripTags(q.answer);
      const expl = stripTags(String(q.explanation ?? '').replace(/<svg[\s\S]*?<\/svg>/gi, ''));
      const opts = optionLetters(q.content);
      if (type === 'true_false') {
        if (ans !== '○' && ans !== '╳') report('ERROR', file, qid, `是非答案必須是 ○ 或 ╳，現在是「${ans}」`);
        const head = expl.slice(0, 8);
        if (ans === '○' && /^(錯誤|不正確|╳|×|✗|錯|不對)/.test(head)) report('WARN', file, qid, `答案 ○ 但解析開頭說「${head}」`);
        if (ans === '╳' && /^(正確|○|對)/.test(head)) report('WARN', file, qid, `答案 ╳ 但解析開頭說「${head}」`);
      } else if (type === 'single_choice') {
        if (!/^[A-E]$/.test(ans)) report('ERROR', file, qid, `單選答案必須是一個字母 A–E，現在是「${ans}」`);
        else if (opts.size && !opts.has(ans)) report('ERROR', file, qid, `答案 ${ans} 不在選項 ${[...opts].join('')} 裡`);
        const want = isHigh ? null : 4;
        if (want && opts.size !== want) report('WARN', file, qid, `單選選項數 ${opts.size}，標準是 ${want}（A–D）`);
        const m = expl.match(/(?:答案|故選|所以選|應選|選)\s*[:：為是]?\s*[(（]?([A-E])[)）]?\s*[。.]?\s*$/);
        if (m && /^[A-E]$/.test(ans) && m[1] !== ans) report('WARN', file, qid, `答案 ${ans}，解析結尾說 ${m[1]}`);
      } else if (type === 'multi_choice') {
        if (!/^[A-E]+$/.test(ans)) report('ERROR', file, qid, `多選答案必須是 A–E 字母串、不加逗號空白（如 "ACE"），現在是「${ans}」`);
        else {
          if ([...ans].sort().join('') !== ans || new Set(ans).size !== ans.length) report('ERROR', file, qid, `多選答案要遞增、不重複，現在是 ${ans}`);
          for (const c of ans) if (opts.size && !opts.has(c)) report('ERROR', file, qid, `答案字母 ${c} 不在選項 ${[...opts].join('')} 裡`);
        }
        if (!isHigh && opts.size !== 5) report('WARN', file, qid, `多選選項數 ${opts.size}，標準是 5（A–E）`);
        // 解析逐項標 ○/╳ 的，比對答案
        const marks = {};
        for (const m of String(q.explanation ?? '').replace(/<[^>]*>/g, ' ').matchAll(/[(（]?([A-E])[)）]?\s*[：:]?\s*(○|╳|×|✗|✓)/g)) {
          if (!(m[1] in marks)) marks[m[1]] = m[2] === '○' || m[2] === '✓';
        }
        const markedLetters = Object.keys(marks);
        if (markedLetters.length >= 3 && /^[A-E,]+$/.test(ans)) {
          const fromExpl = markedLetters.filter((k) => marks[k]).sort().join('');
          const fromAns = [...ans.replace(/,/g, '')].filter((c) => c in marks).sort().join('');
          if (fromExpl !== fromAns) report('WARN', file, qid, `答案 ${ans}，解析標 ○ 的是 ${fromExpl || '(無)'}`);
        }
      }
      // 選項文字重複
      const ot = optionTexts(q.content).map((o) => o.text).filter(Boolean);
      if (new Set(ot).size !== ot.length) report('WARN', file, qid, '有兩個選項文字一樣');
    }
  }
  // 數字連號
  const sortedN = [...numbers].sort((a, b) => a - b);
  if (!isHigh && sortedN.some((n, i) => n !== i + 1)) report('ERROR', file, null, `number 不是 1..${numbers.length} 連號`);
  // 標準結構（只提醒；原本就不標準的章不要為了湊數改，結構以 master 為準）
  if (site === 'junior' && !isExam) {
    const ok = counts.true_false === 5 && counts.single_choice === 9 && counts.multi_choice === 5;
    if (!ok) report('WARN', file, null, `題數 ${JSON.stringify(counts)} 不是 5+9+5（原本就這樣的話不用改）`);
  }
  if (site === 'elementary') {
    if (!counts.true_false || counts.single_choice !== 2 * counts.true_false) report('WARN', file, null, `題數 ${JSON.stringify(counts)} 不是 是非:單選=1:2`);
  }
}

console.log(`\n[audit_check] site=${site} 章=${files.length} 題=${qTotal}  ERROR=${out.error}  WARN=${out.warn}`);
process.exit(out.error ? 1 : 0);
