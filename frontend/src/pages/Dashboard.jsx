import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Table, Card, Statistic, Tag, Spin, Alert, Space, Divider, Badge
} from 'antd'
import {
  TeamOutlined, UserOutlined, TrophyOutlined, MedicineBoxOutlined
} from '@ant-design/icons'
import { reportApi } from '../services/api'
import dayjs from 'dayjs'

const NAVY = '#1a2a4a'
const RED = '#c8102e'

export default function Dashboard() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [data, setData] = useState(null)

  useEffect(() => {
    setLoading(true)
    reportApi.dashboard()
      .then(res => {
        setData(res.data || res)
        setLoading(false)
      })
      .catch(err => {
        setError(err?.message || '載入失敗')
        setLoading(false)
      })
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Spin size="large" tip="載入中..." />
      </div>
    )
  }

  if (error) {
    return <Alert type="error" message={error} className="m-6" />
  }

  const summary = data?.summary || {}
  const topBatters = data?.top_batters || []
  const topPitchers = data?.top_pitchers || []
  const recentGames = data?.recent_games || []
  const upcomingGames = data?.upcoming_games || []
  const ilPlayers = data?.il_players || []

  const batterColumns = [
    { title: '排名', dataIndex: 'rank', key: 'rank', width: 50,
      render: (_, __, idx) => <span style={{ color: NAVY, fontWeight: 700 }}>{idx + 1}</span> },
    { title: '球員', dataIndex: 'player_name', key: 'player_name',
      render: (name, row) => (
        <a onClick={() => navigate(`/players/${row.player_id}`)}
          style={{ color: NAVY, fontWeight: 600, cursor: 'pointer' }}>{name}</a>
      )
    },
    { title: '隊伍', dataIndex: 'team_name', key: 'team_name' },
    { title: 'AB', dataIndex: 'ab', key: 'ab' },
    { title: 'H', dataIndex: 'h', key: 'h' },
    { title: 'HR', dataIndex: 'hr', key: 'hr' },
    { title: 'RBI', dataIndex: 'rbi', key: 'rbi' },
    { title: 'BA', dataIndex: 'ba', key: 'ba',
      render: v => v != null ? Number(v).toFixed(3) : '-' },
    { title: 'OBP', dataIndex: 'obp', key: 'obp',
      render: v => v != null ? Number(v).toFixed(3) : '-' },
    { title: 'SLG', dataIndex: 'slg', key: 'slg',
      render: v => v != null ? Number(v).toFixed(3) : '-' },
    { title: 'OPS', dataIndex: 'ops', key: 'ops',
      render: v => v != null ? Number(v).toFixed(3) : '-' },
  ]

  const pitcherColumns = [
    { title: '排名', dataIndex: 'rank', key: 'rank', width: 50,
      render: (_, __, idx) => <span style={{ color: NAVY, fontWeight: 700 }}>{idx + 1}</span> },
    { title: '球員', dataIndex: 'player_name', key: 'player_name',
      render: (name, row) => (
        <a onClick={() => navigate(`/players/${row.player_id}`)}
          style={{ color: NAVY, fontWeight: 600, cursor: 'pointer' }}>{name}</a>
      )
    },
    { title: 'IP', dataIndex: 'ip', key: 'ip' },
    { title: 'W', dataIndex: 'w', key: 'w' },
    { title: 'L', dataIndex: 'l', key: 'l' },
    { title: 'SV', dataIndex: 'sv', key: 'sv' },
    { title: 'ER', dataIndex: 'er', key: 'er' },
    { title: 'SO', dataIndex: 'so', key: 'so' },
    { title: 'ERA', dataIndex: 'era', key: 'era',
      render: v => v != null ? Number(v).toFixed(2) : '-' },
    { title: 'WHIP', dataIndex: 'whip', key: 'whip',
      render: v => v != null ? Number(v).toFixed(2) : '-' },
  ]

  const recentGameColumns = [
    { title: '日期', dataIndex: 'game_date', key: 'game_date',
      render: v => dayjs(v).format('YYYY-MM-DD') },
    { title: '主隊', dataIndex: 'home_team_name', key: 'home_team_name' },
    { title: '比分', key: 'score',
      render: (_, row) => (
        <span style={{ fontWeight: 700, fontSize: 16 }}>
          {row.home_score ?? '-'} : {row.away_score ?? '-'}
        </span>
      )
    },
    { title: '客隊', dataIndex: 'away_team_name', key: 'away_team_name' },
    { title: '場地', dataIndex: 'venue', key: 'venue' },
  ]

  const upcomingGameColumns = [
    { title: '日期', dataIndex: 'game_date', key: 'game_date',
      render: v => dayjs(v).format('YYYY-MM-DD') },
    { title: '主隊', dataIndex: 'home_team_name', key: 'home_team_name' },
    { title: 'vs', key: 'vs', width: 40, render: () => <span style={{ color: '#999' }}>vs</span> },
    { title: '客隊', dataIndex: 'away_team_name', key: 'away_team_name' },
    { title: '場地', dataIndex: 'venue', key: 'venue' },
    { title: '時間', dataIndex: 'game_time', key: 'game_time',
      render: v => v ? v.slice(0, 5) : '-' },
  ]

  return (
    <div className="p-6" style={{ background: '#f5f7fa', minHeight: '100vh' }}>
      {/* Header */}
      <div className="mb-6">
        <h1 style={{ color: NAVY, fontSize: 28, fontWeight: 800, margin: 0 }}>
          儀表板總覽
        </h1>
        <p style={{ color: '#666', marginTop: 4 }}>棒球球員管理系統</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 gap-4 mb-6" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <Card bordered={false} style={{ background: NAVY, borderRadius: 12 }}>
          <Statistic
            title={<span style={{ color: '#a8b8d0' }}>球隊數</span>}
            value={summary.team_count ?? 0}
            prefix={<TeamOutlined style={{ color: '#fff' }} />}
            valueStyle={{ color: '#fff', fontSize: 36, fontWeight: 800 }}
          />
        </Card>
        <Card bordered={false} style={{ background: '#1e6b3c', borderRadius: 12 }}>
          <Statistic
            title={<span style={{ color: '#a8d8b8' }}>活躍球員</span>}
            value={summary.active_players ?? 0}
            prefix={<UserOutlined style={{ color: '#fff' }} />}
            valueStyle={{ color: '#fff', fontSize: 36, fontWeight: 800 }}
          />
        </Card>
        <Card bordered={false} style={{ background: '#7c5b1a', borderRadius: 12 }}>
          <Statistic
            title={<span style={{ color: '#e8d8a8' }}>完賽場次</span>}
            value={summary.completed_games ?? 0}
            prefix={<TrophyOutlined style={{ color: '#fff' }} />}
            valueStyle={{ color: '#fff', fontSize: 36, fontWeight: 800 }}
          />
        </Card>
        <Card bordered={false} style={{ background: RED, borderRadius: 12 }}>
          <Statistic
            title={<span style={{ color: '#f0a8a8' }}>傷停球員</span>}
            value={summary.il_players ?? 0}
            prefix={<MedicineBoxOutlined style={{ color: '#fff' }} />}
            valueStyle={{ color: '#fff', fontSize: 36, fontWeight: 800 }}
          />
        </Card>
      </div>

      {/* Main content grid */}
      <div className="grid gap-6" style={{ gridTemplateColumns: '1fr 1fr' }}>
        {/* Top Batters */}
        <Card
          title={<span style={{ color: NAVY, fontWeight: 700 }}>打擊排行榜 Top 5</span>}
          bordered={false}
          style={{ borderRadius: 12, gridColumn: '1 / -1' }}
          headStyle={{ borderBottom: `3px solid ${NAVY}` }}
        >
          <Table
            dataSource={topBatters.slice(0, 5)}
            columns={batterColumns}
            rowKey={(r, i) => r.player_id ?? i}
            pagination={false}
            size="small"
          />
        </Card>

        {/* Top Pitchers */}
        <Card
          title={<span style={{ color: NAVY, fontWeight: 700 }}>投球排行榜 Top 5</span>}
          bordered={false}
          style={{ borderRadius: 12, gridColumn: '1 / -1' }}
          headStyle={{ borderBottom: `3px solid ${NAVY}` }}
        >
          <Table
            dataSource={topPitchers.slice(0, 5)}
            columns={pitcherColumns}
            rowKey={(r, i) => r.player_id ?? i}
            pagination={false}
            size="small"
          />
        </Card>

        {/* Recent Games */}
        <Card
          title={<span style={{ color: NAVY, fontWeight: 700 }}>近期比賽結果</span>}
          bordered={false}
          style={{ borderRadius: 12 }}
          headStyle={{ borderBottom: `3px solid ${NAVY}` }}
        >
          <Table
            dataSource={recentGames.slice(0, 5)}
            columns={recentGameColumns}
            rowKey={(r, i) => r.game_id ?? i}
            pagination={false}
            size="small"
            onRow={row => ({ onClick: () => navigate(`/games/${row.game_id}`) })}
          />
        </Card>

        {/* Upcoming Games */}
        <Card
          title={<span style={{ color: NAVY, fontWeight: 700 }}>即將到來的比賽</span>}
          bordered={false}
          style={{ borderRadius: 12 }}
          headStyle={{ borderBottom: `3px solid ${NAVY}` }}
        >
          <Table
            dataSource={upcomingGames.slice(0, 5)}
            columns={upcomingGameColumns}
            rowKey={(r, i) => r.game_id ?? i}
            pagination={false}
            size="small"
            onRow={row => ({ onClick: () => navigate(`/games/${row.game_id}`) })}
          />
        </Card>

        {/* IL Players */}
        <Card
          title={<span style={{ color: NAVY, fontWeight: 700 }}>傷停名單 (IL)</span>}
          bordered={false}
          style={{ borderRadius: 12, gridColumn: '1 / -1' }}
          headStyle={{ borderBottom: `3px solid ${RED}` }}
        >
          {ilPlayers.length === 0 ? (
            <p style={{ color: '#999' }}>目前無傷停球員</p>
          ) : (
            <Space wrap>
              {ilPlayers.map((p, i) => (
                <Tag
                  key={p.player_id ?? i}
                  color="red"
                  style={{ fontSize: 13, padding: '4px 10px', cursor: 'pointer' }}
                  onClick={() => navigate(`/players/${p.player_id}`)}
                >
                  <MedicineBoxOutlined /> {p.player_name}
                  {p.il_type && <span style={{ opacity: 0.75 }}> ({p.il_type})</span>}
                </Tag>
              ))}
            </Space>
          )}
        </Card>
      </div>
    </div>
  )
}
