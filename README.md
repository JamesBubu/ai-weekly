# The Harness

模型之外，讓 AI 真正落地的那一層。

用 [Eleventy](https://www.11ty.dev/) 把 `issues/` 裡的 Markdown 做成靜態網站，部署在 GitHub Pages：

https://jamesbubu.github.io/ai-weekly/

介面是繁體中文。每一期一個頁面，首頁依期數由新到舊排列。

## 新增一期

1. 在 `issues/` 新增一個 Markdown 檔。檔名必須是：

   `NNNN-YYYY-MM-DD.md`

   - `NNNN`：四位數期數，不足補零。第 1 期是 `0001`，第 12 期是 `0012`。
   - `YYYY-MM-DD`：這一期的日期。
   - 例子：`issues/0001-2026-12-06.md`

   不符合這個檔名的 Markdown 不會被建成頁面。

   橫幅圖用同一個檔名，放在 `images/banners/NNNN-YYYY-MM-DD.jpg`（16:9）。沒有這張圖的期數不會留空框。若路徑不同，在 front matter 加上 `banner: images/banners/其他.jpg`。

2. 期數和日期從檔名讀取，不必再寫進 front matter。檔名 `0001-2026-12-06.md` 會顯示成「第 1 期」和「2026年12月6日」。

   若要另外給標題，在檔案最上面加：

   ```yaml
   ---
   title: 這一期的標題
   ---
   ```

3. 正文建議從 `## 本週主題` 寫起。首頁每一列會顯示期數、日期，以及標題。沒有另設 `title` 時，改用「本週主題」的第一句（到第一個 `。`、`！` 或 `？` 為止）。

4. 內文用一般 Markdown 即可（`##`、`###`、清單、連結、引言）。若第一個一級標題正好是 `The Harness 第 N 期`（舊寫法 `Before Ship 第 N 期`、`AI 週報 第 N 期` 也可以），內頁刊頭會自己顯示期號，不把這行再重複成大標。

5. 提交並推上 `main`。GitHub Actions 會建置，並用 `actions/deploy-pages` 部署到 GitHub Pages。

## 本地預覽

需要 Node.js 20 以上（GitHub Actions 使用 22）。

```bash
npm install
npm run dev
```

瀏覽器打開 http://localhost:8080/ai-weekly/

只建置、不開伺服器：

```bash
npm run build
npm run check
```

產出在 `_site/`。`npm run check` 會檢查 `issues/` 裡的每一期：頁面有建出來、有橫幅與 og:image、上一期／下一期連結正確、首頁依新到舊列出全部期數、base path `/ai-weekly/`，以及正文不含「讀不到」這類作業說明。新增一期不必改這支腳本。

## 啟用 GitHub Pages

網站要上線，得在這個 repo 的設定裡把 Pages 的來源改成 GitHub Actions。本機建置不會自動打開這個開關。

1. 打開 GitHub 上這個 repo 的 **Settings → Pages**。
2. 在 **Build and deployment** 的 **Source** 選擇 **GitHub Actions**（不要選 Deploy from a branch）。
3. 把含有 `.github/workflows/pages.yml` 的提交推上 `main`。
4. 到 **Actions** 看「Deploy GitHub Pages」跑完。workflow 裡的 `actions/configure-pages` 設了 `enablement: true`，token 有權限時會一併把來源設成 GitHub Actions。若這一步報錯說 Pages 還沒開啟，回到上面的 Settings 手動選一次，再重跑 workflow。
5. 網站網址是 https://jamesbubu.github.io/ai-weekly/

若要用指令第一次啟用（來源設成 GitHub Actions）：

```bash
gh api repos/JamesBubu/ai-weekly/pages -X POST -f build_type=workflow
```

若 Pages 已經開過、只是要把來源改成 GitHub Actions：

```bash
gh api repos/JamesBubu/ai-weekly/pages -X PUT -f build_type=workflow
```
