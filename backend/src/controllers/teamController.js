const { query, queryOne, pool } = require('../config/database');

async function getAll(req, res, next) {
  try {
    const teams = await query('SELECT * FROM teams ORDER BY name');
    res.json({ success: true, data: teams });
  } catch (e) { next(e); }
}

async function getOne(req, res, next) {
  try {
    const team = await queryOne('SELECT * FROM teams WHERE id = ?', [req.params.id]);
    if (!team) return res.status(404).json({ success: false, message: 'Team not found' });
    const players = await query(
      'SELECT * FROM players WHERE team_id = ? ORDER BY jersey_number', [req.params.id]);
    res.json({ success: true, data: { ...team, players } });
  } catch (e) { next(e); }
}

async function create(req, res, next) {
  try {
    const { name, abbreviation, league, division, stadium, city, founded_year, head_coach, logo_url, notes } = req.body;
    const [result] = await pool.execute(
      `INSERT INTO teams (name,abbreviation,league,division,stadium,city,founded_year,head_coach,logo_url,notes)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [name, abbreviation||null, league||null, division||null, stadium||null, city||null,
       founded_year||null, head_coach||null, logo_url||null, notes||null]);
    const created = await queryOne('SELECT * FROM teams WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, data: created });
  } catch (e) { next(e); }
}

async function update(req, res, next) {
  try {
    const allowed = ['name','abbreviation','league','division','stadium','city',
                     'founded_year','head_coach','logo_url','notes'];
    const updates = Object.entries(req.body).filter(([k]) => allowed.includes(k));
    if (!updates.length) return res.status(400).json({ success: false, message: 'No valid fields' });
    await query(
      `UPDATE teams SET ${updates.map(([k]) => `${k}=?`).join(',')} WHERE id=?`,
      [...updates.map(([, v]) => v), req.params.id]);
    const updated = await queryOne('SELECT * FROM teams WHERE id = ?', [req.params.id]);
    res.json({ success: true, data: updated });
  } catch (e) { next(e); }
}

async function remove(req, res, next) {
  try {
    await query('DELETE FROM teams WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Team deleted' });
  } catch (e) { next(e); }
}

// GET /api/teams/:id/roster
async function getRoster(req, res, next) {
  try {
    const { status } = req.query;
    let sql = `
      SELECT p.*,
             TIMESTAMPDIFF(YEAR, p.birth_date, CURDATE()) AS age,
             inj.il_type AS current_il, inj.expected_return_date
      FROM players p
      LEFT JOIN injury_logs inj ON p.id = inj.player_id
        AND inj.actual_return_date IS NULL AND inj.il_type != 'none'
      WHERE p.team_id = ?`;
    const params = [req.params.id];
    if (status) { sql += ' AND p.status = ?'; params.push(status); }
    sql += ' ORDER BY p.primary_position, p.jersey_number';
    const roster = await query(sql, params);
    res.json({ success: true, data: roster });
  } catch (e) { next(e); }
}

module.exports = { getAll, getOne, create, update, remove, getRoster };
