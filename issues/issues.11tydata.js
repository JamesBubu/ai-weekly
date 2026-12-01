import { bannerSrcFor, customTitle, issueNumberOf, parseSlug, readRaw, themeLeadFrom } from "../lib/issues.js";

export default {
  layout: "issue.njk",
  tags: ["issue"],
  eleventyComputed: {
    permalink(data) {
      const slug = data.page.fileSlug;
      if (!/^\d+-\d{4}-\d{2}-\d{2}$/.test(slug)) return false;
      return `/issues/${slug}/`;
    },
    issueNumber: (data) => issueNumberOf(data),
    isoDate: (data) => parseSlug(data.page.fileSlug)?.isoDate || "",
    readableDate(data) {
      const iso = parseSlug(data.page.fileSlug)?.isoDate || "";
      if (!iso) return "";
      const [year, month, day] = iso.split("-").map(Number);
      return `${year}年${month}月${day}日`;
    },
    themeLead: (data) => themeLeadFrom(readRaw(data)),
    displayTitle: (data) => customTitle(data),
    documentTitle(data) {
      const issueNumber = issueNumberOf(data);
      const shown = customTitle(data) || themeLeadFrom(readRaw(data));
      return shown ? `第 ${issueNumber} 期：${shown} · The Harness` : `第 ${issueNumber} 期 · The Harness`;
    },
    description: (data) => themeLeadFrom(readRaw(data)) || "The Harness：模型之外，讓 AI 真正落地的那一層",
    ogType: () => "article",
    bannerSrc: (data) => bannerSrcFor(data),
  },
};
