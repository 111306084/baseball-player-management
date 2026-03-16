import React, { useState, useEffect } from 'react'
import {
  Card, Select, Tabs, Table, Spin, message, Row, Col, Statistic,
  Empty, Tag, Divider, Badge
} from 'antd'
import {
  TrophyOutlined, UserOutlined, FireOutlined, ThunderboltOutlined
} from '@ant-design/icons'
import { reportApi, seasonApi } from '../services/api'

const { Option } = Select
const NAVY = '#1a2a4a'
const RED = '#c8102e'
const GREEN = '#22c55e'
const GOLD = '#f59e0b'

export default function Reports() {
  const [seasons, setSeasons] = useState([])
  const [selectedSeason, setSelectedSeason] = useState(null)
  const [summaryData, setSummaryData] = useState(null)
  const [summaryLoading, setSummaryLoading] = useState(false)

  useEffect(() => {
    seasonApi.getAll()
      .then(res => {
        const list = res.data || res || []
        setSeasons(list)
        if (list.length > 0) {
          setSelectedSeason(list[0].season_id)
        }
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (selectedSeason) fetchSummary()
  }, [selectedSeason])

  const fetchSummary = () => {
    setSummaryLoading(true)
    reportApi.seasonSummary({ season_id: selectedSeason })
      .then(res => {
        setSummaryData(res.data || res)
        setSummaryLoading(false)
      })
      .catch(err => {
        message.error(err?.message || '載入報表失敗')
        setSummaryLoading(false)
      })
  }

  const SeasonSelector = () => (
    <div className="flex items-center gap-4 mb-6">
      <span style={{ fontWeight: 600, color: NAVY }}>賽季:</span>
      <Select
        style={{ width: 200 }}
        value={selectedSeason}
        onChange={v => setSelectedSeason(v)}
        placeholder="選擇賽季"
      >
        {seasons.map(s => (
          <Option key={s.season_id} value={s.season_id}>{s.season_year} {s.season_name}</Option>
        ))}
      </Select>
    </div>
  )

  const teamStandingsColumns = [
    { title: '排名', key: 'rank', width: 50,
      render: (_, __, idx) => (
        <span style={{ fontWeight: 700, color: idx < 3 ? GOLD : '#555' }}>{idx + 1}</span>
      )
    },
    { title: '球隊', dataIndex: 'team_name', key: 'team_name',
      render: (name, row) => (
        <span style={{ fontWeight: 600, color: NAVY }}>{name}</span>
      )
    },
    { title: '縮寫', dataIndex: 'abbreviation', key: 'abbreviation',
      render: v => v ? <Tag color="blue">{v}</Tag> : '-' },
    { title: 'W', dataIndex: 'wins', key: 'wins', width: 60,
      sorter: (a, b) => (a.wins ?? 0) - (b.wins ?? 0),
      render: v => <span style={{ color: GREEN, fontWeight: 700 }}>{v ?? 0}</span>
    },
    { title: 'L', dataIndex: 'losses', key: 'losses', width: 60,
      render: v => <span style={{ color: RED, fontWeight: 700 }}>{v ?? 0}</span>
    },
    { title: 'GB', dataIndex: 'games_back', key: 'games_back', width: 70,
      render: v => v != null ? (v === 0 ? '-' : v) : '-'
    },
    { title: 'PCT', dataIndex: 'win_pct', key: 'win_pct', width: 70,
      sorter: (a, b) => (a.win_pct ?? 0) - (b.win_pct ?? 0),
      render: v => v != null ? Number(v).toFixed(3) : '-'
    },
    { title: 'RS', dataIndex: 'runs_scored', key: 'runs_scored', width: 70,
      sorter: (a, b) => (a.runs_scored ?? 0) - (b.runs_scored ?? 0) },
    { title: 'RA', dataIndex: 'runs_allowed', key: 'runs_allowed', width: 70,
      sorter: (a, b) => (a.runs_allowed ?? 0) - (b.runs_allowed ?? 0) },
  ]

  const teamBattingColumns = [
    { title: '球隊', dataIndex: 'team_name', key: 'team_name',
      render: v => <span style={{ fontWeight: 600, color: NAVY }}>{v}</span> },
    { title: 'BA', dataIndex: 'ba', key: 'ba',
      render: v => v != null ? Number(v).toFixed(3) : '-',
      sorter: (a, b) => (a.ba ?? 0) - (b.ba ?? 0) },
    { title: 'OBP', dataIndex: 'obp', key: 'obp',
      render: v => v != null ? Number(v).toFixed(3) : '-' },
    { title: 'SLG', dataIndex: 'slg', key: 'slg',
      render: v => v != null ? Number(v).toFixed(3) : '-' },
    { title: 'OPS', dataIndex: 'ops', key: 'ops',
      render: v => v != null ? Number(v).toFixed(3) : '-',
      sorter: (a, b) => (a.ops ?? 0) - (b.ops ?? 0) },
    { title: 'HR', dataIndex: 'hr', key: 'hr',
      sorter: (a, b) => (a.hr ?? 0) - (b.hr ?? 0) },
    { title: 'RBI', dataIndex: 'rbi', key: 'rbi',
      sorter: (a, b) => (a.rbi ?? 0) - (b.rbi ?? 0) },
    { title: 'SB', dataIndex: 'sb', key: 'sb' },
  ]

  const teamPitchingColumns = [
    { title: '球隊', dataIndex: 'team_name', key: 'team_name',
      render: v => <span style={{ fontWeight: 600, color: NAVY }}>{v}</span> },
    { title: 'ERA', dataIndex: 'era', key: 'era',
      render: v => v != null ? Number(v).toFixed(2) : '-',
      sorter: (a, b) => (a.era ?? 99) - (b.era ?? 99) },
    { title: 'WHIP', dataIndex: 'whip', key: 'whip',
      render: v => v != null ? Number(v).toFixed(2) : '-',
      sorter: (a, b) => (a.whip ?? 99) - (b.whip ?? 99) },
    { title: 'SO', dataIndex: 'so', key: 'so',
      sorter: (a, b) => (a.so ?? 0) - (b.so ?? 0) },
    { title: 'BB', dataIndex: 'bb', key: 'bb',
      sorter: (a, b) => (a.bb ?? 0) - (b.bb ?? 0) },
    { title: 'SV', dataIndex: 'sv', key: 'sv',
      sorter: (a, b) => (a.sv ?? 0) - (b.sv ?? 0) },
    { title: 'IP', dataIndex: 'ip', key: 'ip' },
  ]

  const battingLeaderColumns = [
    { title: '排名', key: 'rank', width: 50,
      render: (_, __, idx) => <span style={{ color: NAVY, fontWeight: 700 }}>{idx + 1}</span> },
    { title: '球員', dataIndex: 'player_name', key: 'player_name',
      render: v => <span style={{ fontWeight: 600, color: NAVY }}>{v}</span> },
    { title: '球隊', dataIndex: 'team_name', key: 'team_name' },
    { title: 'G', dataIndex: 'g', key: 'g' },
    { title: 'AB', dataIndex: 'ab', key: 'ab' },
    { title: 'H', dataIndex: 'h', key: 'h' },
    { title: 'HR', dataIndex: 'hr', key: 'hr' },
    { title: 'RBI', dataIndex: 'rbi', key: 'rbi' },
    { title: 'BB', dataIndex: 'bb', key: 'bb' },
    { title: 'SO', dataIndex: 'so', key: 'so' },
    { title: 'BA', dataIndex: 'ba', key: 'ba',
      render: v => v != null ? Number(v).toFixed(3) : '-',
      sorter: (a, b) => (a.ba ?? 0) - (b.ba ?? 0) },
    { title: 'OBP', dataIndex: 'obp', key: 'obp',
      render: v => v != null ? Number(v).toFixed(3) : '-' },
    { title: 'SLG', dataIndex: 'slg', key: 'slg',
      render: v => v != null ? Number(v).toFixed(3) : '-' },
    { title: 'OPS', dataIndex: 'ops', key: 'ops',
      render: v => v != null ? Number(v).toFixed(3) : '-',
      sorter: (a, b) => (a.ops ?? 0) - (b.ops ?? 0) },
  ]

  const pitchingLeaderColumns = [
    { title: '排名', key: 'rank', width: 50,
      render: (_, __, idx) => <span style={{ color: NAVY, fontWeight: 700 }}>{idx + 1}</span> },
    { title: '球員', dataIndex: 'player_name', key: 'player_name',
      render: v => <span style={{ fontWeight: 600, color: NAVY }}>{v}</span> },
    { title: '球隊', dataIndex: 'team_name', key: 'team_name' },
    { title: 'G', dataIndex: 'g', key: 'g' },
    { title: 'GS', dataIndex: 'gs', key: 'gs' },
    { title: 'W', dataIndex: 'w', key: 'w',
      render: v => <span style={{ color: GREEN, fontWeight: 600 }}>{v ?? 0}</span> },
    { title: 'L', dataIndex: 'l', key: 'l',
      render: v => <span style={{ color: RED }}>{v ?? 0}</span> },
    { title: 'SV', dataIndex: 'sv', key: 'sv' },
    { title: 'IP', dataIndex: 'ip', key: 'ip' },
    { title: 'SO', dataIndex: 'so', key: 'so',
      sorter: (a, b) => (a.so ?? 0) - (b.so ?? 0) },
    { title: 'ERA', dataIndex: 'era', key: 'era',
      render: v => v != null ? Number(v).toFixed(2) : '-',
      sorter: (a, b) => (a.era ?? 99) - (b.era ?? 99) },
    { title: 'WHIP', dataIndex: 'whip', key: 'whip',
      render: v => v != null ? Number(v).toFixed(2) : '-',
      sorter: (a, b) => (a.whip ?? 99) - (b.whip ?? 99) },
  ]

  const awards = summaryData?.awards || {}
  const teamStandings = summaryData?.standings || []
  const teamBatting = summaryData?.team_batting || []
  const teamPitching = summaryData?.team_pitching || []
  const battingLeaders = summaryData?.batting_leaders || []
  const pitchingLeaders = summaryData?.pitching_leaders || []

  const tabItems = [
    {
      key: 'season',
      label: '賽季總覽',
      children: (
        <div>
          <SeasonSelector />
          {summaryLoading ? (
            <div className="flex justify-center py-12"><Spin size="large" /></div>
          ) : (
            <>
              {/* Team Standings */}
              <Card
                title={<span style={{ color: NAVY, fontWeight: 700 }}>球隊戰績</span>}
                bordered={false}
                style={{ borderRadius: 12, marginBottom: 16 }}
                headStyle={{ borderBottom: `3px solid ${NAVY}` }}
              >
                {teamStandings.length === 0 ? (
                  <Empty description="無數據" />
                ) : (
                  <Table
                    dataSource={teamStandings}
                    columns={teamStandingsColumns}
                    rowKey={(r, i) => r.team_id ?? i}
                    pagination={false}
                    size="small"
                  />
                )}
              </Card>

              {/* Team Batting */}
              <Card
                title={<span style={{ color: NAVY, fontWeight: 700 }}>球隊打擊總覽</span>}
                bordered={false}
                style={{ borderRadius: 12, marginBottom: 16 }}
              >
                {teamBatting.length === 0 ? (
                  <Empty description="無數據" />
                ) : (
                  <Table
                    dataSource={teamBatting}
                    columns={teamBattingColumns}
                    rowKey={(r, i) => r.team_id ?? i}
                    pagination={false}
                    size="small"
                  />
                )}
              </Card>

              {/* Team Pitching */}
              <Card
                title={<span style={{ color: NAVY, fontWeight: 700 }}>球隊投球總覽</span>}
                bordered={false}
                style={{ borderRadius: 12 }}
              >
                {teamPitching.length === 0 ? (
                  <Empty description="無數據" />
                ) : (
                  <Table
                    dataSource={teamPitching}
                    columns={teamPitchingColumns}
                    rowKey={(r, i) => r.team_id ?? i}
                    pagination={false}
                    size="small"
                  />
                )}
              </Card>
            </>
          )}
        </div>
      )
    },
    {
      key: 'players',
      label: '球員總報表',
      children: (
        <div>
          <SeasonSelector />
          {summaryLoading ? (
            <div className="flex justify-center py-12"><Spin size="large" /></div>
          ) : (
            <>
              {/* Awards Section */}
              {Object.keys(awards).length > 0 && (
                <Card
                  title={
                    <span style={{ color: GOLD, fontWeight: 700 }}>
                      <TrophyOutlined /> 賽季獎項
                    </span>
                  }
                  bordered={false}
                  style={{ borderRadius: 12, marginBottom: 16, border: `2px solid ${GOLD}` }}
                >
                  <Row gutter={24}>
                    {awards.most_hr && (
                      <Col span={6}>
                        <Card bordered={false} style={{ background: '#fffbeb', borderRadius: 8 }}>
                          <Statistic
                            title={<span><FireOutlined /> 全壘打王</span>}
                            value={awards.most_hr.player_name || '-'}
                            suffix={awards.most_hr.hr != null ? `(${awards.most_hr.hr} HR)` : ''}
                            valueStyle={{ color: NAVY, fontSize: 16 }}
                          />
                        </Card>
                      </Col>
                    )}
                    {awards.highest_ba && (
                      <Col span={6}>
                        <Card bordered={false} style={{ background: '#f0fdf4', borderRadius: 8 }}>
                          <Statistic
                            title={<span><UserOutlined /> 打擊率王</span>}
                            value={awards.highest_ba.player_name || '-'}
                            suffix={awards.highest_ba.ba != null ? `(${Number(awards.highest_ba.ba).toFixed(3)})` : ''}
                            valueStyle={{ color: NAVY, fontSize: 16 }}
                          />
                        </Card>
                      </Col>
                    )}
                    {awards.most_so && (
                      <Col span={6}>
                        <Card bordered={false} style={{ background: '#eff6ff', borderRadius: 8 }}>
                          <Statistic
                            title={<span><ThunderboltOutlined /> 三振王</span>}
                            value={awards.most_so.player_name || '-'}
                            suffix={awards.most_so.so != null ? `(${awards.most_so.so} SO)` : ''}
                            valueStyle={{ color: NAVY, fontSize: 16 }}
                          />
                        </Card>
                      </Col>
                    )}
                    {awards.lowest_era && (
                      <Col span={6}>
                        <Card bordered={false} style={{ background: '#fef2f2', borderRadius: 8 }}>
                          <Statistic
                            title={<span><TrophyOutlined /> 最低ERA</span>}
                            value={awards.lowest_era.player_name || '-'}
                            suffix={awards.lowest_era.era != null ? `(${Number(awards.lowest_era.era).toFixed(2)})` : ''}
                            valueStyle={{ color: NAVY, fontSize: 16 }}
                          />
                        </Card>
                      </Col>
                    )}
                  </Row>
                </Card>
              )}

              {/* Batting Leaders */}
              <Card
                title={<span style={{ color: NAVY, fontWeight: 700 }}>打擊成績排行</span>}
                bordered={false}
                style={{ borderRadius: 12, marginBottom: 16 }}
                headStyle={{ borderBottom: `3px solid ${NAVY}` }}
              >
                {battingLeaders.length === 0 ? (
                  <Empty description="無數據" />
                ) : (
                  <Table
                    dataSource={battingLeaders}
                    columns={battingLeaderColumns}
                    rowKey={(r, i) => r.player_id ?? i}
                    pagination={{ pageSize: 20 }}
                    size="small"
                    scroll={{ x: true }}
                  />
                )}
              </Card>

              {/* Pitching Leaders */}
              <Card
                title={<span style={{ color: NAVY, fontWeight: 700 }}>投球成績排行</span>}
                bordered={false}
                style={{ borderRadius: 12 }}
                headStyle={{ borderBottom: `3px solid ${NAVY}` }}
              >
                {pitchingLeaders.length === 0 ? (
                  <Empty description="無數據" />
                ) : (
                  <Table
                    dataSource={pitchingLeaders}
                    columns={pitchingLeaderColumns}
                    rowKey={(r, i) => r.player_id ?? i}
                    pagination={{ pageSize: 20 }}
                    size="small"
                    scroll={{ x: true }}
                  />
                )}
              </Card>
            </>
          )}
        </div>
      )
    },
  ]

  return (
    <div className="p-6" style={{ background: '#f5f7fa', minHeight: '100vh' }}>
      <div className="mb-6">
        <h1 style={{ color: NAVY, fontSize: 26, fontWeight: 800, margin: 0 }}>報表中心</h1>
        <p style={{ color: '#666', marginTop: 4 }}>賽季總覽與球員統計報表</p>
      </div>

      <Card bordered={false} style={{ borderRadius: 12 }}>
        <Tabs items={tabItems} defaultActiveKey="season" />
      </Card>
    </div>
  )
}
