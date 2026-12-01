import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { themeLeadFrom } from "../lib/issues.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const site = path.join(root, "_site");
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

const source = fs.readFileSync(path.join(root, "issues/0000-2026-11-30.md"), "utf8");
const lead = themeLeadFrom(source);
const expectedLead = "寫程式已經不是瓶頸，驗證才是。";
if (lead !== expectedLead) fail(`本週主題第一句不對：${lead}`);

const index = read("index.html");
const issue = read("issues/0000-2026-11-30/index.html");

for (const html of [index, issue]) {
  if (!html.includes('lang="zh-Hant-TW"')) fail("缺少 lang=zh-Hant-TW");
  if (!html.includes("/ai-weekly/css/site.css")) fail("樣式表沒有加上 /ai-weekly/ base path");
}

if (!index.includes("第 0 期")) fail("首頁沒有第 0 期");
if (!index.includes("2026年11月30日")) fail("首頁沒有日期");
if (!index.includes(expectedLead)) fail("首頁沒有本週主題第一句");
if (!index.includes('href="/ai-weekly/issues/0000-2026-11-30/"')) {
  fail("首頁沒有連到第 0 期");
}

const phrases = [
  "驗證，才是新的瓶頸",
  "Anthropic 把 API 遷到 Rust，讓正式環境當驗證器",
  "pstack：Lauren Tan 每天在用的工程 skills",
  "用程式呼叫 MCP，別把工具定義整包塞進上下文",
  "一週合併 100 個 PR，靠的是一個一個解瓶頸",
  "批判思考不會自動發生",
  "Uber 怎麼評測每月超過 100 萬次的 skill 呼叫",
  "Verification, not generation, had become the bottleneck.",
  "https://www.anthropic.com/research/migrating-api-to-rust",
  "https://github.com/cursor/plugins/tree/main/pstack",
  "工作可以交出去，責任不能。",
];

const banned = ["讀不到", "依官方原文整理", "無法核對", "本期「新聞與觀點」從缺"];
for (const phrase of banned) {
  if (source.includes(phrase)) fail(`第 0 期不應出現作業說明：${phrase}`);
}

for (const phrase of phrases) {
  if (!issue.includes(phrase)) fail(`第 0 期頁面缺少原文：${phrase}`);
}

if (source.includes("狀態：草稿，供審稿") || issue.includes("狀態：草稿，供審稿")) {
  fail("第 0 期不應再出現「狀態：草稿，供審稿」");
}
if (issue.includes("模型已經很少出一眼就能看出的錯")) {
  fail("舊的長摘要還在頁面上");
}

if (!issue.includes("回目錄")) fail("第 0 期沒有回到目錄的連結");
if (!issue.includes('href="/ai-weekly/"')) fail("第 0 期沒有回到首頁的連結");
if ((issue.match(/<h1[\s>]/g) || []).length !== 1) fail("第 0 期應該只有一個可見層級的 h1");

const issueDirs = fs
  .readdirSync(path.join(site, "issues"), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);
if (issueDirs.length !== 1 || issueDirs[0] !== "0000-2026-11-30") {
  fail(`刊出的期數不對：${issueDirs.join(", ")}`);
}

const css = read("css/site.css");
if (!css.includes("PingFang TC") || !css.includes("Noto Sans TC") || !css.includes("Microsoft JhengHei")) {
  fail("缺少系統黑體字型堆疊");
}
if (!css.includes("line-height: 1.8")) fail("內文行高不是 1.8");
if (css.includes("noto-serif-tc") || index.includes("noto-serif-tc")) {
  fail("不應再載入 Noto Serif TC");
}

if (!fs.existsSync(path.join(site, "404.html"))) fail("缺少 404.html");

const bannerFile = "images/banners/0000-2026-11-30.jpg";
const bannerPath = "/ai-weekly/images/banners/0000-2026-11-30.jpg";
const bannerAbsolute = `https://jamesbubu.github.io${bannerPath}`;
if (!fs.existsSync(path.join(site, bannerFile))) fail("橫幅沒有複製到建置輸出");
if (!issue.includes(`src="${bannerPath}`)) fail("第 0 期沒有加上 /ai-weekly/ 橫幅路徑");
if (!issue.includes('loading="eager"')) fail("內頁橫幅應立即載入");
if (!issue.includes('width="1280"') || !issue.includes('height="720"')) fail("橫幅缺少寬高");
if (!issue.includes(`property="og:image" content="${bannerAbsolute}`)) fail("缺少 og:image");
if (!issue.includes('name="twitter:card" content="summary_large_image"')) fail("缺少 twitter:card");
if (!issue.includes('property="og:title"') || !issue.includes('property="og:description"')) {
  fail("缺少 og:title 或 og:description");
}
if (!index.includes(`src="${bannerPath}`) || !index.includes('loading="lazy"')) {
  fail("首頁縮圖沒有懶載入");
}

if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}

console.log("check ok");
