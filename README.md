# ⚾ 棒球球員資料管理系統
### Baseball Player Management System

參考 MLB 標準統計數據，為球隊教練和球員設計的全功能棒球資料管理平台。

---

## 功能特色

| 模組 | 功能 |
|------|------|
| 🏟️ 儀表板 | 即時概覽、排行榜、近期賽事 |
| 👤 球員管理 | 完整 CRUD、MLB 標準個人資料 |
| 🏆 名單管理 | 活躍名單、傷停名單 (IL 分類) |
| 📅 比賽管理 | 賽程、比分記錄、先發名單 |
| 📊 成績管理 | 打擊/投球/守備逐場輸入與累計 |
| 🏥 傷病紀錄 | 7/10/15/60 天 IL 完整追蹤 |
| 📈 數據分析 | 趨勢圖、球員比較雷達圖、排行榜 |
| 📋 報表中心 | 賽季總覽、各項冠軍、完整排行 |

## MLB 標準統計數據

**打擊：** BA · OBP · SLG · OPS · ISO · BABIP · wOBA
**投球：** ERA · WHIP · K/9 · BB/9 · K/BB · FIP
**守備：** FLD% · CS%

---

## 技術架構

```
baseball-player-management/
├── backend/          # Node.js + Express + MySQL
│   ├── sql/
│   │   ├── schema.sql   # 8 張資料表
│   │   ├── views.sql    # 4 個計算統計 VIEW
│   │   └── seed.sql     # 示範資料
│   └── src/
│       ├── controllers/ # 7 個控制器
│       ├── routes/      # RESTful API 路由
│       └── app.js
└── frontend/         # React 18 + Vite + Ant Design
    └── src/
        ├── pages/    # 11 個頁面
        └── services/ # API 呼叫層
```

---

## 快速開始

### 前置需求
- Node.js v18+
- MySQL 8.0+（可用 TablePlus 管理）

### 步驟一：設定 MySQL

1. 打開 **TablePlus**，建立新連線：
   - Host: `127.0.0.1`
   - Port: `3306`
   - User: `root`
   - Password: 你的 MySQL root 密碼

2. 連線成功後，記下你的密碼

### 步驟二：設定後端

```bash
cd backend

# 複製並填入設定
cp .env.example .env
# 編輯 .env，填入你的 MySQL 密碼：
# DB_PASSWORD=你的密碼

# 安裝套件
npm install

# 建立資料庫 + 匯入 Schema + 示範資料（一鍵完成）
npm run db:setup
```

### 步驟三：啟動後端

```bash
# 開發模式（熱重載）
npm run dev

# 確認 API 正常
curl http://localhost:3001/health
# → {"status":"ok"}
```

### 步驟四：啟動前端

```bash
cd ../frontend

# 安裝套件
npm install

# 啟動前端
npm run dev
```

### 步驟五：打開瀏覽器

```
http://localhost:5173
```

---

## API 端點一覽

### Teams（球隊）
```
GET    /api/teams
POST   /api/teams
PUT    /api/teams/:id
DELETE /api/teams/:id
GET    /api/teams/:id/roster
```

### Players（球員）
```
GET    /api/players?search=&position=&status=&team_id=
POST   /api/players
PUT    /api/players/:id
DELETE /api/players/:id
GET    /api/players/:id/game-log
```

### Games（比賽）
```
GET    /api/games?season=&team_id=&status=
POST   /api/games
PUT    /api/games/:id
DELETE /api/games/:id
POST   /api/games/:id/lineup
```

### Stats（成績）
```
GET    /api/stats/batting?season=&player_id=
POST   /api/stats/batting        ← upsert per-game
GET    /api/stats/pitching
POST   /api/stats/pitching
GET    /api/stats/fielding
POST   /api/stats/fielding
GET    /api/stats/leaderboard?type=batting&stat=OPS&season=2025
```

### Reports（報表）
```
GET    /api/reports/dashboard
GET    /api/reports/season-summary?season=2025
GET    /api/reports/player-trend/:id?season=2025
```

---

## 在 TablePlus 查看資料

連上 `baseball_db` 後，可以直接查詢：

```sql
-- 查看賽季打擊排行
SELECT * FROM v_season_batting WHERE season = 2025 ORDER BY OPS DESC;

-- 查看投手成績
SELECT * FROM v_season_pitching WHERE season = 2025 ORDER BY ERA ASC;

-- 查看傷停名單
SELECT * FROM v_player_overview WHERE current_il IS NOT NULL;
```

---

## 推送到 GitHub

```bash
cd /Users/chiu/baseball-player-management

git init
git add -A
git commit -m "Initial commit: 棒球球員資料管理系統"

# 建立 GitHub repo 後：
git remote add origin https://github.com/你的帳號/baseball-player-management.git
git push -u origin main
```

---

## 免責聲明

本系統所有數據分析僅供教練及球員參考，不作為任何商業用途。
