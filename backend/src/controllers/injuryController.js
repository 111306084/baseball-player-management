const { query, queryOne, pool } = require('../config/database');

// GET /api/injuries?player_id=&team_id=&il_type=
async function getAll(req, res, next) {
  try {
    const { player_id, team_id, il_type, active_only } = req.query;
    let sql = `
      SELECT inj.*, p.full_name, p.jersey_number, p.primary_position,
             t.name AS team_name, t.abbreviation AS team_abbr
      FROM injury_logs inj
      JOIN players p ON inj.player_id = p.id
      LEFT JOIN teams t ON p.team_id = t.id
      WHERE 1=1`;
    const params = [];
    if (player_id)  { sql += ' AND inj.player_id = ?'; params.push(player_id); }
    if (team_id)    { sql += ' AND p.team_id = ?'; params.push(team_id); }
    if (il_type)    { sql += ' AND inj.il_type = ?'; params.push(il_type); }
    if (active_only === 'true') { sql += ' AND inj.actual_return_date IS NULL'; }
    sql += ' ORDER BY inj.il_start_date DESC';
    const rows = await query(sql, params);
    res.json({ success: true, data: rows });
  } catch (e) { next(e); }
}

// GET /api/injuries/:id
async function getOne(req, res, next) {
  try {
    const row = await queryOne(`
      SELECT inj.*, p.full_name, p.jersey_number FROM injury_logs inj
      JOIN players p ON inj.player_id = p.id WHERE inj.id = ?`, [req.params.id]);
    if (!row) return res.status(404).json({ success: false, message: 'Record not found' });
    res.json({ success: true, data: row });
  } catch (e) { next(e); }
}

// POST /api/injuries
async function create(req, res, next) {
  try {
    const { player_id, il_type, injury_type, body_part, injury_description,
            injury_date, il_start_date, expected_return_date, is_recurring,
            rehab_assignment, rehab_team, recorded_by, notes } = req.body;
    const [result] = await pool.execute(
      `INSERT INTO injury_logs
       (player_id,il_type,injury_type,body_part,injury_description,
        injury_date,il_start_date,expected_return_date,is_recurring,
        rehab_assignment,rehab_team,recorded_by,notes)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [player_id, il_type||'il_15', injury_type||null, body_part||null,
       injury_description||null, injury_date||null, il_start_date||null,
       expected_return_date||null, is_recurring||false,
       rehab_assignment||false, rehab_team||null, recorded_by||null, notes||null]);
    // Update player status
    if (il_type) await query('UPDATE players SET status = ? WHERE id = ?', [il_type, player_id]);
    const created = await queryOne('SELECT * FROM injury_logs WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, data: created });
  } catch (e) { next(e); }
}

// PUT /api/injuries/:id  (update or mark as returned)
async function update(req, res, next) {
  try {
    const allowed = ['il_type','injury_type','body_part','injury_description',
                     'injury_date','il_start_date','expected_return_date','actual_return_date',
                     'is_recurring','rehab_assignment','rehab_team','recorded_by','notes'];
    const updates = Object.entries(req.body).filter(([k]) => allowed.includes(k));
    if (!updates.length) return res.status(400).json({ success: false, message: 'No valid fields' });
    await query(
      `UPDATE injury_logs SET ${updates.map(([k]) => `${k}=?`).join(',')} WHERE id=?`,
      [...updates.map(([, v]) => v), req.params.id]);
    // If player returned, update their status
    if (req.body.actual_return_date) {
      const inj = await queryOne('SELECT player_id FROM injury_logs WHERE id = ?', [req.params.id]);
      if (inj) await query('UPDATE players SET status = ? WHERE id = ?', ['active', inj.player_id]);
    }
    const updated = await queryOne('SELECT * FROM injury_logs WHERE id = ?', [req.params.id]);
    res.json({ success: true, data: updated });
  } catch (e) { next(e); }
}

// DELETE /api/injuries/:id
async function remove(req, res, next) {
  try {
    await query('DELETE FROM injury_logs WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Record deleted' });
  } catch (e) { next(e); }
}

module.exports = { getAll, getOne, create, update, remove };
