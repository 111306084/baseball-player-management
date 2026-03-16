-- =====================================================
-- Computed Stats Views (MLB Standard Formulas)
-- =====================================================

-- =====================================================
-- 賽季打擊統計總表 VIEW
-- 計算: BA / OBP / SLG / OPS / ISO / BABIP / wOBA
-- =====================================================
DROP VIEW IF EXISTS v_season_batting;
CREATE VIEW v_season_batting AS
SELECT
  p.id                              AS player_id,
  p.full_name,
  p.jersey_number,
  p.primary_position,
  p.bats,
  t.id                              AS team_id,
  t.name                            AS team_name,
  t.abbreviation                    AS team_abbr,
  s.year                            AS season,
  -- 計次數據
  COUNT(b.game_id)                  AS G,
  SUM(b.pa)                         AS PA,
  SUM(b.ab)                         AS AB,
  SUM(b.r)                          AS R,
  SUM(b.h)                          AS H,
  SUM(b.h1b)                        AS H1B,
  SUM(b.h2b)                        AS `2B`,
  SUM(b.h3b)                        AS `3B`,
  SUM(b.hr)                         AS HR,
  SUM(b.rbi)                        AS RBI,
  SUM(b.bb)                         AS BB,
  SUM(b.ibb)                        AS IBB,
  SUM(b.so)                         AS SO,
  SUM(b.hbp)                        AS HBP,
  SUM(b.sf)                         AS SF,
  SUM(b.sac)                        AS SAC,
  SUM(b.sb)                         AS SB,
  SUM(b.cs)                         AS CS,
  SUM(b.gdp)                        AS GDP,
  SUM(b.tb)                         AS TB,
  -- 打擊率 BA = H / AB
  ROUND(SUM(b.h) / NULLIF(SUM(b.ab), 0), 3)  AS BA,
  -- 上壘率 OBP = (H+BB+HBP) / (AB+BB+HBP+SF)
  ROUND(
    (SUM(b.h) + SUM(b.bb) + SUM(b.hbp)) /
    NULLIF(SUM(b.ab) + SUM(b.bb) + SUM(b.hbp) + SUM(b.sf), 0),
    3
  )                                           AS OBP,
  -- 長打率 SLG = TB / AB
  ROUND(SUM(b.tb) / NULLIF(SUM(b.ab), 0), 3) AS SLG,
  -- OPS = OBP + SLG
  ROUND(
    (SUM(b.h) + SUM(b.bb) + SUM(b.hbp)) /
    NULLIF(SUM(b.ab) + SUM(b.bb) + SUM(b.hbp) + SUM(b.sf), 0)
    +
    SUM(b.tb) / NULLIF(SUM(b.ab), 0),
    3
  )                                           AS OPS,
  -- 孤立長打率 ISO = SLG - BA
  ROUND(
    SUM(b.tb) / NULLIF(SUM(b.ab), 0) -
    SUM(b.h) / NULLIF(SUM(b.ab), 0),
    3
  )                                           AS ISO,
  -- BABIP = (H - HR) / (AB - SO - HR + SF)
  ROUND(
    (SUM(b.h) - SUM(b.hr)) /
    NULLIF(SUM(b.ab) - SUM(b.so) - SUM(b.hr) + SUM(b.sf), 0),
    3
  )                                           AS BABIP,
  -- wOBA (2024 weights: BB=0.690, HBP=0.722, 1B=0.880, 2B=1.254, 3B=1.588, HR=2.031)
  ROUND(
    (0.690 * (SUM(b.bb) - SUM(b.ibb)) +
     0.722 * SUM(b.hbp) +
     0.880 * SUM(b.h1b) +
     1.254 * SUM(b.h2b) +
     1.588 * SUM(b.h3b) +
     2.031 * SUM(b.hr))
    / NULLIF(SUM(b.ab) + SUM(b.bb) - SUM(b.ibb) + SUM(b.sf) + SUM(b.hbp), 0),
    3
  )                                           AS wOBA,
  -- 盜壘成功率 SB%
  ROUND(
    SUM(b.sb) / NULLIF(SUM(b.sb) + SUM(b.cs), 0) * 100,
    1
  )                                           AS SB_PCT
FROM players p
JOIN batting_stats b ON p.id = b.player_id
JOIN teams t ON p.team_id = t.id
LEFT JOIN seasons s ON b.season_id = s.id
GROUP BY p.id, p.full_name, p.jersey_number, p.primary_position, p.bats,
         t.id, t.name, t.abbreviation, s.year;

-- =====================================================
-- 賽季投球統計總表 VIEW
-- 計算: ERA / WHIP / K9 / BB9 / K_BB / FIP
-- =====================================================
DROP VIEW IF EXISTS v_season_pitching;
CREATE VIEW v_season_pitching AS
SELECT
  p.id                              AS player_id,
  p.full_name,
  p.jersey_number,
  p.primary_position,
  p.throws,
  t.id                              AS team_id,
  t.name                            AS team_name,
  t.abbreviation                    AS team_abbr,
  s.year                            AS season,
  -- 勝負紀錄
  COUNT(ps.game_id)                 AS G,
  SUM(ps.gs)                        AS GS,
  SUM(CASE WHEN ps.result='W'   THEN 1 ELSE 0 END) AS W,
  SUM(CASE WHEN ps.result='L'   THEN 1 ELSE 0 END) AS L,
  SUM(CASE WHEN ps.result='SV'  THEN 1 ELSE 0 END) AS SV,
  SUM(CASE WHEN ps.result='HLD' THEN 1 ELSE 0 END) AS HLD,
  SUM(CASE WHEN ps.result='BS'  THEN 1 ELSE 0 END) AS BS,
  SUM(ps.cg)                        AS CG,
  SUM(ps.sho)                       AS SHO,
  -- IP (換算：outs / 3，顯示格式如 5.2)
  SUM(ps.ip_outs)                   AS IP_OUTS,
  CONCAT(
    FLOOR(SUM(ps.ip_outs)/3), '.',
    MOD(SUM(ps.ip_outs), 3)
  )                                 AS IP,
  SUM(ps.bf)                        AS BF,
  SUM(ps.h)                         AS H,
  SUM(ps.r)                         AS R,
  SUM(ps.er)                        AS ER,
  SUM(ps.hr)                        AS HR,
  SUM(ps.bb)                        AS BB,
  SUM(ps.ibb)                       AS IBB,
  SUM(ps.so)                        AS SO,
  SUM(ps.hbp)                       AS HBP,
  SUM(ps.wp)                        AS WP,
  SUM(ps.pitches_thrown)            AS PITCHES,
  SUM(ps.strikes_thrown)            AS STRIKES,
  -- ERA = (ER × 9) / IP (IP in outs / 3)
  ROUND(
    (SUM(ps.er) * 27) / NULLIF(SUM(ps.ip_outs), 0),
    2
  )                                 AS ERA,
  -- WHIP = (BB + H) / IP
  ROUND(
    (SUM(ps.bb) + SUM(ps.h)) * 3 / NULLIF(SUM(ps.ip_outs), 0),
    3
  )                                 AS WHIP,
  -- K/9 = SO × 27 / ip_outs
  ROUND(SUM(ps.so) * 27 / NULLIF(SUM(ps.ip_outs), 0), 2) AS K9,
  -- BB/9
  ROUND(SUM(ps.bb) * 27 / NULLIF(SUM(ps.ip_outs), 0), 2) AS BB9,
  -- K/BB
  ROUND(SUM(ps.so) / NULLIF(SUM(ps.bb), 0), 2)           AS K_BB,
  -- H/9
  ROUND(SUM(ps.h) * 27 / NULLIF(SUM(ps.ip_outs), 0), 2)  AS H9,
  -- HR/9
  ROUND(SUM(ps.hr) * 27 / NULLIF(SUM(ps.ip_outs), 0), 2) AS HR9,
  -- FIP = (13×HR + 3×(BB+HBP) - 2×SO) / IP + FIP_constant (use 3.10 as placeholder)
  ROUND(
    ((13 * SUM(ps.hr)) + (3 * (SUM(ps.bb) + SUM(ps.hbp))) - (2 * SUM(ps.so)))
    * 3 / NULLIF(SUM(ps.ip_outs), 0) + 3.10,
    2
  )                                 AS FIP,
  -- Strike%
  ROUND(
    SUM(ps.strikes_thrown) / NULLIF(SUM(ps.pitches_thrown), 0) * 100,
    1
  )                                 AS STRIKE_PCT
FROM players p
JOIN pitching_stats ps ON p.id = ps.player_id
JOIN teams t ON p.team_id = t.id
LEFT JOIN seasons s ON ps.season_id = s.id
GROUP BY p.id, p.full_name, p.jersey_number, p.primary_position, p.throws,
         t.id, t.name, t.abbreviation, s.year;

-- =====================================================
-- 賽季守備統計總表 VIEW
-- 計算: FldPct / Range Factor
-- =====================================================
DROP VIEW IF EXISTS v_season_fielding;
CREATE VIEW v_season_fielding AS
SELECT
  p.id                              AS player_id,
  p.full_name,
  p.jersey_number,
  t.name                            AS team_name,
  s.year                            AS season,
  fs.position,
  COUNT(fs.game_id)                 AS G,
  SUM(fs.inn_outs)                  AS INN_OUTS,
  CONCAT(FLOOR(SUM(fs.inn_outs)/3),'.',MOD(SUM(fs.inn_outs),3)) AS INN,
  SUM(fs.tc)                        AS TC,
  SUM(fs.po)                        AS PO,
  SUM(fs.a)                         AS A,
  SUM(fs.e)                         AS E,
  SUM(fs.dp)                        AS DP,
  SUM(fs.pb)                        AS PB,
  SUM(fs.sb_allowed)                AS SB_ALLOWED,
  SUM(fs.cs_caught)                 AS CS_CAUGHT,
  -- 守備率 FldPct = (PO+A) / (PO+A+E)
  ROUND(
    (SUM(fs.po) + SUM(fs.a)) / NULLIF(SUM(fs.po) + SUM(fs.a) + SUM(fs.e), 0),
    3
  )                                 AS FLD_PCT,
  -- CS% (捕手阻殺率)
  ROUND(
    SUM(fs.cs_caught) / NULLIF(SUM(fs.sb_allowed) + SUM(fs.cs_caught), 0) * 100,
    1
  )                                 AS CS_PCT
FROM players p
JOIN fielding_stats fs ON p.id = fs.player_id
JOIN teams t ON p.team_id = t.id
LEFT JOIN seasons s ON fs.season_id = s.id
GROUP BY p.id, p.full_name, p.jersey_number, t.name, s.year, fs.position;

-- =====================================================
-- 球員綜合狀態 VIEW (for dashboard)
-- =====================================================
DROP VIEW IF EXISTS v_player_overview;
CREATE VIEW v_player_overview AS
SELECT
  p.id,
  p.full_name,
  p.jersey_number,
  p.primary_position,
  p.bats,
  p.throws,
  p.status,
  p.nationality,
  p.birth_date,
  TIMESTAMPDIFF(YEAR, p.birth_date, CURDATE())   AS age,
  p.height_cm,
  p.weight_kg,
  p.photo_url,
  t.id                                           AS team_id,
  t.name                                         AS team_name,
  t.abbreviation                                 AS team_abbr,
  -- 當前賽季打擊數據 (最新賽季)
  bat.G   AS bat_G,
  bat.PA  AS bat_PA,
  bat.AB  AS bat_AB,
  bat.H   AS bat_H,
  bat.HR  AS bat_HR,
  bat.RBI AS bat_RBI,
  bat.BA  AS bat_BA,
  bat.OBP AS bat_OBP,
  bat.SLG AS bat_SLG,
  bat.OPS AS bat_OPS,
  -- 當前賽季投球數據 (最新賽季)
  pit.G   AS pit_G,
  pit.W   AS pit_W,
  pit.L   AS pit_L,
  pit.SV  AS pit_SV,
  pit.IP  AS pit_IP,
  pit.SO  AS pit_SO,
  pit.ERA AS pit_ERA,
  pit.WHIP AS pit_WHIP,
  -- 最新傷病狀態
  inj.il_type        AS current_il,
  inj.injury_type    AS current_injury,
  inj.expected_return_date AS expected_return
FROM players p
LEFT JOIN teams t ON p.team_id = t.id
LEFT JOIN v_season_batting bat ON p.id = bat.player_id
  AND bat.season = YEAR(CURDATE())
LEFT JOIN v_season_pitching pit ON p.id = pit.player_id
  AND pit.season = YEAR(CURDATE())
LEFT JOIN injury_logs inj ON p.id = inj.player_id
  AND inj.actual_return_date IS NULL
  AND inj.il_type != 'none';
