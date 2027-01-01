# 紙牌對決

手機瀏覽器就能玩的雙人卡牌對戰：🦗 巨鎌螳螂 對 蛇王 🐍。
可以線上開房間和朋友對戰，也可以跟電腦練習。

## 怎麼放上 GitHub Pages

1. 在 GitHub 建一個新的 repository（選 Public）。
2. 把這個資料夾裡**所有檔案和資料夾**上傳到 repository 最外層（`index.html` 要在最外層）。
   - 用手機不方便上傳資料夾的話，只上傳 `index.html` 也能玩；其他檔案是原始碼、說明和圖示。
3. 到 Settings → Pages，Branch 選 `main`、資料夾選 `/ (root)`，按 Save。
4. 等一兩分鐘，打開 `https://你的帳號.github.io/repository名稱/`。

## 怎麼玩

- **線上對戰**：一個人按「開房間」，把 5 位數房號或邀請連結傳給朋友；朋友輸入房號按「加入房間」就開始。房主的手機負責主持遊戲，對戰中不要關掉頁面。
- **跟電腦練習**：一個人也能玩。
- 遊戲裡的「規則與卡牌圖鑑」可以隨時查每張牌的效果。

## 規則

1. 兩位玩家共用一個牌庫（85 張），擲硬幣決定先攻，角色隨機分配，每人 4 滴血。
2. 開局各抽 5 張。輪到你時：先抽 2 張 → 出牌 → 結束回合。
3. 結束回合時，手牌最多留的張數＝你現在的血量（有些技能會再加）。
4. 「攻」一回合只能出一次（除非有特性），打中扣 1 滴血；對手可以用「防」擋下。防、回、技能、職業、裝備都可以無限出。
5. 牌上有「＋抽職業卡」的，使用後可以抽一張角色專屬技能。四招都拿到後再抽，就獲得大招。
6. 可以裝一件武器和一件防具；換新的就要把舊的丟掉。
7. 「無效」可以在對手出牌、發動角色技能或裝備能力的當下使用，把它無效掉。
8. 對手血量歸零就獲勝。

所有卡牌與角色技能見 [docs/CARDS.md](docs/CARDS.md)。

## 檔案說明

| 檔案 | 用途 |
|---|---|
| `index.html` | 遊戲本體（單一檔案，已包含所有程式） |
| `manifest.webmanifest`、`icon.svg` | 讓手機可以「加入主畫面」當 App 開 |
| `.nojekyll` | 讓 GitHub Pages 原樣提供檔案 |
| `src/engine.js` | 規則、卡牌資料、牌庫張數、電腦玩家 |
| `src/ui.js` | 畫面與線上連線 |
| `src/template.html` | 版面與樣式 |
| `src/vendor/peerjs.min.js` | 線上連線用的 PeerJS 函式庫（MIT 授權） |
| `tools/build.py` | 把 `src/` 合併成 `index.html` |
| `tools/test-rules.js` | 規則測試 |
| `tools/simulate.js` | 讓電腦自己對打 5000 場，看勝率與回合數 |
| `docs/CARDS.md` | 卡牌一覽 |

## 想自己改

- 改牌庫張數：`src/engine.js` 裡的 `DECK`。
- 改卡片文字或角色：`src/engine.js` 裡的 `CARDS`、`CHARS`、`SKILLS`。
- 改完後執行（需要電腦上有 Python 3 和 Node.js）：

```
node tools/test-rules.js
python3 tools/build.py
```

再把新的 `index.html` 上傳即可。

## 線上對戰的限制

- 連線靠 PeerJS 的公用伺服器配對，兩支手機直接互連；少數行動網路可能連不上，換成 Wi-Fi 通常可以。
- 房主離開頁面，這一局就會中斷。
