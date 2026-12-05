# 罐罐日記 公開網站

這個資料夾的內容放到一個**公開**的 GitHub repo，打開 GitHub Pages 後：

- `reviews.json`：App 讀取的「別人家的貓怎麼說」
- `privacy.html`：隱私權政策（App Store 上架必填的網址）
- `index.html`：簡單的介紹頁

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
