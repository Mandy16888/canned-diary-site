# 罐罐日記 公開網站

這個資料夾的內容放到一個**公開**的 GitHub repo，打開 GitHub Pages 後：

- `reviews.json`：App 讀取的「別人家的貓怎麼說」
- `privacy.html`：隱私權政策（App Store 上架必填的網址）
- `index.html`：簡單的介紹頁

## 評價怎麼來：填寫 → 你打勾 → 上架

```
別人在 App 罐頭頁按「分享我家貓的評價」
  → Google 表單（品牌、系列、口味已自動填好；選反應、寫一句話、暱稱）
  → 回應試算表（只有你看得到）
  → GitHub Action 每 6 小時讀一次（用帶 key 的網址，試算表不公開）
  → 規則先擋：網址、email、電話、LINE ID、亂打的重複字
  → 只選反應、沒寫心得和暱稱的：直接公開
     有寫的：你在「通過」打勾才公開
  → 寫成 reviews.json，App 最多每 6 小時重新下載
```

你平常要做的：打開回應試算表，有寫心得的看過沒問題就在**「通過」**打勾。想下架任何一則，就在**「隱藏」**打勾。

之後想改成自動審核：在 repo 的 Secrets 加上 `ANTHROPIC_API_KEY`（Claude API，用多少付多少），沒打勾的評價就會交給 Claude 判斷，不用改程式。你打勾的照樣直接公開。

### 第一次設定（只做一次）

1. **建立表單**：打開 script.google.com → 新專案，貼上 `tools/setup-form.gs` → 執行 `setupReviewForm`。
2. **部署讀取網址**：部署 → 新增部署作業 → 網頁應用程式，執行身分「我」、存取權「所有人」。執行記錄會說要在網址後面加的 `?key=...`。沒有 key 的人讀不到。
3. **接到 App**：把執行記錄印出來的 `shareFormURLString` 和 `ShareField` 貼進 `CatFoodDiary/Features/Cats/SettingsView.swift` 的 `AppLinks`。沒貼之前，App 不會顯示「分享」按鈕。
4. **設定 GitHub Secrets**：canned-diary-site repo → Settings → Secrets and variables → Actions → Secrets：
   - `REVIEWS_SOURCE_URL`：第 2 步的網址（含 `?key=`）
   - `ANTHROPIC_API_KEY`（選填）：想讓 Claude 自動審核才需要；沒設就是手動打勾
   之後到 Actions → 更新評價 → Run workflow 可以馬上跑一次。

### 本機手動跑

```bash
python3 tools/build_reviews.py 下載的檔案.csv reviews.json moderation.json
```

## reviews.json 格式

```json
{
  "version": 1,
  "reviews": [
    {
      "brand": "AIXIA",
      "line": "妙喵主食軟包",
      "flavor": "雞肉",
      "rating": "love",
      "comment": "連湯都舔光",
      "nickname": "橘子媽",
      "date": "2026-11-28"
    }
  ]
}
```

| 欄位 | 必填 | 說明 |
|---|---|---|
| brand | 是 | 品牌，中文或英文都可以（AIXIA、愛喜雅都對得上） |
| flavor | 是 | 口味，要和 App 裡的寫法一樣（例如 `鮪魚+雞肉`） |
| rating | 是 | `love`／`normal`／`dislike`，也可以寫 `愛吃`／`普通`／`不吃` |
| line | 否 | 系列；不寫就套用到該品牌所有同口味的罐頭 |
| comment | 否 | 短評，最多顯示 200 字 |
| nickname | 否 | 暱稱，最多 20 字；不寫顯示「匿名」 |
| date | 否 | `YYYY-MM-DD` |

注意：

- 只放真實的評價，不要放 email、真實姓名或其他個資。這個檔案任何人都看得到。
- 檔案上限 2MB、5,000 則；格式錯誤時 App 會保留上一次成功下載的內容。
- App 最多每 6 小時重新下載一次，改完不會立刻出現。

## 接到 App

把網址填進 `CatFoodDiary/Features/Cats/SettingsView.swift` 的 `AppLinks.reviewsURLString`，例如
`https://<帳號>.github.io/<repo>/reviews.json`。留空時 App 不會連線。
