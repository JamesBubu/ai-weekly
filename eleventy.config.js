const fontFiles = {
  "node_modules/@fontsource/noto-serif-tc/files/noto-serif-tc-chinese-traditional-400-normal.woff2":
    "fonts/noto-serif-tc-chinese-400.woff2",
  "node_modules/@fontsource/noto-serif-tc/files/noto-serif-tc-chinese-traditional-600-normal.woff2":
    "fonts/noto-serif-tc-chinese-600.woff2",
  "node_modules/@fontsource/noto-serif-tc/files/noto-serif-tc-latin-400-normal.woff2":
    "fonts/noto-serif-tc-latin-400.woff2",
  "node_modules/@fontsource/noto-serif-tc/files/noto-serif-tc-latin-600-normal.woff2":
    "fonts/noto-serif-tc-latin-600.woff2",
  "node_modules/@fontsource/noto-serif-tc/files/noto-serif-tc-latin-ext-400-normal.woff2":
    "fonts/noto-serif-tc-latin-ext-400.woff2",
  "node_modules/@fontsource/noto-serif-tc/files/noto-serif-tc-latin-ext-600-normal.woff2":
    "fonts/noto-serif-tc-latin-ext-600.woff2",
  "node_modules/@fontsource/noto-serif-tc/LICENSE": "fonts/OFL.txt",
};

export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy("css");
  eleventyConfig.addPassthroughCopy("favicon.svg");
  eleventyConfig.addPassthroughCopy(fontFiles);

  eleventyConfig.addFilter("neighbors", (issues, url) => {
    const list = issues || [];
    const index = list.findIndex((item) => item.url === url);
    if (index < 0) return { newer: null, older: null };
    return {
      newer: index > 0 ? list[index - 1] : null,
      older: index < list.length - 1 ? list[index + 1] : null,
    };
  });

  eleventyConfig.addCollection("issues", (api) => {
    return api.getFilteredByTag("issue").sort((a, b) => {
      return (b.data.issueNumber ?? 0) - (a.data.issueNumber ?? 0);
    });
  });

  eleventyConfig.amendLibrary("md", (md) => {
    md.set({ html: false, linkify: true, typographer: false, breaks: false });
    md.core.ruler.after("inline", "ai_weekly_decorate", (state) => {
      const tokens = state.tokens;
      const blockquotes = [];
      for (let i = 0; i < tokens.length; i++) {
        const token = tokens[i];
        if (token.type === "blockquote_open") {
          blockquotes.push(true);
          continue;
        }
        if (token.type === "blockquote_close") {
          blockquotes.pop();
          continue;
        }
        if (token.type === "paragraph_open") {
          const inline = tokens[i + 1];
          if (!inline || inline.type !== "inline") continue;
          const text = inline.content.trim();
          if (text.startsWith("編者按")) token.attrJoin("class", "editor-note");
          if (blockquotes.length && (text.startsWith("——") || text.startsWith("—"))) {
            token.attrJoin("class", "attribution");
          }
          continue;
        }
        if (token.type === "heading_open" && token.tag === "h1") {
          const inline = tokens[i + 1];
          if (!inline || inline.type !== "inline") continue;
          if (!/^AI 週報 第 \d+ 期$/.test(inline.content.trim())) continue;
          token.tag = "p";
          token.attrJoin("class", "visually-hidden");
          const close = tokens[i + 2];
          if (close && close.type === "heading_close") close.tag = "p";
        }
      }
    });
  });

  return {
    pathPrefix: "/ai-weekly/",
    markdownTemplateEngine: false,
    htmlTemplateEngine: "njk",
    dir: {
      input: ".",
      includes: "_includes",
      output: "_site",
    },
  };
}
