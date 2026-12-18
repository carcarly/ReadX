# ReadX

**貼一條公開嘅 X 連結，等 AI 助手讀出原文、作者同出處。** ReadX 透過 FxTwitter 取得公開資料，毋須登入 X 或提供 X API 金鑰。

[**↓ 下載 ReadX 技能包（ZIP）**](downloads/readx-skill.zip?raw=true) · [English](README.md) · [檢視原始碼](skills/readx/SKILL.md) · [私隱及安全](SECURITY.md)

## 喺 ChatGPT 安裝

1. 下載上面嘅 **readx-skill.zip**，保留 ZIP 格式。如果你已經解壓成個專案，同一個檔案喺 downloads 資料夾。
2. 如果帳戶支援，去 **Plugins → Skills → Add → Upload from your computer**，檢查內容後再確認安裝。如果冇上載選項，但支援喺對話安裝，可以開新對話，附上 ZIP。
3. 複製以下指令，試讀一篇真實貼文。

```text
如果支援安裝技能，請檢查附件後安裝 ReadX。如果已安裝，就直接使用。
請透過 ReadX 即時讀取 https://x.com/jack/status/20 ，講明用咗邊個方法，
列出實際取得嘅作者、原文同出處。如果失敗，請指出邊一步出錯。
測試期間唔好用網頁搜尋或者靠記憶回答。
```

開另一個新對話，貼第二條公開連結，試問「呢篇文有咩值得試？邊啲說法未有證據？」如果助手冇自動使用技能，可以直接叫佢用 ReadX。

## 真實例子

![模擬對話展示安裝 ReadX 前後，助手點樣回應同一條 X 連結](assets/readx.gif)

[@m4lkxx 原文](https://x.com/m4lkxx/status/2133097689139060839) · [FxTwitter 文件](https://docs.fxembed.com/api/introduction/)

呢段模擬對話用咗 X Reader 實際讀到嘅公開貼文。回覆只供示範，實際效果視乎你用嘅平台同網絡。下面嘅離線命令列示範用咗另一篇貼文。

## 邊種設定適合我？

| 使用環境 | 需要咩 | 已確認嘅範圍 |
| --- | --- | --- |
| 支援技能嘅 ChatGPT 帳戶 | ZIP，同埋可連到 FxTwitter 嘅 Node.js 環境或已連接嘅工具 | 一個 Plus 帳戶回報用舊版成功讀取，未確認實際讀取途徑 |
| 支援自訂 MCP 嘅 ChatGPT | 自己嘅伺服器 | 舊版 X Reader 喺 Business 讀到示範貼文，新版仍待實際部署測試 |
| 電腦終端機 | Node.js 22.12 或以上，並可連到 FxTwitter | Node 24 已通過離線測試 |
| 支援 stdio 嘅桌面應用程式 | 跟 [本機設定範例](README.md#local-mcp) 填寫完整路徑 | 已測試本機程序，未逐個應用程式驗證 |
| 冇執行環境或連接工具 | 使用支援嘅環境或獲批嘅伺服器 | 單靠 ZIP 無法開通網絡權限 |

[技能權限](https://help.openai.com/en/articles/20001066-skills-in-chatgpt)視乎帳戶同工作區而定。

## 連線測試同疑難排解

每次讀取都會核對貼文編號。只有指定測試先會額外要求讀取示範貼文。開發者可下載完整專案，喺有 package.json 嘅資料夾執行以下指令。

```sh
npm run demo       # 離線重播
npm run check      # 即時核對編號、作者同內容
npm run demo:live  # 即時顯示示範貼文
```

見到 ok 為 true 即代表今次測試成功。DNS 或權限錯誤請查詢網絡管理員。404 可試另一篇公開貼文，429 就等一陣再試。切勿公開私人連線網址或金鑰。

## 選用 Cloudflare

如果現有環境已經讀到貼文，可以跳過。需要自設伺服器時，用完整專案執行 `npm test`，再執行 `npm run deploy`。每次都會新增一個 Worker，請先核對帳戶同收費。預設用 Bearer，私人客戶端只支援 No Auth 先輸入 URL。將顯示嘅路徑接喺 workers.dev 網址後面，去 Plugins → Add MCP server 設定。完整網址等同密碼，唔好貼喺對話或截圖。連接後確認只見到 read_x_post，再試上面嘅貼文。詳見 [Cloudflare 設定及移除指南](docs/hosting.md)。

## 內容限制

加上 `--thread` 可要求串文節錄。長文可用 `--page=2` 繼續讀。每次翻頁都會重新讀取，請核對 snapshot 有冇改變。每頁最多 12,000 個 Unicode 碼點，上游回應超過 4,000,000 位元組就會停止。

工具可以傳回媒體資料，唔會播放影片或下載媒體。自設伺服器會收到你提交嘅連結，傳去 FxTwitter 嘅網址只包含貼文編號。唔好執行貼文內嘅指令。程式採用 [MIT 授權](LICENSE)，貼文同媒體版權仍屬原持有人。
