-- =====================================================
-- Baseball Player Management System - Database Schema
-- 棒球球員資料管理系統 - MLB Standard Statistics
-- =====================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- =====================================================
-- 球隊資料表
-- =====================================================
DROP TABLE IF EXISTS teams;
CREATE TABLE teams (
  id          INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  name        VARCHAR(100) NOT NULL        COMMENT '球隊全名',
  abbreviation VARCHAR(10) NOT NULL        COMMENT '縮寫 (e.g. NYY, BOS)',
  league      VARCHAR(50)                  COMMENT '聯盟 (AL / NL / Independent)',
  division    VARCHAR(50)                  COMMENT '分區 (East/Central/West)',
  stadium     VARCHAR(100)                 COMMENT '主場球場',
  city        VARCHAR(100)                 COMMENT '城市',
  founded_year SMALLINT                   COMMENT '建隊年份',
  head_coach  VARCHAR(100)                 COMMENT '總教練姓名',
  logo_url    VARCHAR(500)                 COMMENT 'Logo 圖片連結',
  notes       TEXT                         COMMENT '備註',
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='球隊資料表';

-- =====================================================
-- 球員基本資料表
-- =====================================================
DROP TABLE IF EXISTS players;
CREATE TABLE players (
  id              INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  team_id         INT UNSIGNED                            COMMENT '所屬球隊',
  full_name       VARCHAR(100) NOT NULL                   COMMENT '球員全名',
  jersey_number   TINYINT UNSIGNED                        COMMENT '背號',
  primary_position ENUM('SP','RP','CL','C','1B','2B','3B','SS','LF','CF','RF','DH','OF','INF','UTL') NOT NULL COMMENT '主要守備位置',
  bats            ENUM('R','L','S') DEFAULT 'R'           COMMENT '打擊慣用手 (R=右/L=左/S=兩打)',
  throws          ENUM('R','L') DEFAULT 'R'               COMMENT '投擲慣用手',
  birth_date      DATE                                    COMMENT '生日',
  birth_place     VARCHAR(100)                            COMMENT '出生地',
  nationality     VARCHAR(50)                             COMMENT '國籍',
  height_cm       SMALLINT UNSIGNED                       COMMENT '身高 (cm)',
  weight_kg       DECIMAL(5,1)                            COMMENT '體重 (kg)',
  pro_debut_date  DATE                                    COMMENT '職業生涯初登板/打席日期',
  team_debut_date DATE                                    COMMENT '加入本隊日期',
  agent           VARCHAR(100)                            COMMENT '經紀人',
  contract_type   ENUM('active','minors','rookie') DEFAULT 'active' COMMENT '合約類型',
  contract_years  TINYINT                                 COMMENT '合約年數',
  annual_salary   DECIMAL(15,2)                           COMMENT '年薪 (USD)',
  status          ENUM('active','il_7','il_10','il_15','il_60','bereavement','paternity','restricted','retired','released') DEFAULT 'active' COMMENT '球員狀態',
  photo_url       VARCHAR(500)                            COMMENT '球員照片連結',
  bio             TEXT                                    COMMENT '球員簡介',
  notes           TEXT                                    COMMENT '備註',
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE SET NULL,
  INDEX idx_team (team_id),
  INDEX idx_position (primary_position),
  INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='球員基本資料表';

-- =====================================================
-- 賽季資料表
-- =====================================================
DROP TABLE IF EXISTS seasons;
CREATE TABLE seasons (
  id          INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  year        SMALLINT NOT NULL UNIQUE         COMMENT '賽季年份',
  name        VARCHAR(50)                      COMMENT '賽季名稱',
  start_date  DATE                             COMMENT '開季日期',
  end_date    DATE                             COMMENT '結季日期',
  is_current  BOOLEAN DEFAULT FALSE            COMMENT '是否為當前賽季',
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='賽季資料表';

-- =====================================================
-- 比賽資料表
-- =====================================================
DROP TABLE IF EXISTS games;
CREATE TABLE games (
  id              INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  season_id       INT UNSIGNED                          COMMENT '所屬賽季',
  home_team_id    INT UNSIGNED NOT NULL                 COMMENT '主隊',
  away_team_id    INT UNSIGNED NOT NULL                 COMMENT '客隊',
  game_date       DATE NOT NULL                         COMMENT '比賽日期',
  game_time       TIME                                  COMMENT '開賽時間',
  venue           VARCHAR(100)                          COMMENT '比賽場地',
  home_score      TINYINT UNSIGNED DEFAULT 0            COMMENT '主隊得分',
  away_score      TINYINT UNSIGNED DEFAULT 0            COMMENT '客隊得分',
  innings_played  TINYINT UNSIGNED DEFAULT 9            COMMENT '比賽局數',
  status          ENUM('scheduled','in_progress','completed','postponed','cancelled') DEFAULT 'scheduled' COMMENT '比賽狀態',
  attendance      INT UNSIGNED                          COMMENT '現場觀眾數',
  weather         VARCHAR(100)                          COMMENT '天氣狀況',
  temperature_c   DECIMAL(4,1)                          COMMENT '氣溫 (°C)',
  wind_speed_kph  DECIMAL(5,1)                          COMMENT '風速 (kph)',
  game_notes      TEXT                                  COMMENT '比賽備註',
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (season_id) REFERENCES seasons(id) ON DELETE SET NULL,
  FOREIGN KEY (home_team_id) REFERENCES teams(id),
  FOREIGN KEY (away_team_id) REFERENCES teams(id),
  INDEX idx_date (game_date),
  INDEX idx_season (season_id),
  INDEX idx_home_team (home_team_id),
  INDEX idx_away_team (away_team_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='比賽資料表';

-- =====================================================
-- 先發名單資料表
-- =====================================================
DROP TABLE IF EXISTS game_lineups;
CREATE TABLE game_lineups (
  id              INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  game_id         INT UNSIGNED NOT NULL               COMMENT '比賽 ID',
  team_id         INT UNSIGNED NOT NULL               COMMENT '球隊 ID',
  player_id       INT UNSIGNED NOT NULL               COMMENT '球員 ID',
  batting_order   TINYINT UNSIGNED                    COMMENT '打擊順序 (1-9, 投手可為 NULL)',
  position        VARCHAR(5) NOT NULL                 COMMENT '守備位置 (SP/RP/C/1B/...)',
  entry_inning    TINYINT UNSIGNED DEFAULT 1          COMMENT '上場局數',
  exit_inning     TINYINT UNSIGNED                    COMMENT '退場局數',
  is_starter      BOOLEAN DEFAULT TRUE                COMMENT '是否為先發',
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
  FOREIGN KEY (team_id) REFERENCES teams(id),
  FOREIGN KEY (player_id) REFERENCES players(id),
  UNIQUE KEY uk_player_game_entry (player_id, game_id, entry_inning),
  INDEX idx_game (game_id),
  INDEX idx_player (player_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='比賽先發名單';

-- =====================================================
-- 打擊成績表 (per game)
-- =====================================================
DROP TABLE IF EXISTS batting_stats;
CREATE TABLE batting_stats (
  id          INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  player_id   INT UNSIGNED NOT NULL   COMMENT '球員 ID',
  game_id     INT UNSIGNED NOT NULL   COMMENT '比賽 ID',
  team_id     INT UNSIGNED NOT NULL   COMMENT '球隊 ID',
  season_id   INT UNSIGNED            COMMENT '賽季 ID',
  -- 基礎計次數據
  pa          SMALLINT UNSIGNED DEFAULT 0  COMMENT '打席數 (Plate Appearances)',
  ab          SMALLINT UNSIGNED DEFAULT 0  COMMENT '打數 (At Bats)',
  r           TINYINT UNSIGNED DEFAULT 0   COMMENT '得分 (Runs)',
  h           TINYINT UNSIGNED DEFAULT 0   COMMENT '安打 (Hits)',
  h1b         TINYINT UNSIGNED DEFAULT 0   COMMENT '一壘安打 (Singles)',
  h2b         TINYINT UNSIGNED DEFAULT 0   COMMENT '二壘安打 (Doubles)',
  h3b         TINYINT UNSIGNED DEFAULT 0   COMMENT '三壘安打 (Triples)',
  hr          TINYINT UNSIGNED DEFAULT 0   COMMENT '全壘打 (Home Runs)',
  rbi         TINYINT UNSIGNED DEFAULT 0   COMMENT '打點 (Runs Batted In)',
  bb          TINYINT UNSIGNED DEFAULT 0   COMMENT '保送 (Walks)',
  ibb         TINYINT UNSIGNED DEFAULT 0   COMMENT '故意保送 (Intentional BB)',
  so          TINYINT UNSIGNED DEFAULT 0   COMMENT '三振 (Strikeouts)',
  hbp         TINYINT UNSIGNED DEFAULT 0   COMMENT '觸身球 (Hit By Pitch)',
  sf          TINYINT UNSIGNED DEFAULT 0   COMMENT '高飛犧牲打 (Sacrifice Flies)',
  sac         TINYINT UNSIGNED DEFAULT 0   COMMENT '犧牲觸擊 (Sacrifice Bunts)',
  sb          TINYINT UNSIGNED DEFAULT 0   COMMENT '盜壘成功 (Stolen Bases)',
  cs          TINYINT UNSIGNED DEFAULT 0   COMMENT '盜壘失敗 (Caught Stealing)',
  gdp         TINYINT UNSIGNED DEFAULT 0   COMMENT '雙殺打 (Grounded into Double Play)',
  lob         TINYINT UNSIGNED DEFAULT 0   COMMENT '殘壘 (Left on Base)',
  tb          TINYINT UNSIGNED DEFAULT 0   COMMENT '壘打數 (Total Bases)',
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE CASCADE,
  FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
  FOREIGN KEY (team_id) REFERENCES teams(id),
  FOREIGN KEY (season_id) REFERENCES seasons(id),
  UNIQUE KEY uk_player_game (player_id, game_id),
  INDEX idx_player (player_id),
  INDEX idx_game (game_id),
  INDEX idx_season (season_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='打擊成績表';

-- =====================================================
-- 投球成績表 (per game)
-- =====================================================
DROP TABLE IF EXISTS pitching_stats;
CREATE TABLE pitching_stats (
  id              INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  player_id       INT UNSIGNED NOT NULL   COMMENT '球員 ID',
  game_id         INT UNSIGNED NOT NULL   COMMENT '比賽 ID',
  team_id         INT UNSIGNED NOT NULL   COMMENT '球隊 ID',
  season_id       INT UNSIGNED            COMMENT '賽季 ID',
  -- 投手角色
  role            ENUM('SP','RP','CL') DEFAULT 'SP'  COMMENT '投手角色',
  result          ENUM('W','L','SV','HLD','BS','ND') DEFAULT 'ND' COMMENT '勝負 W/L/S/HLD/BS/ND',
  -- 基礎計次數據
  gs              TINYINT UNSIGNED DEFAULT 0   COMMENT '先發局 (Games Started)',
  cg              TINYINT UNSIGNED DEFAULT 0   COMMENT '完投 (Complete Games)',
  sho             TINYINT UNSIGNED DEFAULT 0   COMMENT '完封 (Shutouts)',
  ip_outs         SMALLINT UNSIGNED DEFAULT 0  COMMENT '投出局數 (outs: IP×3, e.g. 5.2 IP = 17)',
  bf              SMALLINT UNSIGNED DEFAULT 0  COMMENT '面對打者 (Batters Faced)',
  h               TINYINT UNSIGNED DEFAULT 0   COMMENT '被安打 (Hits Allowed)',
  r               TINYINT UNSIGNED DEFAULT 0   COMMENT '被得分 (Runs Allowed)',
  er              TINYINT UNSIGNED DEFAULT 0   COMMENT '自責分 (Earned Runs)',
  hr              TINYINT UNSIGNED DEFAULT 0   COMMENT '被全壘打 (HRs Allowed)',
  bb              TINYINT UNSIGNED DEFAULT 0   COMMENT '保送 (Walks)',
  ibb             TINYINT UNSIGNED DEFAULT 0   COMMENT '故意保送',
  so              TINYINT UNSIGNED DEFAULT 0   COMMENT '三振 (Strikeouts)',
  hbp             TINYINT UNSIGNED DEFAULT 0   COMMENT '觸身球 (Hit Batters)',
  wp              TINYINT UNSIGNED DEFAULT 0   COMMENT '暴投 (Wild Pitches)',
  bk              TINYINT UNSIGNED DEFAULT 0   COMMENT '投手犯規 (Balks)',
  pitches_thrown  SMALLINT UNSIGNED DEFAULT 0  COMMENT '總投球數',
  strikes_thrown  SMALLINT UNSIGNED DEFAULT 0  COMMENT '好球數',
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE CASCADE,
  FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
  FOREIGN KEY (team_id) REFERENCES teams(id),
  FOREIGN KEY (season_id) REFERENCES seasons(id),
  UNIQUE KEY uk_player_game (player_id, game_id),
  INDEX idx_player (player_id),
  INDEX idx_season (season_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='投球成績表';

-- =====================================================
-- 守備成績表 (per game)
-- =====================================================
DROP TABLE IF EXISTS fielding_stats;
CREATE TABLE fielding_stats (
  id          INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  player_id   INT UNSIGNED NOT NULL   COMMENT '球員 ID',
  game_id     INT UNSIGNED NOT NULL   COMMENT '比賽 ID',
  team_id     INT UNSIGNED NOT NULL   COMMENT '球隊 ID',
  season_id   INT UNSIGNED            COMMENT '賽季 ID',
  position    VARCHAR(5) NOT NULL     COMMENT '守備位置',
  inn_outs    TINYINT UNSIGNED DEFAULT 0  COMMENT '守備局數 (outs: 9 innings = 27)',
  tc          TINYINT UNSIGNED DEFAULT 0  COMMENT '守備機會 (Total Chances = PO+A+E)',
  po          TINYINT UNSIGNED DEFAULT 0  COMMENT '刺殺 (Put Outs)',
  a           TINYINT UNSIGNED DEFAULT 0  COMMENT '助殺 (Assists)',
  e           TINYINT UNSIGNED DEFAULT 0  COMMENT '失誤 (Errors)',
  dp          TINYINT UNSIGNED DEFAULT 0  COMMENT '雙殺參與 (Double Plays)',
  pb          TINYINT UNSIGNED DEFAULT 0  COMMENT '捕逸 (Passed Balls, C only)',
  sb_allowed  TINYINT UNSIGNED DEFAULT 0  COMMENT '被盜壘 (Stolen Bases Allowed, C)',
  cs_caught   TINYINT UNSIGNED DEFAULT 0  COMMENT '阻殺盜壘 (Caught Stealing, C)',
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE CASCADE,
  FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
  FOREIGN KEY (team_id) REFERENCES teams(id),
  FOREIGN KEY (season_id) REFERENCES seasons(id),
  INDEX idx_player (player_id),
  INDEX idx_game (game_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='守備成績表';

-- =====================================================
-- 傷病紀錄表 (MLB IL Standards)
-- =====================================================
DROP TABLE IF EXISTS injury_logs;
CREATE TABLE injury_logs (
  id                  INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  player_id           INT UNSIGNED NOT NULL,
  il_type             ENUM('none','il_7','il_10','il_15','il_60','bereavement','paternity','restricted','military','voluntary_retired') DEFAULT 'none' COMMENT 'IL 類型',
  injury_type         VARCHAR(100)     COMMENT '傷病類型 (e.g. 旋轉肌撕裂)',
  body_part           VARCHAR(100)     COMMENT '受傷部位',
  injury_description  TEXT             COMMENT '詳細描述',
  injury_date         DATE             COMMENT '受傷日期',
  il_start_date       DATE             COMMENT '掛傷停日期',
  expected_return_date DATE            COMMENT '預計復出日期',
  actual_return_date  DATE             COMMENT '實際復出日期',
  is_recurring        BOOLEAN DEFAULT FALSE COMMENT '是否為舊傷復發',
  rehab_assignment    BOOLEAN DEFAULT FALSE COMMENT '是否有復健賽',
  rehab_team          VARCHAR(100)     COMMENT '復健賽球隊名稱',
  recorded_by         VARCHAR(100)     COMMENT '記錄人員',
  notes               TEXT,
  created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE CASCADE,
  INDEX idx_player (player_id),
  INDEX idx_il_type (il_type),
  INDEX idx_dates (il_start_date, expected_return_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='傷病紀錄表';

-- =====================================================
-- 訓練日誌表
-- =====================================================
DROP TABLE IF EXISTS training_logs;
CREATE TABLE training_logs (
  id              INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  player_id       INT UNSIGNED NOT NULL,
  log_date        DATE NOT NULL                COMMENT '訓練日期',
  type            ENUM('batting','pitching','fielding','conditioning','speed','recovery','team_practice','bullpen','bp','scrimmage','other') NOT NULL COMMENT '訓練類型',
  duration_min    SMALLINT UNSIGNED            COMMENT '訓練時長 (分鐘)',
  intensity       ENUM('low','medium','high') DEFAULT 'medium' COMMENT '強度',
  notes           TEXT                         COMMENT '訓練內容說明',
  recorded_by     VARCHAR(100)                 COMMENT '記錄人員',
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE CASCADE,
  INDEX idx_player_date (player_id, log_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='訓練日誌表';

-- =====================================================
-- 球員評估表 (Coach scouting)
-- =====================================================
DROP TABLE IF EXISTS player_evaluations;
CREATE TABLE player_evaluations (
  id              INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  player_id       INT UNSIGNED NOT NULL,
  eval_date       DATE NOT NULL               COMMENT '評估日期',
  evaluator       VARCHAR(100)                COMMENT '評估者 (教練/球探)',
  -- 評分 (1-80 MLB Scout Scale)
  hit_tool        TINYINT UNSIGNED            COMMENT '打擊能力 (1-80)',
  power_tool      TINYINT UNSIGNED            COMMENT '長打能力 (1-80)',
  run_tool        TINYINT UNSIGNED            COMMENT '速度 (1-80)',
  arm_tool        TINYINT UNSIGNED            COMMENT '臂力 (1-80)',
  field_tool      TINYINT UNSIGNED            COMMENT '守備 (1-80)',
  overall_grade   TINYINT UNSIGNED            COMMENT '綜合評分 (1-80)',
  future_potential ENUM('role_player','starter','allstar','franchise') COMMENT '發展潛力評估',
  strengths       TEXT                        COMMENT '優點',
  weaknesses      TEXT                        COMMENT '待改進',
  recommendation  TEXT                        COMMENT '建議',
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE CASCADE,
  INDEX idx_player (player_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='球員評估表';

SET FOREIGN_KEY_CHECKS = 1;
