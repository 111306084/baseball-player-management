import React, { useState, useEffect } from 'react'
import {
  Card, Select, Tabs, Table, Spin, message, Row, Col, Empty
} from 'antd'
import {
  LineChart, Line, BarChart, Bar, RadarChart, Radar,
  PolarGrid, PolarAngleAxis, ResponsiveContainer,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend
} from 'recharts'
import { statsApi, playerApi, seasonApi } from '../services/api'

const { Option } = Select
const NAVY = '#1a2a4a'
const RED = '#c8102e'
const GREEN = '#22c55e'
const BLUE = '#3b82f6'
const AMBER = '#f59e0b'

const STAT_CATEGORIES = [
  { value: 'ops', label: 'OPS', type: 'batting' },
  { value: 'ba', label: 'BA', type: 'batting' },
  { value: 'hr', label: 'HR', type: 'batting' },
  { value: 'rbi', label: 'RBI', type: 'batting' },
  { value: 'era', label: 'ERA', type: 'pitching' },
  { value: 'whip', label: 'WHIP', type: 'pitching' },
  { value: 'so', label: 'SO', type: 'pitching' },
]

export default function Analytics() {
  const [players, setPlayers] = useState([])
  const [seasons, setSeasons] = useState([])

  const [selectedPlayer, setSelectedPlayer] = useState(null)
  const [selectedPlayer2, setSelectedPlayer2] = useState(null)
  const [selectedSeason, setSelectedSeason] = useState(null)
  const [selectedStat, setSelectedStat] = useState('ops')

  const [battingTrend, setBattingTrend] = useState([])
  const [pitchingTrend, setPitchingTrend] = useState([])
  const [leaderboard, setLeaderboard] = useState([])
  const [player1Eval, setPlayer1Eval] = useState(null)
  const [player2Eval, setPlayer2Eval] = useState(null)

  const [trendLoading, setTrendLoading] = useState(false)
  const [pitchTrendLoading, setPitchTrendLoading] = useState(false)
  const [leaderLoading, setLeaderLoading] = useState(false)

  useEffect(() => {
    playerApi.getAll({ limit: 200 })
      .then(res => setPlayers(res.data || res || [])).catch(() => {})
    seasonApi.getAll()
      .then(res => {
        const list = res.data || res || []
        setSeasons(list)
        if (list.length > 0) setSelectedSeason(list[0].season_id)
      }).catch(() => {})
  }, [])

  useEffect(() => {
    fetchLeaderboard()
  }, [selectedStat])

  useEffect(() => {
    if (selectedPlayer && selectedSeason) {
      fetchBattingTrend()
      fetchPitchingTrend()
    }
  }, [selectedPlayer, selectedSeason])

  useEffect(() => {
    if (selectedPlayer) fetchPlayerEval(selectedPlayer, 1)
  }, [selectedPlayer])

  useEffect(() => {
    if (selectedPlayer2) fetchPlayerEval(selectedPlayer2, 2)
  }, [selectedPlayer2])

  const fetchBattingTrend = () => {
    if (!selectedPlayer) return
    setTrendLoading(true)
    playerApi.getGameLog(selectedPlayer, { season_id: selectedSeason })
      .then(res => {
        setBattingTrend(res.data || res || [])
        setTrendLoading(false)
      })
      .catch(() => { setTrendLoading(false) })
  }

  const fetchPitchingTrend = () => {
    if (!selectedPlayer) return
    setPitchTrendLoading(true)
    statsApi.getPitching({ player_id: selectedPlayer, per_game: true, season_id: selectedSeason })
      .then(res => {
        setPitchingTrend(res.data || res || [])
        setPitchTrendLoading(false)
      })
      .catch(() => { setPitchTrendLoading(false) })
  }

  const fetchLeaderboard = () => {
    setLeaderLoading(true)
    statsApi.getLeaderboard({ stat: selectedStat, limit: 10 })
      .then(res => {
        setLeaderboard(res.data || res || [])
        setLeaderLoading(false)
      })
      .catch(() => { setLeaderLoading(false) })
  }

  const fetchPlayerEval = (playerId, playerNum) => {
    playerApi.getOne(playerId)
      .then(res => {
        const p = res.data || res
        const evalData = {
          name: p.player_name,
          hit: 50, power: 50, run: 50, arm: 50, field: 50,
          ...((p.evaluations && p.evaluations[0]) || {}),
        }
        if (playerNum === 1) setPlayer1Eval(evalData)
        else setPlayer2Eval(evalData)
      })
      .catch(() => {})
  }

  const radarCompareData = () => {
    const attrs = ['hit', 'power', 'run', 'arm', 'field']
    const labels = ['打擊', '力量', '跑壘', '傳球', '守備']
    return labels.map((label, i) => ({
      subject: label,
      [player1Eval?.name || '球員1']: player1Eval?.[attrs[i]] ?? 50,
      [player2Eval?.name || '球員2']: player2Eval?.[attrs[i]] ?? 50,
    }))
  }

  const leaderColumns = [
    { title: '排名', key: 'rank', width: 50,
      render: (_, __, idx) => (
        <span style={{
          fontWeight: 700, color: idx < 3 ? NAVY : '#555',
          fontSize: idx === 0 ? 18 : 14
        }}>
          {idx + 1}
        </span>
      )
    },
    { title: '球員', dataIndex: 'player_name', key: 'player_name',
      render: (name, row) => <span style={{ fontWeight: 600, color: NAVY }}>{name}</span>
    },
    { title: '球隊', dataIndex: 'team_name', key: 'team_name' },
    { title: selectedStat.toUpperCase(), dataIndex: selectedStat, key: selectedStat,
      render: v => {
        if (v == null) return '-'
        const cat = STAT_CATEGORIES.find(c => c.value === selectedStat)
        if (['ba', 'obp', 'slg', 'ops', 'era', 'whip'].includes(selectedStat)) {
          return <span style={{ fontWeight: 700, color: NAVY, fontSize: 16 }}>
            {Number(v).toFixed(['era', 'whip'].includes(selectedStat) ? 2 : 3)}
          </span>
        }
        return <span style={{ fontWeight: 700, color: NAVY, fontSize: 16 }}>{v}</span>
      }
    },
  ]

  const PlayerSelector = ({ label, value, onChange }) => (
    <Select
      placeholder={label}
      style={{ width: 200 }}
      value={value || undefined}
      onChange={onChange}
      showSearch
      filterOption={(input, option) =>
        option.children?.toLowerCase().includes(input.toLowerCase())
      }
      allowClear
    >
      {players.map(p => (
        <Option key={p.player_id} value={p.player_id}>{p.player_name}</Option>
      ))}
    </Select>
  )

  const tabItems = [
    {
      key: 'batting_trend',
      label: '打擊趨勢',
      children: (
        <div>
          <div className="flex gap-4 mb-6 flex-wrap">
            <PlayerSelector label="選擇球員" value={selectedPlayer} onChange={setSelectedPlayer} />
            <Select
              placeholder="賽季"
              style={{ width: 150 }}
              value={selectedSeason}
              onChange={setSelectedSeason}
            >
              {seasons.map(s => (
                <Option key={s.season_id} value={s.season_id}>{s.season_year} {s.season_name}</Option>
              ))}
            </Select>
          </div>

          {trendLoading ? <div className="flex justify-center py-12"><Spin size="large" /></div> : (
            battingTrend.length === 0 ? <Empty description="無數據" /> : (
              <Row gutter={24}>
                <Col span={24} style={{ marginBottom: 24 }}>
                  <Card title="打擊率趨勢 (Rolling BA)" bordered={false}>
                    <ResponsiveContainer width="100%" height={280}>
                      <LineChart data={battingTrend}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="game_date" tickFormatter={v => v ? v.slice(5) : ''} />
                        <YAxis domain={[0, 0.5]} tickFormatter={v => v.toFixed(3)} />
                        <Tooltip formatter={(v) => v != null ? Number(v).toFixed(3) : '-'} />
                        <Legend />
                        <Line type="monotone" dataKey="ba_rolling" name="Rolling BA"
                          stroke={NAVY} strokeWidth={2} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </Card>
                </Col>
                <Col span={12}>
                  <Card title="逐場 HR/RBI" bordered={false}>
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart data={battingTrend}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="game_date" tickFormatter={v => v ? v.slice(5) : ''} />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="hr" name="HR" fill={RED} />
                        <Bar dataKey="rbi" name="RBI" fill={AMBER} />
                      </BarChart>
                    </ResponsiveContainer>
                  </Card>
                </Col>
                <Col span={12}>
                  <Card title="逐場 BB/SO" bordered={false}>
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart data={battingTrend}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="game_date" tickFormatter={v => v ? v.slice(5) : ''} />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="bb" name="BB" fill={GREEN} />
                        <Bar dataKey="so" name="SO" fill="#94a3b8" />
                      </BarChart>
                    </ResponsiveContainer>
                  </Card>
                </Col>
              </Row>
            )
          )}
        </div>
      )
    },
    {
      key: 'pitching_trend',
      label: '投球趨勢',
      children: (
        <div>
          <div className="flex gap-4 mb-6 flex-wrap">
            <PlayerSelector label="選擇球員" value={selectedPlayer} onChange={setSelectedPlayer} />
            <Select
              placeholder="賽季"
              style={{ width: 150 }}
              value={selectedSeason}
              onChange={setSelectedSeason}
            >
              {seasons.map(s => (
                <Option key={s.season_id} value={s.season_id}>{s.season_year} {s.season_name}</Option>
              ))}
            </Select>
          </div>

          {pitchTrendLoading ? <div className="flex justify-center py-12"><Spin size="large" /></div> : (
            pitchingTrend.length === 0 ? <Empty description="無數據" /> : (
              <Row gutter={24}>
                <Col span={24} style={{ marginBottom: 24 }}>
                  <Card title="ERA 趨勢" bordered={false}>
                    <ResponsiveContainer width="100%" height={280}>
                      <LineChart data={pitchingTrend}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="game_date" tickFormatter={v => v ? v.slice(5) : ''} />
                        <YAxis tickFormatter={v => v.toFixed(2)} />
                        <Tooltip formatter={v => v != null ? Number(v).toFixed(2) : '-'} />
                        <Legend />
                        <Line type="monotone" dataKey="era" name="ERA"
                          stroke={RED} strokeWidth={2} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </Card>
                </Col>
                <Col span={24}>
                  <Card title="逐場 SO / BB" bordered={false}>
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart data={pitchingTrend}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="game_date" tickFormatter={v => v ? v.slice(5) : ''} />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="so" name="SO" fill={NAVY} />
                        <Bar dataKey="bb" name="BB" fill={RED} />
                      </BarChart>
                    </ResponsiveContainer>
                  </Card>
                </Col>
              </Row>
            )
          )}
        </div>
      )
    },
    {
      key: 'comparison',
      label: '球員比較',
      children: (
        <div>
          <div className="flex gap-4 mb-6 flex-wrap">
            <PlayerSelector label="球員 1" value={selectedPlayer} onChange={setSelectedPlayer} />
            <PlayerSelector label="球員 2" value={selectedPlayer2} onChange={setSelectedPlayer2} />
          </div>

          {(!player1Eval && !player2Eval) ? (
            <Empty description="請選擇球員進行比較" />
          ) : (
            <Row gutter={24}>
              <Col span={14}>
                <Card title="能力比較雷達圖" bordered={false}>
                  <ResponsiveContainer width="100%" height={380}>
                    <RadarChart data={radarCompareData()}>
                      <PolarGrid />
                      <PolarAngleAxis dataKey="subject" />
                      <Tooltip />
                      <Legend />
                      {player1Eval && (
                        <Radar
                          name={player1Eval.name}
                          dataKey={player1Eval.name}
                          stroke={NAVY}
                          fill={NAVY}
                          fillOpacity={0.35}
                        />
                      )}
                      {player2Eval && (
                        <Radar
                          name={player2Eval.name}
                          dataKey={player2Eval.name}
                          stroke={RED}
                          fill={RED}
                          fillOpacity={0.35}
                        />
                      )}
                    </RadarChart>
                  </ResponsiveContainer>
                </Card>
              </Col>
              <Col span={10}>
                <Card title="評分對比 (1-80)" bordered={false}>
                  {['hit', 'power', 'run', 'arm', 'field'].map((attr, i) => {
                    const labels = ['打擊', '力量', '跑壘', '傳球', '守備']
                    const v1 = player1Eval?.[attr] ?? 0
                    const v2 = player2Eval?.[attr] ?? 0
                    return (
                      <div key={attr} style={{ marginBottom: 12 }}>
                        <div style={{ fontWeight: 600, color: '#555', marginBottom: 4 }}>
                          {labels[i]}
                        </div>
                        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                          {player1Eval && (
                            <span style={{ color: NAVY, fontWeight: 700, width: 60, textAlign: 'right' }}>
                              {player1Eval.name?.split(' ')[0]}: {v1}
                            </span>
                          )}
                          <div style={{ flex: 1, background: '#f0f0f0', height: 8, borderRadius: 4 }}>
                            <div style={{
                              width: `${(v1 / 80) * 100}%`,
                              background: NAVY, height: '100%', borderRadius: 4
                            }} />
                          </div>
                        </div>
                        {player2Eval && (
                          <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 2 }}>
                            <span style={{ color: RED, fontWeight: 700, width: 60, textAlign: 'right' }}>
                              {player2Eval.name?.split(' ')[0]}: {v2}
                            </span>
                            <div style={{ flex: 1, background: '#f0f0f0', height: 8, borderRadius: 4 }}>
                              <div style={{
                                width: `${(v2 / 80) * 100}%`,
                                background: RED, height: '100%', borderRadius: 4
                              }} />
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </Card>
              </Col>
            </Row>
          )}
        </div>
      )
    },
    {
      key: 'leaderboard',
      label: '排行榜',
      children: (
        <div>
          <div className="flex gap-4 mb-6 flex-wrap items-center">
            <span style={{ fontWeight: 600, color: NAVY }}>統計指標:</span>
            <Select
              value={selectedStat}
              onChange={v => setSelectedStat(v)}
              style={{ width: 160 }}
            >
              {STAT_CATEGORIES.map(c => (
                <Option key={c.value} value={c.value}>
                  {c.label} ({c.type === 'batting' ? '打擊' : '投球'})
                </Option>
              ))}
            </Select>
          </div>

          <Card
            title={<span style={{ color: NAVY, fontWeight: 700 }}>Top 10 - {selectedStat.toUpperCase()}</span>}
            bordered={false}
          >
            <Table
              dataSource={leaderboard}
              columns={leaderColumns}
              rowKey={(r, i) => r.player_id ?? i}
              loading={leaderLoading}
              pagination={false}
              size="middle"
              rowClassName={(_, idx) => idx === 0 ? 'font-bold' : ''}
            />
          </Card>

          <div style={{ marginTop: 24 }}>
            <Card bordered={false}>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart
                  data={leaderboard.map(r => ({
                    name: r.player_name,
                    value: r[selectedStat] != null ? Number(r[selectedStat]) : 0,
                  }))}
                  layout="vertical"
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis type="category" dataKey="name" width={100} />
                  <Tooltip />
                  <Bar dataKey="value" name={selectedStat.toUpperCase()} fill={NAVY} />
                </BarChart>
              </ResponsiveContainer>
            </Card>
          </div>
        </div>
      )
    },
  ]

  return (
    <div className="p-6" style={{ background: '#f5f7fa', minHeight: '100vh' }}>
      <div className="mb-6">
        <h1 style={{ color: NAVY, fontSize: 26, fontWeight: 800, margin: 0 }}>數據分析</h1>
        <p style={{ color: '#666', marginTop: 4 }}>打擊趨勢、投球趨勢、球員比較與排行榜</p>
      </div>

      <Card bordered={false} style={{ borderRadius: 12 }}>
        <Tabs items={tabItems} defaultActiveKey="batting_trend" />
      </Card>
    </div>
  )
}
