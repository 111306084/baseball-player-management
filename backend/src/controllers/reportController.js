const { query } = require('../config/database');

// GET /api/reports/dashboard  - summary stats for dashboard
async function dashboard(req, res, next) {
  try {
    const [
      teamCount, playerCount, gameCount,
      topBatters, topPitchers, recentGames, onIL,
      upcomingGames
    ] = await Promise.all([
      query('SELECT COUNT(*) AS cnt FROM teams'),
      query('SELECT COUNT(*) AS cnt FROM players WHERE status = "active"'),
      query('SELECT COUNT(*) AS cnt FROM games WHERE status = "completed"'),
      query(`SELECT * FROM v_season_batting WHERE season = YEAR(CURDATE())
             AND AB >= 10 ORDER BY OPS DESC LIMIT 5`),
      query(`SELECT * FROM v_season_pitching WHERE season = YEAR(CURDATE())
             AND IP_OUTS >= 9 ORDER BY ERA ASC LIMIT 5`),
      query(`
        SELECT g.*, ht.name AS home_team, at.name AS away_team
        FROM games g
        JOIN teams ht ON g.home_team_id = ht.id
        JOIN teams at ON g.away_team_id = at.id
        WHERE g.status = 'completed'
        ORDER BY g.game_date DESC LIMIT 5`),
      query(`
        SELECT p.full_name, p.jersey_number, p.primary_position,
               inj.il_type, inj.injury_type, inj.expected_return_date
        FROM injury_logs inj
        JOIN players p ON inj.player_id = p.id
        WHERE inj.actual_return_date IS NULL AND inj.il_type != 'none'`),
      query(`
        SELECT g.*, ht.name AS home_team, at.name AS away_team
        FROM games g
        JOIN teams ht ON g.home_team_id = ht.id
        JOIN teams at ON g.away_team_id = at.id
        WHERE g.status = 'scheduled' AND g.game_date >= CURDATE()
        ORDER BY g.game_date ASC LIMIT 5`),
    ]);

    res.json({
      success: true,
      data: {
        summary: {
          teams:   teamCount[0].cnt,
          players: playerCount[0].cnt,
          games:   gameCount[0].cnt,
          on_il:   onIL.length,
        },
        top_batters: topBatters,
        top_pitchers: topPitchers,
        recent_games: recentGames,
        on_il: onIL,
        upcoming_games: upcomingGames,
      }
    });
  } catch (e) { next(e); }
}

// GET /api/reports/season-summary?season=&team_id=
async function seasonSummary(req, res, next) {
  try {
    const { season = new Date().getFullYear(), team_id } = req.query;
    const teamFilter = team_id ? 'AND team_id = ?' : '';
    const params     = team_id ? [season, team_id] : [season];

    const [batting, pitching, fielding, games] = await Promise.all([
      query(`SELECT * FROM v_season_batting WHERE season = ? ${teamFilter} AND AB >= 5 ORDER BY OPS DESC`, params),
      query(`SELECT * FROM v_season_pitching WHERE season = ? ${teamFilter} ORDER BY ERA ASC`, params),
      query(`SELECT * FROM v_season_fielding WHERE season = ? ${teamFilter} ORDER BY FLD_PCT DESC`, params),
      query(`
        SELECT g.*, ht.name AS home_team, at.name AS away_team,
               CASE WHEN g.status='completed' AND g.home_score > g.away_score THEN g.home_team_id
                    WHEN g.status='completed' AND g.away_score > g.home_score THEN g.away_team_id
                    ELSE NULL END AS winner_id
        FROM games g
        JOIN teams ht ON g.home_team_id = ht.id
        JOIN teams at ON g.away_team_id = at.id
        JOIN seasons s ON g.season_id = s.id
        WHERE s.year = ? ${team_id ? 'AND (g.home_team_id=? OR g.away_team_id=?)' : ''}
        ORDER BY g.game_date`, team_id ? [season, team_id, team_id] : [season]),
    ]);

    res.json({ success: true, data: { batting, pitching, fielding, games } });
  } catch (e) { next(e); }
}

// GET /api/reports/player-trend/:id?season=  (for chart: per-game BA trend)
async function playerTrend(req, res, next) {
  try {
    const { season = new Date().getFullYear() } = req.query;
    const batting = await query(`
      SELECT g.game_date,
             b.ab, b.h, b.hr, b.rbi, b.bb, b.so,
             ROUND(b.h / NULLIF(b.ab,0), 3) AS BA_game
      FROM batting_stats b
      JOIN games g ON b.game_id = g.id
      WHERE b.player_id = ? AND YEAR(g.game_date) = ?
      ORDER BY g.game_date ASC`, [req.params.id, season]);

    const pitching = await query(`
      SELECT g.game_date, ps.result,
             CONCAT(FLOOR(ps.ip_outs/3),'.',MOD(ps.ip_outs,3)) AS IP,
             ps.er, ps.so, ps.bb, ps.pitches_thrown,
             ROUND(ps.er * 27 / NULLIF(ps.ip_outs,0), 2) AS ERA_game
      FROM pitching_stats ps
      JOIN games g ON ps.game_id = g.id
      WHERE ps.player_id = ? AND YEAR(g.game_date) = ?
      ORDER BY g.game_date ASC`, [req.params.id, season]);

    // Rolling BA (cumulative)
    let cumH = 0, cumAB = 0;
    const battingWithRolling = batting.map(row => {
      cumH  += row.h;
      cumAB += row.ab;
      return { ...row, BA_rolling: cumAB > 0 ? +(cumH/cumAB).toFixed(3) : null };
    });

    res.json({ success: true, data: { batting: battingWithRolling, pitching } });
  } catch (e) { next(e); }
}

module.exports = { dashboard, seasonSummary, playerTrend };
