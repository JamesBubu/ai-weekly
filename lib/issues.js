import fs from "node:fs";

export function parseSlug(slug) {
  const match = String(slug || "").match(/^(\d+)-(\d{4}-\d{2}-\d{2})$/);
  if (!match) return null;
  return { issue: Number(match[1]), isoDate: match[2] };
}

export function readRaw(data) {
  if (typeof data.page?.rawInput === "string" && data.page.rawInput.length) {
    return data.page.rawInput;
  }
  return fs.readFileSync(data.page.inputPath, "utf8");
}

export function themeLeadFrom(raw) {
  const body = String(raw).replace(/^---[\s\S]*?---\s*/, "");
  const match = body.match(/##[ \t]*本週主題[ \t]*\r?\n+([\s\S]*?)(?:\r?\n##[ \t]|$)/);
  if (!match) return "";
  const paragraph = match[1].trim().split(/\n\s*\n/)[0].replace(/\n+/g, "");
  const sentence = paragraph.match(/^.*?[。！？]/);
  return (sentence ? sentence[0] : paragraph).trim();
}

export function issueNumberOf(data) {
  if (data.issue !== undefined && data.issue !== null && `${data.issue}` !== "") {
    return Number(data.issue);
  }
  return parseSlug(data.page.fileSlug)?.issue ?? null;
}

function seriesTitle(issueNumber) {
  return `AI 週報 第 ${issueNumber} 期`;
}

export function customTitle(data) {
  const title = String(data.title || "").trim();
  if (!title || title === seriesTitle(issueNumberOf(data))) return "";
  return title;
}
