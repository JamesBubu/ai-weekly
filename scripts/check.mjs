import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseSlug, themeLeadFrom } from "../lib/issues.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const site = path.join(root, "_site");
const base = "/ai-weekly";
const failures = [];

function fail(message) {
  failures.push(message);
}

function read(rel) {
  const file = path.join(site, rel);
  if (!fs.existsSync(file)) {
    fail(`缺少 ${rel}`);
    return "";
  }
  return fs.readFileSync(file, "utf8");
}

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// 作業說明（讀不到、依原文整理…）不應出現在讀者面前。
const bannedPhrases = ["讀不到", "依官方原文整理", "無法核對", "狀態：草稿，供審稿", "」從缺"];

// --- 來源期數 ---
const issueFiles = fs
  .readdirSync(path.join(root, "issues"))
  .filter((name) => name.endsWith(".md"));

const issues = [];
for (const name of issueFiles) {
  const slug = name.replace(/\.md$/, "");
  const parsed = parseSlug(slug);
  if (!parsed) {
    fail(`檔名不符合 NNNN-YYYY-MM-DD.md：issues/${name}`);
    continue;
  }
  const source = fs.readFileSync(path.join(root, "issues", name), "utf8");
  const fm = (source.match(/^---\r?\n([\s\S]*?)\r?\n---/) || [])[1] || "";
  const bannerLine = (fm.match(/^banner:\s*(.+)$/m) || [])[1];
  const banner = bannerLine ? bannerLine.trim().replace(/^["']|["']$/g, "") : `images/banners/${slug}.jpg`;
  issues.push({ slug, ...parsed, source, banner, url: `${base}/issues/${slug}/` });
}

issues.sort((a, b) => b.issue - a.issue);
if (!issues.length) fail("issues/ 裡沒有任何期數");

const numbers = issues.map((i) => i.issue);
if (new Set(numbers).size !== numbers.length) fail(`期數重複：${numbers.join(", ")}`);

// --- 建置輸出 ---
const builtDirs = fs.existsSync(path.join(site, "issues"))
  ? fs
      .readdirSync(path.join(site, "issues"), { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => e.name)
      .sort()
  : [];
const expectedDirs = issues.map((i) => i.slug).sort();
if (builtDirs.join(",") !== expectedDirs.join(",")) {
  fail(`建置出的期數（${builtDirs.join(", ")}）和 issues/（${expectedDirs.join(", ")}）不一致`);
}

const index = read("index.html");
const css = read("css/site.css");
if (!fs.existsSync(path.join(site, "404.html"))) fail("缺少 404.html");

// 刊名
const siteName = "The Harness";
const subtitle = "模型之外，讓 AI 真正落地的那一層";
if (!index.includes(`<title>${siteName}</title>`)) fail("首頁 <title> 應為 The Harness");
if (!/<h1 class="wordmark wordmark--logo">[\s\S]*?alt="The Harness"[\s\S]*?<\/h1>/.test(index)) fail("首頁刊頭應是 alt=\"The Harness\" 的 logo");
for (const f of ["images/brand/the-harness-logo.png", "images/brand/the-harness-logo-dark.png", "images/brand/apple-touch-icon.png", "images/brand/og-home.jpg"]) {
  if (!fs.existsSync(path.join(site, f))) fail(`缺少品牌圖檔 ${f}`);
}
if (!index.includes('property="og:image" content="https://jamesbubu.github.io/ai-weekly/images/brand/og-home.jpg"')) fail("首頁 og:image 應為 logo");
const oldNames = ["AI 週報", "Before Ship"];
if (!index.includes(`<p class="tagline">${subtitle}</p>`)) fail("首頁缺少副標");
const notFound = read("404.html");
for (const [name, html] of [["首頁", index], ["404", notFound]]) {
  for (const old of oldNames) if (html.includes(old)) fail(`${name}還有舊刊名「${old}」`);
  if (!html.includes(`property="og:site_name" content="${siteName}"`)) fail(`${name}的 og:site_name 不對`);
}

for (const html of [index]) {
  if (!html.includes('lang="zh-Hant-TW"')) fail("首頁缺少 lang=zh-Hant-TW");
  if (!html.includes(`${base}/css/site.css`)) fail("首頁樣式表沒有加上 /ai-weekly/ base path");
}

// 首頁依期數由新到舊列出所有期數
let lastPos = -1;
for (const it of issues) {
  const pos = index.indexOf(`href="${it.url}"`);
  if (pos < 0) {
    fail(`首頁沒有連到第 ${it.issue} 期`);
    continue;
  }
  if (pos < lastPos) fail(`首頁的第 ${it.issue} 期順序不對（應由新到舊）`);
  lastPos = pos;
  if (!index.includes(`第 ${it.issue} 期`)) fail(`首頁沒有「第 ${it.issue} 期」`);
  const [y, m, d] = it.isoDate.split("-").map(Number);
  if (!index.includes(`${y}年${m}月${d}日`)) fail(`首頁沒有第 ${it.issue} 期的日期`);
  const lead = themeLeadFrom(it.source);
  if (!lead) fail(`第 ${it.issue} 期缺少「## 本週主題」`);
  else if (!index.includes(lead)) fail(`首頁沒有第 ${it.issue} 期的本週主題第一句`);
}

// 每一期
issues.forEach((it, i) => {
  const label = `第 ${it.issue} 期`;
  const html = read(`issues/${it.slug}/index.html`);
  if (!html) return;

  for (const phrase of bannedPhrases) {
    if (it.source.includes(phrase)) fail(`${label}不應出現作業說明：${phrase}`);
  }

  if (!html.includes('lang="zh-Hant-TW"')) fail(`${label}缺少 lang=zh-Hant-TW`);
  for (const old of oldNames) if (html.includes(old)) fail(`${label}還有舊刊名「${old}」`);
  if (!html.includes('alt="The Harness"')) fail(`${label}刊頭缺少 The Harness logo`);
  if (!/<title>第 \d+ 期[^<]* · The Harness<\/title>/.test(html)) fail(`${label}的 <title> 應以「· The Harness」結尾`);
  if (!html.includes('property="og:site_name" content="The Harness"')) fail(`${label}的 og:site_name 不對`);
  if (!html.includes(`${base}/css/site.css`)) fail(`${label}樣式表沒有加上 /ai-weekly/ base path`);
  if ((html.match(/<h1[\s>]/g) || []).length !== 1) fail(`${label}應該只有一個可見層級的 h1`);
  if (!html.includes("回目錄") || !html.includes(`href="${base}/"`)) fail(`${label}沒有回到目錄的連結`);
  if (!html.includes('property="og:title"') || !html.includes('property="og:description"')) {
    fail(`${label}缺少 og:title 或 og:description`);
  }
  if (!html.includes('name="twitter:card" content="summary_large_image"')) fail(`${label}缺少 twitter:card`);

  // 橫幅
  if (/^https?:\/\//i.test(it.banner)) {
    fail(`${label}的橫幅應放在 repo 內，而不是外部網址：${it.banner}`);
  } else {
    const bannerRel = it.banner.replace(/^\//, "");
    const bannerFile = bannerRel.split(/[?#]/)[0];
    const bannerPath = `${base}/${bannerRel}`;
    if (!fs.existsSync(path.join(root, bannerFile))) fail(`${label}缺少橫幅檔案 ${bannerFile}`);
    if (!fs.existsSync(path.join(site, bannerFile))) fail(`${label}的橫幅沒有複製到建置輸出`);
    if (!html.includes(`src="${bannerPath}"`)) fail(`${label}沒有顯示橫幅 ${bannerPath}`);
    if (!html.includes('loading="eager"')) fail(`${label}的內頁橫幅應立即載入`);
    if (!html.includes('width="1280"') || !html.includes('height="720"')) fail(`${label}的橫幅缺少寬高`);
    if (!html.includes(`property="og:image" content="https://jamesbubu.github.io${bannerPath}"`)) {
      fail(`${label}缺少 og:image`);
    }
    if (!index.includes(`src="${bannerPath}"`)) fail(`首頁沒有第 ${it.issue} 期的縮圖`);
  }

  // 上一期／下一期
  const newer = issues[i - 1];
  const older = issues[i + 1];
  const nav = (html.match(/<nav class="issue-nav"[\s\S]*?<\/nav>/) || [""])[0];
  if (!nav) fail(`${label}缺少期數導覽`);
  const olderLink = nav.match(/class="older" href="([^"]+)"/);
  const newerLink = nav.match(/class="newer" href="([^"]+)"/);
  if (older) {
    if (!olderLink || olderLink[1] !== older.url) fail(`${label}的「上一期」應連到 ${older.url}`);
  } else if (olderLink) fail(`${label}是最早的一期，不應有「上一期」`);
  if (newer) {
    if (!newerLink || newerLink[1] !== newer.url) fail(`${label}的「下一期」應連到 ${newer.url}`);
  } else if (newerLink) fail(`${label}是最新的一期，不應有「下一期」`);
  for (const m of [olderLink, newerLink]) {
    if (!m) continue;
    const rel = m[1].replace(new RegExp(`^${escapeRe(base)}/`), "");
    if (!fs.existsSync(path.join(site, rel, "index.html"))) fail(`${label}的導覽連到不存在的頁面 ${m[1]}`);
  }
});

if (index.includes(`src="${base}/images/banners/`) && !index.includes('loading="lazy"')) {
  fail("首頁縮圖沒有懶載入");
}

// 樣式
if (!css.includes("PingFang TC") || !css.includes("Noto Sans TC") || !css.includes("Microsoft JhengHei")) {
  fail("缺少系統黑體字型堆疊");
}
if (!css.includes("line-height: 1.8")) fail("內文行高不是 1.8");
if (css.includes("noto-serif-tc") || index.includes("noto-serif-tc")) fail("不應再載入 Noto Serif TC");

if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}

console.log(`check ok（${issues.length} 期）`);
