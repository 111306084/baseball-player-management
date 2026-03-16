const { query, queryOne, pool } = require('../config/database');

// ===================== BATTING =====================

// GET /api/stats/batting?season=&team_id=&player_id=
async function getBatting(req, res, next) {
  try {
    const { season, team_id, player_id } = req.query;
    let sql = 'SELECT * FROM v_season_batting WHERE 1=1';
    const params = [];
    if (season)    { sql += ' AND season = ?'; params.push(season); }
    if (team_id)   { sql += ' AND team_id = ?'; params.push(team_id); }
    if (player_id) { sql += ' AND player_id = ?'; params.push(player_id); }
    sql += ' ORDER BY OPS DESC';
    const rows = await query(sql, params);
    res.json({ success: true, data: rows });
  } catch (e) { next(e); }
}

// POST /api/stats/batting  (create or upsert per-game batting)
async function upsertBatting(req, res, next) {
  try {
    const { player_id, game_id, team_id, season_id, ...stats } = req.body;
    // TB auto-calc if not provided
    if (stats.tb == null) {
      const h1b = +(stats.h1b||0), h2b = +(stats.h2b||0), h3b = +(stats.h3b||0), hr = +(stats.hr||0);
      stats.tb = h1b + 2*h2b + 3*h3b + 4*hr;
    }
    const fields = ['player_id','game_id','team_id','season_id','pa','ab','r','h','h1b','h2b','h3b',
                    'hr','rbi','bb','ibb','so','hbp','sf','sac','sb','cs','gdp','lob','tb'];
    const values = [player_id, game_id, team_id, season_id,
                    ...['pa','ab','r','h','h1b','h2b','h3b','hr','rbi','bb','ibb','so','hbp','sf','sac','sb','cs','gdp','lob','tb']
                      .map(f => stats[f] ?? 0)];
    const updates = fields.slice(4).map(f => `${f}=VALUES(${f})`).join(',');
    await pool.execute(
      `INSERT INTO batting_stats (${fields.join(',')}) VALUES (${fields.map(()=>'?').join(',')})
       ON DUPLICATE KEY UPDATE ${updates}`, values);
    res.json({ success: true, message: 'Batting stats saved' });
  } catch (e) { next(e); }
}

// DELETE /api/stats/batting/:id
async function deleteBatting(req, res, next) {
  try {
    await query('DELETE FROM batting_stats WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Batting stat deleted' });
  } catch (e) { next(e); }
}

// ===================== PITCHING =====================

async function getPitching(req, res, next) {
  try {
    const { season, team_id, player_id } = req.query;
    let sql = 'SELECT * FROM v_season_pitching WHERE 1=1';
    const params = [];
    if (season)    { sql += ' AND season = ?'; params.push(season); }
    if (team_id)   { sql += ' AND team_id = ?'; params.push(team_id); }
    if (player_id) { sql += ' AND player_id = ?'; params.push(player_id); }
    sql += ' ORDER BY ERA ASC';
    const rows = await query(sql, params);
    res.json({ success: true, data: rows });
  } catch (e) { next(e); }
}

async function upsertPitching(req, res, next) {
  try {
    const { player_id, game_id, team_id, season_id, ...stats } = req.body;
    const fields = ['player_id','game_id','team_id','season_id','role','result','gs','cg','sho',
                    'ip_outs','bf','h','r','er','hr','bb','ibb','so','hbp','wp','bk',
                    'pitches_thrown','strikes_thrown'];
    const values = [player_id, game_id, team_id, season_id,
                    stats.role||'SP', stats.result||'ND',
                    ...['gs','cg','sho','ip_outs','bf','h','r','er','hr','bb','ibb','so','hbp','wp','bk',
                        'pitches_thrown','strikes_thrown'].map(f => stats[f] ?? 0)];
    const updates = fields.slice(4).map(f => `${f}=VALUES(${f})`).join(',');
    await pool.execute(
      `INSERT INTO pitching_stats (${fields.join(',')}) VALUES (${fields.map(()=>'?').join(',')})
       ON DUPLICATE KEY UPDATE ${updates}`, values);
    res.json({ success: true, message: 'Pitching stats saved' });
  } catch (e) { next(e); }
}

async function deletePitching(req, res, next) {
  try {
    await query('DELETE FROM pitching_stats WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Pitching stat deleted' });
  } catch (e) { next(e); }
}

// ===================== FIELDING =====================

async function getFielding(req, res, next) {
  try {
    const { season, team_id, player_id } = req.query;
    let sql = 'SELECT * FROM v_season_fielding WHERE 1=1';
    const params = [];
    if (season)    { sql += ' AND season = ?'; params.push(season); }
    if (team_id)   { sql += ' AND team_id = ?'; params.push(team_id); }
    if (player_id) { sql += ' AND player_id = ?'; params.push(player_id); }
    sql += ' ORDER BY FLD_PCT DESC';
    const rows = await query(sql, params);
    res.json({ success: true, data: rows });
  } catch (e) { next(e); }
}

async function upsertFielding(req, res, next) {
  try {
    const { player_id, game_id, team_id, season_id, ...stats } = req.body;
    const tc = +(stats.po||0) + +(stats.a||0) + +(stats.e||0);
    const fields = ['player_id','game_id','team_id','season_id','position',
                    'inn_outs','tc','po','a','e','dp','pb','sb_allowed','cs_caught'];
    const values = [player_id, game_id, team_id, season_id, stats.position||'',
                    stats.inn_outs||0, tc,
                    ...['po','a','e','dp','pb','sb_allowed','cs_caught'].map(f => stats[f] ?? 0)];
    await pool.execute(
      `INSERT INTO fielding_stats (${fields.join(',')}) VALUES (${fields.map(()=>'?').join(',')})
       ON DUPLICATE KEY UPDATE tc=VALUES(tc),po=VALUES(po),a=VALUES(a),e=VALUES(e),
       dp=VALUES(dp),pb=VALUES(pb),sb_allowed=VALUES(sb_allowed),cs_caught=VALUES(cs_caught)`,
      values);
    res.json({ success: true, message: 'Fielding stats saved' });
  } catch (e) { next(e); }
}

// ===================== LEADERBOARDS =====================
async function getLeaderboard(req, res, next) {
  try {
    const { season = new Date().getFullYear(), type = 'batting', stat = 'OPS', limit = 10 } = req.query;
    const view = type === 'pitching' ? 'v_season_pitching' :
                 type === 'fielding' ? 'v_season_fielding' : 'v_season_batting';
    // Whitelist allowed columns
    const battingCols  = ['BA','OBP','SLG','OPS','HR','RBI','H','SB','wOBA','ISO','BABIP'];
    const pitchingCols = ['ERA','WHIP','SO','W','SV','K9','BB9','K_BB','FIP'];
    const fieldingCols = ['FLD_PCT','DP','CS_PCT'];
    const allowed = type === 'pitching' ? pitchingCols :
                    type === 'fielding' ? fieldingCols : battingCols;
    if (!allowed.includes(stat.toUpperCase())) {
      return res.status(400).json({ success: false, message: 'Invalid stat column' });
    }
    const order = type === 'pitching' && ['ERA','WHIP','BB9'].includes(stat) ? 'ASC' : 'DESC';
    const rows = await query(
      `SELECT * FROM ${view} WHERE season = ? AND ${stat} IS NOT NULL
       ORDER BY ${stat} ${order} LIMIT ?`, [season, +limit]);
    res.json({ success: true, data: rows });
  } catch (e) { next(e); }
}

module.exports = {
  getBatting, upsertBatting, deleteBatting,
  getPitching, upsertPitching, deletePitching,
  getFielding, upsertFielding,
  getLeaderboard,
};
