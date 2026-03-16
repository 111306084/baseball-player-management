const { query, queryOne } = require('../config/database');

// GET /api/players
async function getAll(req, res, next) {
  try {
    const { team_id, position, status, search } = req.query;
    let sql = `
      SELECT p.*, t.name AS team_name, t.abbreviation AS team_abbr
      FROM players p
      LEFT JOIN teams t ON p.team_id = t.id
      WHERE 1=1`;
    const params = [];
    if (team_id) { sql += ' AND p.team_id = ?'; params.push(team_id); }
    if (position) { sql += ' AND p.primary_position = ?'; params.push(position); }
    if (status)   { sql += ' AND p.status = ?'; params.push(status); }
    if (search)   { sql += ' AND p.full_name LIKE ?'; params.push(`%${search}%`); }
    sql += ' ORDER BY p.jersey_number ASC';
    const players = await query(sql, params);
    res.json({ success: true, data: players });
  } catch (e) { next(e); }
}

// GET /api/players/:id
async function getOne(req, res, next) {
  try {
    const player = await queryOne(`
      SELECT p.*, t.name AS team_name, t.abbreviation AS team_abbr
      FROM players p LEFT JOIN teams t ON p.team_id = t.id
      WHERE p.id = ?`, [req.params.id]);
    if (!player) return res.status(404).json({ success: false, message: 'Player not found' });

    // 附上當前賽季打擊/投球數據
    const [batting, pitching, fielding, injuries, trainings, evaluations] = await Promise.all([
      query(`SELECT * FROM v_season_batting  WHERE player_id = ? ORDER BY season DESC LIMIT 5`, [req.params.id]),
      query(`SELECT * FROM v_season_pitching WHERE player_id = ? ORDER BY season DESC LIMIT 5`, [req.params.id]),
      query(`SELECT * FROM v_season_fielding WHERE player_id = ? ORDER BY season DESC LIMIT 5`, [req.params.id]),
      query(`SELECT * FROM injury_logs WHERE player_id = ? ORDER BY created_at DESC LIMIT 10`, [req.params.id]),
      query(`SELECT * FROM training_logs WHERE player_id = ? ORDER BY log_date DESC LIMIT 20`, [req.params.id]),
      query(`SELECT * FROM player_evaluations WHERE player_id = ? ORDER BY eval_date DESC LIMIT 5`, [req.params.id]),
    ]);

    res.json({ success: true, data: { ...player, batting, pitching, fielding, injuries, trainings, evaluations } });
  } catch (e) { next(e); }
}

// POST /api/players
async function create(req, res, next) {
  try {
    const fields = ['team_id','full_name','jersey_number','primary_position','bats','throws',
                    'birth_date','birth_place','nationality','height_cm','weight_kg',
                    'pro_debut_date','agent','contract_type','annual_salary','status','photo_url','bio','notes'];
    const vals = fields.map(f => req.body[f] ?? null);
    const [result] = await (await require('../config/database').pool.execute(
      `INSERT INTO players (${fields.join(',')}) VALUES (${fields.map(() => '?').join(',')})`, vals
    ));
    const created = await queryOne('SELECT * FROM players WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, data: created });
  } catch (e) { next(e); }
}

// PUT /api/players/:id
async function update(req, res, next) {
  try {
    const allowed = ['team_id','full_name','jersey_number','primary_position','bats','throws',
                     'birth_date','birth_place','nationality','height_cm','weight_kg',
                     'pro_debut_date','agent','contract_type','annual_salary','status','photo_url','bio','notes'];
    const updates = Object.entries(req.body).filter(([k]) => allowed.includes(k));
    if (!updates.length) return res.status(400).json({ success: false, message: 'No valid fields' });

    const sql = `UPDATE players SET ${updates.map(([k]) => `${k}=?`).join(',')} WHERE id=?`;
    await query(sql, [...updates.map(([, v]) => v), req.params.id]);
    const updated = await queryOne('SELECT * FROM players WHERE id = ?', [req.params.id]);
    res.json({ success: true, data: updated });
  } catch (e) { next(e); }
}

// DELETE /api/players/:id
async function remove(req, res, next) {
  try {
    const player = await queryOne('SELECT id FROM players WHERE id = ?', [req.params.id]);
    if (!player) return res.status(404).json({ success: false, message: 'Player not found' });
    await query('DELETE FROM players WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Player deleted' });
  } catch (e) { next(e); }
}

// GET /api/players/:id/game-log  (per-game batting + pitching)
async function getGameLog(req, res, next) {
  try {
    const { season } = req.query;
    const batting = await query(`
      SELECT b.*, g.game_date, g.home_score, g.away_score, g.status AS game_status,
             ht.name AS home_team, at.name AS away_team
      FROM batting_stats b
      JOIN games g ON b.game_id = g.id
      JOIN teams ht ON g.home_team_id = ht.id
      JOIN teams at ON g.away_team_id = at.id
      WHERE b.player_id = ? ${season ? 'AND YEAR(g.game_date)=?' : ''}
      ORDER BY g.game_date DESC`,
      season ? [req.params.id, season] : [req.params.id]);

    const pitching = await query(`
      SELECT ps.*, g.game_date,
             ht.name AS home_team, at.name AS away_team
      FROM pitching_stats ps
      JOIN games g ON ps.game_id = g.id
      JOIN teams ht ON g.home_team_id = ht.id
      JOIN teams at ON g.away_team_id = at.id
      WHERE ps.player_id = ? ${season ? 'AND YEAR(g.game_date)=?' : ''}
      ORDER BY g.game_date DESC`,
      season ? [req.params.id, season] : [req.params.id]);

    res.json({ success: true, data: { batting, pitching } });
  } catch (e) { next(e); }
}

module.exports = { getAll, getOne, create, update, remove, getGameLog };
