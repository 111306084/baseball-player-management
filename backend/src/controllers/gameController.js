const { query, queryOne, pool } = require('../config/database');

// GET /api/games
async function getAll(req, res, next) {
  try {
    const { season, team_id, status, from, to } = req.query;
    let sql = `
      SELECT g.*,
             ht.name AS home_team_name, ht.abbreviation AS home_abbr,
             at.name AS away_team_name, at.abbreviation AS away_abbr,
             s.year  AS season_year
      FROM games g
      JOIN teams ht ON g.home_team_id = ht.id
      JOIN teams at ON g.away_team_id = at.id
      LEFT JOIN seasons s ON g.season_id = s.id
      WHERE 1=1`;
    const params = [];
    if (season)  { sql += ' AND s.year = ?'; params.push(season); }
    if (team_id) { sql += ' AND (g.home_team_id = ? OR g.away_team_id = ?)'; params.push(team_id, team_id); }
    if (status)  { sql += ' AND g.status = ?'; params.push(status); }
    if (from)    { sql += ' AND g.game_date >= ?'; params.push(from); }
    if (to)      { sql += ' AND g.game_date <= ?'; params.push(to); }
    sql += ' ORDER BY g.game_date DESC, g.game_time DESC';
    const games = await query(sql, params);
    res.json({ success: true, data: games });
  } catch (e) { next(e); }
}

// GET /api/games/:id
async function getOne(req, res, next) {
  try {
    const game = await queryOne(`
      SELECT g.*,
             ht.name AS home_team_name, ht.abbreviation AS home_abbr,
             at.name AS away_team_name, at.abbreviation AS away_abbr
      FROM games g
      JOIN teams ht ON g.home_team_id = ht.id
      JOIN teams at ON g.away_team_id = at.id
      WHERE g.id = ?`, [req.params.id]);
    if (!game) return res.status(404).json({ success: false, message: 'Game not found' });

    const [lineups, batting, pitching, fielding] = await Promise.all([
      query(`
        SELECT gl.*, p.full_name, p.jersey_number, p.primary_position, t.name AS team_name
        FROM game_lineups gl
        JOIN players p ON gl.player_id = p.id
        JOIN teams t ON gl.team_id = t.id
        WHERE gl.game_id = ?
        ORDER BY gl.team_id, gl.batting_order`, [req.params.id]),
      query(`
        SELECT b.*, p.full_name, p.jersey_number
        FROM batting_stats b JOIN players p ON b.player_id = p.id
        WHERE b.game_id = ? ORDER BY p.jersey_number`, [req.params.id]),
      query(`
        SELECT ps.*, p.full_name, p.jersey_number
        FROM pitching_stats ps JOIN players p ON ps.player_id = p.id
        WHERE ps.game_id = ? ORDER BY ps.id`, [req.params.id]),
      query(`
        SELECT fs.*, p.full_name, p.jersey_number
        FROM fielding_stats fs JOIN players p ON fs.player_id = p.id
        WHERE fs.game_id = ? ORDER BY p.jersey_number`, [req.params.id]),
    ]);

    res.json({ success: true, data: { ...game, lineups, batting, pitching, fielding } });
  } catch (e) { next(e); }
}

// POST /api/games
async function create(req, res, next) {
  try {
    const { season_id, home_team_id, away_team_id, game_date, game_time, venue,
            home_score, away_score, innings_played, status, attendance, weather,
            temperature_c, wind_speed_kph, game_notes } = req.body;
    const [result] = await pool.execute(
      `INSERT INTO games (season_id,home_team_id,away_team_id,game_date,game_time,venue,
                          home_score,away_score,innings_played,status,attendance,weather,
                          temperature_c,wind_speed_kph,game_notes)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [season_id, home_team_id, away_team_id, game_date, game_time||null, venue||null,
       home_score||0, away_score||0, innings_played||9, status||'scheduled',
       attendance||null, weather||null, temperature_c||null, wind_speed_kph||null, game_notes||null]);
    const created = await queryOne('SELECT * FROM games WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, data: created });
  } catch (e) { next(e); }
}

// PUT /api/games/:id
async function update(req, res, next) {
  try {
    const allowed = ['season_id','home_score','away_score','innings_played','status',
                     'attendance','weather','temperature_c','wind_speed_kph','game_notes',
                     'game_date','game_time','venue'];
    const updates = Object.entries(req.body).filter(([k]) => allowed.includes(k));
    if (!updates.length) return res.status(400).json({ success: false, message: 'No valid fields' });
    await query(
      `UPDATE games SET ${updates.map(([k]) => `${k}=?`).join(',')} WHERE id=?`,
      [...updates.map(([, v]) => v), req.params.id]);
    const updated = await queryOne('SELECT * FROM games WHERE id = ?', [req.params.id]);
    res.json({ success: true, data: updated });
  } catch (e) { next(e); }
}

// DELETE /api/games/:id
async function remove(req, res, next) {
  try {
    await query('DELETE FROM games WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Game deleted' });
  } catch (e) { next(e); }
}

// POST /api/games/:id/lineup
async function upsertLineup(req, res, next) {
  try {
    const { entries } = req.body; // array of lineup entries
    // Delete old lineups for team in this game
    if (entries?.length) {
      await query('DELETE FROM game_lineups WHERE game_id = ? AND team_id = ?',
                  [req.params.id, entries[0].team_id]);
      for (const e of entries) {
        await pool.execute(
          `INSERT INTO game_lineups (game_id,team_id,player_id,batting_order,position,entry_inning,is_starter)
           VALUES (?,?,?,?,?,?,?)`,
          [req.params.id, e.team_id, e.player_id, e.batting_order||null,
           e.position, e.entry_inning||1, e.is_starter !== false]);
      }
    }
    const lineup = await query(`
      SELECT gl.*, p.full_name, p.jersey_number
      FROM game_lineups gl JOIN players p ON gl.player_id = p.id
      WHERE gl.game_id = ? ORDER BY gl.batting_order`, [req.params.id]);
    res.json({ success: true, data: lineup });
  } catch (e) { next(e); }
}

module.exports = { getAll, getOne, create, update, remove, upsertLineup };
