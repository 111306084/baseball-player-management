const express = require('express');
const router  = express.Router();

const pc = require('../controllers/playerController');
const gc = require('../controllers/gameController');
const sc = require('../controllers/statsController');
const tc = require('../controllers/teamController');
const ic = require('../controllers/injuryController');
const rc = require('../controllers/reportController');
const { query } = require('../config/database');

// ── Teams ──────────────────────────────────────────
router.get   ('/teams',           tc.getAll);
router.get   ('/teams/:id',       tc.getOne);
router.post  ('/teams',           tc.create);
router.put   ('/teams/:id',       tc.update);
router.delete('/teams/:id',       tc.remove);
router.get   ('/teams/:id/roster',tc.getRoster);

// ── Players ───────────────────────────────────────
router.get   ('/players',               pc.getAll);
router.get   ('/players/:id',           pc.getOne);
router.post  ('/players',               pc.create);
router.put   ('/players/:id',           pc.update);
router.delete('/players/:id',           pc.remove);
router.get   ('/players/:id/game-log',  pc.getGameLog);

// ── Games ─────────────────────────────────────────
router.get   ('/games',              gc.getAll);
router.get   ('/games/:id',          gc.getOne);
router.post  ('/games',              gc.create);
router.put   ('/games/:id',          gc.update);
router.delete('/games/:id',          gc.remove);
router.post  ('/games/:id/lineup',   gc.upsertLineup);

// ── Stats ─────────────────────────────────────────
router.get   ('/stats/batting',         sc.getBatting);
router.post  ('/stats/batting',         sc.upsertBatting);
router.delete('/stats/batting/:id',     sc.deleteBatting);

router.get   ('/stats/pitching',        sc.getPitching);
router.post  ('/stats/pitching',        sc.upsertPitching);
router.delete('/stats/pitching/:id',    sc.deletePitching);

router.get   ('/stats/fielding',        sc.getFielding);
router.post  ('/stats/fielding',        sc.upsertFielding);

router.get   ('/stats/leaderboard',     sc.getLeaderboard);

// ── Injuries ──────────────────────────────────────
router.get   ('/injuries',      ic.getAll);
router.get   ('/injuries/:id',  ic.getOne);
router.post  ('/injuries',      ic.create);
router.put   ('/injuries/:id',  ic.update);
router.delete('/injuries/:id',  ic.remove);

// ── Training Logs ─────────────────────────────────
router.get('/training', async (req, res, next) => {
  try {
    const { player_id } = req.query;
    const rows = await query(
      `SELECT tl.*, p.full_name FROM training_logs tl
       JOIN players p ON tl.player_id = p.id
       WHERE 1=1 ${player_id ? 'AND tl.player_id = ?' : ''}
       ORDER BY tl.log_date DESC LIMIT 50`,
      player_id ? [player_id] : []);
    res.json({ success: true, data: rows });
  } catch (e) { next(e); }
});

router.post('/training', async (req, res, next) => {
  try {
    const { player_id, log_date, type, duration_min, intensity, notes, recorded_by } = req.body;
    const { pool } = require('../config/database');
    const [result] = await pool.execute(
      `INSERT INTO training_logs (player_id,log_date,type,duration_min,intensity,notes,recorded_by)
       VALUES (?,?,?,?,?,?,?)`,
      [player_id, log_date, type, duration_min||null, intensity||'medium', notes||null, recorded_by||null]);
    res.status(201).json({ success: true, data: { id: result.insertId } });
  } catch (e) { next(e); }
});

router.delete('/training/:id', async (req, res, next) => {
  try {
    await query('DELETE FROM training_logs WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Training log deleted' });
  } catch (e) { next(e); }
});

// ── Evaluations ───────────────────────────────────
router.get('/evaluations', async (req, res, next) => {
  try {
    const { player_id } = req.query;
    const rows = await query(
      `SELECT pe.*, p.full_name FROM player_evaluations pe
       JOIN players p ON pe.player_id = p.id
       WHERE 1=1 ${player_id ? 'AND pe.player_id = ?' : ''}
       ORDER BY pe.eval_date DESC`,
      player_id ? [player_id] : []);
    res.json({ success: true, data: rows });
  } catch (e) { next(e); }
});

router.post('/evaluations', async (req, res, next) => {
  try {
    const { pool } = require('../config/database');
    const { player_id, eval_date, evaluator, hit_tool, power_tool, run_tool,
            arm_tool, field_tool, overall_grade, future_potential, strengths, weaknesses, recommendation } = req.body;
    const [result] = await pool.execute(
      `INSERT INTO player_evaluations
       (player_id,eval_date,evaluator,hit_tool,power_tool,run_tool,arm_tool,field_tool,
        overall_grade,future_potential,strengths,weaknesses,recommendation)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [player_id, eval_date, evaluator||null, hit_tool||null, power_tool||null,
       run_tool||null, arm_tool||null, field_tool||null, overall_grade||null,
       future_potential||null, strengths||null, weaknesses||null, recommendation||null]);
    res.status(201).json({ success: true, data: { id: result.insertId } });
  } catch (e) { next(e); }
});

// ── Seasons ───────────────────────────────────────
router.get('/seasons', async (req, res, next) => {
  try {
    const rows = await query('SELECT * FROM seasons ORDER BY year DESC');
    res.json({ success: true, data: rows });
  } catch (e) { next(e); }
});

// ── Reports ───────────────────────────────────────
router.get('/reports/dashboard',         rc.dashboard);
router.get('/reports/season-summary',    rc.seasonSummary);
router.get('/reports/player-trend/:id',  rc.playerTrend);

module.exports = router;
