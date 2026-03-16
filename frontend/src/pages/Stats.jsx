import React, { useState, useEffect, useCallback } from 'react'
import {
  Table, Select, Card, Tabs, Input, Button, Row, Col, message, Spin
} from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import { statsApi, teamApi, seasonApi } from '../services/api'

const { Option } = Select
const NAVY = '#1a2a4a'

const goodColor = '#d4edda'
const badColor = '#f8d7da'

function colorizeBA(val) {
  if (val == null) return {}
  const n = Number(val)
  if (n >= 0.300) return { background: goodColor }
  if (n < 0.220) return { background: badColor }
  return {}
}

function colorizeERA(val) {
  if (val == null) return {}
  const n = Number(val)
  if (n <= 3.00) return { background: goodColor }
  if (n >= 5.00) return { background: badColor }
  return {}
}

function colorizeWHIP(val) {
  if (val == null) return {}
  const n = Number(val)
  if (n <= 1.10) return { background: goodColor }
  if (n >= 1.50) return { background: badColor }
  return {}
}

function colorizeOPS(val) {
  if (val == null) return {}
  const n = Number(val)
  if (n >= 0.850) return { background: goodColor }
  if (n < 0.650) return { background: badColor }
  return {}
}

function colorizeFLD(val) {
  if (val == null) return {}
  const n = Number(val)
  if (n >= 0.990) return { background: goodColor }
  if (n < 0.960) return { background: badColor }
  return {}
}

export default function Stats() {
  const [teams, setTeams] = useState([])
  const [seasons, setSeasons] = useState([])

  const [battingData, setBattingData] = useState([])
  const [pitchingData, setPitchingData] = useState([])
  const [fieldingData, setFieldingData] = useState([])

  const [battingFilters, setBattingFilters] = useState({ season_id: '', team_id: '', name: '' })
  const [pitchingFilters, setPitchingFilters] = useState({ season_id: '', team_id: '', name: '' })
  const [fieldingFilters, setFieldingFilters] = useState({ season_id: '', team_id: '', name: '' })

  const [battingLoading, setBattingLoading] = useState(false)
  const [pitchingLoading, setPitchingLoading] = useState(false)
  const [fieldingLoading, setFieldingLoading] = useState(false)

  useEffect(() => {
    teamApi.getAll().then(res => setTeams(res.data || res || [])).catch(() => {})
    seasonApi.getAll().then(res => setSeasons(res.data || res || [])).catch(() => {})
    fetchBatting()
    fetchPitching()
    fetchFielding()
  }, [])

  const fetchBatting = useCallback((overrideFilters) => {
    const f = overrideFilters || battingFilters
    setBattingLoading(true)
    const params = {}
    if (f.season_id) params.season_id = f.season_id
    if (f.team_id) params.team_id = f.team_id
    if (f.name) params.name = f.name
    statsApi.getBatting(params)
      .then(res => { setBattingData(res.data || res || []); setBattingLoading(false) })
      .catch(err => { message.error('載入打擊成績失敗'); setBattingLoading(false) })
  }, [battingFilters])

  const fetchPitching = useCallback((overrideFilters) => {
    const f = overrideFilters || pitchingFilters
    setPitchingLoading(true)
    const params = {}
    if (f.season_id) params.season_id = f.season_id
    if (f.team_id) params.team_id = f.team_id
    if (f.name) params.name = f.name
    statsApi.getPitching(params)
      .then(res => { setPitchingData(res.data || res || []); setPitchingLoading(false) })
      .catch(err => { message.error('載入投球成績失敗'); setPitchingLoading(false) })
  }, [pitchingFilters])

  const fetchFielding = useCallback((overrideFilters) => {
    const f = overrideFilters || fieldingFilters
    setFieldingLoading(true)
    const params = {}
    if (f.season_id) params.season_id = f.season_id
    if (f.team_id) params.team_id = f.team_id
    if (f.name) params.name = f.name
    statsApi.getFielding(params)
      .then(res => { setFieldingData(res.data || res || []); setFieldingLoading(false) })
      .catch(err => { message.error('載入守備成績失敗'); setFieldingLoading(false) })
  }, [fieldingFilters])

  const FilterBar = ({ filters, setFilters, onSearch }) => (
    <Row gutter={12} style={{ marginBottom: 16 }}>
      <Col span={5}>
        <Select
          placeholder="賽季"
          allowClear
          style={{ width: '100%' }}
          value={filters.season_id || undefined}
          onChange={v => setFilters(f => ({ ...f, season_id: v || '' }))}
        >
          {seasons.map(s => (
            <Option key={s.season_id} value={s.season_id}>{s.season_year} {s.season_name}</Option>
          ))}
        </Select>
      </Col>
      <Col span={5}>
        <Select
          placeholder="球隊"
          allowClear
          style={{ width: '100%' }}
          value={filters.team_id || undefined}
          onChange={v => setFilters(f => ({ ...f, team_id: v || '' }))}
        >
          {teams.map(t => <Option key={t.team_id} value={t.team_id}>{t.team_name}</Option>)}
        </Select>
      </Col>
      <Col span={5}>
        <Input
          placeholder="搜尋球員"
          prefix={<SearchOutlined />}
          value={filters.name}
          onChange={e => setFilters(f => ({ ...f, name: e.target.value }))}
          onPressEnter={() => onSearch()}
        />
      </Col>
      <Col span={3}>
        <Button type="primary" icon={<SearchOutlined />} onClick={() => onSearch()}
          style={{ background: NAVY, borderColor: NAVY }}>
          搜尋
        </Button>
      </Col>
    </Row>
  )

  const battingColumns = [
    { title: '球員', dataIndex: 'player_name', key: 'player_name', fixed: 'left', width: 100 },
    { title: '球隊', dataIndex: 'team_name', key: 'team_name', width: 80 },
    { title: '賽季', dataIndex: 'season_year', key: 'season_year', width: 70 },
    { title: 'G', dataIndex: 'g', key: 'g', width: 55, sorter: (a, b) => (a.g ?? 0) - (b.g ?? 0) },
    { title: 'PA', dataIndex: 'pa', key: 'pa', width: 55, sorter: (a, b) => (a.pa ?? 0) - (b.pa ?? 0) },
    { title: 'AB', dataIndex: 'ab', key: 'ab', width: 55, sorter: (a, b) => (a.ab ?? 0) - (b.ab ?? 0) },
    { title: 'H', dataIndex: 'h', key: 'h', width: 55, sorter: (a, b) => (a.h ?? 0) - (b.h ?? 0) },
    { title: 'HR', dataIndex: 'hr', key: 'hr', width: 55, sorter: (a, b) => (a.hr ?? 0) - (b.hr ?? 0) },
    { title: 'RBI', dataIndex: 'rbi', key: 'rbi', width: 60, sorter: (a, b) => (a.rbi ?? 0) - (b.rbi ?? 0) },
    { title: 'BB', dataIndex: 'bb', key: 'bb', width: 55, sorter: (a, b) => (a.bb ?? 0) - (b.bb ?? 0) },
    { title: 'SO', dataIndex: 'so', key: 'so', width: 55, sorter: (a, b) => (a.so ?? 0) - (b.so ?? 0) },
    { title: 'BA', dataIndex: 'ba', key: 'ba', width: 70,
      sorter: (a, b) => (a.ba ?? 0) - (b.ba ?? 0),
      render: (v, row) => <span style={colorizeBA(v)}>{v != null ? Number(v).toFixed(3) : '-'}</span>
    },
    { title: 'OBP', dataIndex: 'obp', key: 'obp', width: 70,
      sorter: (a, b) => (a.obp ?? 0) - (b.obp ?? 0),
      render: v => v != null ? Number(v).toFixed(3) : '-'
    },
    { title: 'SLG', dataIndex: 'slg', key: 'slg', width: 70,
      sorter: (a, b) => (a.slg ?? 0) - (b.slg ?? 0),
      render: v => v != null ? Number(v).toFixed(3) : '-'
    },
    { title: 'OPS', dataIndex: 'ops', key: 'ops', width: 70,
      sorter: (a, b) => (a.ops ?? 0) - (b.ops ?? 0),
      render: (v, row) => <span style={colorizeOPS(v)}>{v != null ? Number(v).toFixed(3) : '-'}</span>
    },
    { title: 'BABIP', dataIndex: 'babip', key: 'babip', width: 70,
      sorter: (a, b) => (a.babip ?? 0) - (b.babip ?? 0),
      render: v => v != null ? Number(v).toFixed(3) : '-'
    },
    { title: 'wOBA', dataIndex: 'woba', key: 'woba', width: 70,
      sorter: (a, b) => (a.woba ?? 0) - (b.woba ?? 0),
      render: v => v != null ? Number(v).toFixed(3) : '-'
    },
  ]

  const pitchingColumns = [
    { title: '球員', dataIndex: 'player_name', key: 'player_name', fixed: 'left', width: 100 },
    { title: '球隊', dataIndex: 'team_name', key: 'team_name', width: 80 },
    { title: '賽季', dataIndex: 'season_year', key: 'season_year', width: 70 },
    { title: 'G', dataIndex: 'g', key: 'g', width: 55, sorter: (a, b) => (a.g ?? 0) - (b.g ?? 0) },
    { title: 'W', dataIndex: 'w', key: 'w', width: 55, sorter: (a, b) => (a.w ?? 0) - (b.w ?? 0) },
    { title: 'L', dataIndex: 'l', key: 'l', width: 55, sorter: (a, b) => (a.l ?? 0) - (b.l ?? 0) },
    { title: 'SV', dataIndex: 'sv', key: 'sv', width: 55, sorter: (a, b) => (a.sv ?? 0) - (b.sv ?? 0) },
    { title: 'IP', dataIndex: 'ip', key: 'ip', width: 60, sorter: (a, b) => (a.ip ?? 0) - (b.ip ?? 0) },
    { title: 'SO', dataIndex: 'so', key: 'so', width: 60, sorter: (a, b) => (a.so ?? 0) - (b.so ?? 0) },
    { title: 'BB', dataIndex: 'bb', key: 'bb', width: 55, sorter: (a, b) => (a.bb ?? 0) - (b.bb ?? 0) },
    { title: 'ERA', dataIndex: 'era', key: 'era', width: 70,
      sorter: (a, b) => (a.era ?? 99) - (b.era ?? 99),
      render: (v, row) => <span style={colorizeERA(v)}>{v != null ? Number(v).toFixed(2) : '-'}</span>
    },
    { title: 'WHIP', dataIndex: 'whip', key: 'whip', width: 70,
      sorter: (a, b) => (a.whip ?? 99) - (b.whip ?? 99),
      render: (v, row) => <span style={colorizeWHIP(v)}>{v != null ? Number(v).toFixed(2) : '-'}</span>
    },
    { title: 'K/9', dataIndex: 'k9', key: 'k9', width: 70,
      sorter: (a, b) => (a.k9 ?? 0) - (b.k9 ?? 0),
      render: v => v != null ? Number(v).toFixed(1) : '-'
    },
    { title: 'BB/9', dataIndex: 'bb9', key: 'bb9', width: 70,
      sorter: (a, b) => (a.bb9 ?? 99) - (b.bb9 ?? 99),
      render: v => v != null ? Number(v).toFixed(1) : '-'
    },
    { title: 'K/BB', dataIndex: 'k_bb', key: 'k_bb', width: 70,
      sorter: (a, b) => (a.k_bb ?? 0) - (b.k_bb ?? 0),
      render: v => v != null ? Number(v).toFixed(2) : '-'
    },
    { title: 'FIP', dataIndex: 'fip', key: 'fip', width: 70,
      sorter: (a, b) => (a.fip ?? 99) - (b.fip ?? 99),
      render: v => v != null ? Number(v).toFixed(2) : '-'
    },
  ]

  const fieldingColumns = [
    { title: '球員', dataIndex: 'player_name', key: 'player_name', fixed: 'left', width: 100 },
    { title: '球隊', dataIndex: 'team_name', key: 'team_name', width: 80 },
    { title: '賽季', dataIndex: 'season_year', key: 'season_year', width: 70 },
    { title: '位置', dataIndex: 'position', key: 'position', width: 65 },
    { title: 'G', dataIndex: 'g', key: 'g', width: 55, sorter: (a, b) => (a.g ?? 0) - (b.g ?? 0) },
    { title: 'GS', dataIndex: 'gs', key: 'gs', width: 55, sorter: (a, b) => (a.gs ?? 0) - (b.gs ?? 0) },
    { title: 'PO', dataIndex: 'po', key: 'po', width: 60, sorter: (a, b) => (a.po ?? 0) - (b.po ?? 0) },
    { title: 'A', dataIndex: 'a', key: 'a', width: 55, sorter: (a, b) => (a.a ?? 0) - (b.a ?? 0) },
    { title: 'E', dataIndex: 'e', key: 'e', width: 55, sorter: (a, b) => (a.e ?? 99) - (b.e ?? 99) },
    { title: 'DP', dataIndex: 'dp', key: 'dp', width: 55, sorter: (a, b) => (a.dp ?? 0) - (b.dp ?? 0) },
    { title: 'FLD%', dataIndex: 'fld_pct', key: 'fld_pct', width: 80,
      sorter: (a, b) => (a.fld_pct ?? 0) - (b.fld_pct ?? 0),
      render: (v, row) => <span style={colorizeFLD(v)}>{v != null ? Number(v).toFixed(3) : '-'}</span>
    },
    { title: 'CS%', dataIndex: 'cs_pct', key: 'cs_pct', width: 70,
      sorter: (a, b) => (a.cs_pct ?? 0) - (b.cs_pct ?? 0),
      render: v => v != null ? `${(Number(v) * 100).toFixed(1)}%` : '-'
    },
  ]

  const tabItems = [
    {
      key: 'batting',
      label: '打擊成績',
      children: (
        <div>
          <FilterBar
            filters={battingFilters}
            setFilters={setBattingFilters}
            onSearch={() => fetchBatting()}
          />
          <Table
            dataSource={battingData}
            columns={battingColumns}
            rowKey={(r, i) => r.stat_id ?? i}
            loading={battingLoading}
            pagination={{ pageSize: 25, showTotal: t => `共 ${t} 筆` }}
            size="small"
            scroll={{ x: 1200 }}
          />
        </div>
      )
    },
    {
      key: 'pitching',
      label: '投球成績',
      children: (
        <div>
          <FilterBar
            filters={pitchingFilters}
            setFilters={setPitchingFilters}
            onSearch={() => fetchPitching()}
          />
          <Table
            dataSource={pitchingData}
            columns={pitchingColumns}
            rowKey={(r, i) => r.stat_id ?? i}
            loading={pitchingLoading}
            pagination={{ pageSize: 25, showTotal: t => `共 ${t} 筆` }}
            size="small"
            scroll={{ x: 1100 }}
          />
        </div>
      )
    },
    {
      key: 'fielding',
      label: '守備成績',
      children: (
        <div>
          <FilterBar
            filters={fieldingFilters}
            setFilters={setFieldingFilters}
            onSearch={() => fetchFielding()}
          />
          <Table
            dataSource={fieldingData}
            columns={fieldingColumns}
            rowKey={(r, i) => r.stat_id ?? i}
            loading={fieldingLoading}
            pagination={{ pageSize: 25, showTotal: t => `共 ${t} 筆` }}
            size="small"
            scroll={{ x: 900 }}
          />
        </div>
      )
    },
  ]

  return (
    <div className="p-6" style={{ background: '#f5f7fa', minHeight: '100vh' }}>
      <div className="flex items-center justify-between mb-6">
        <h1 style={{ color: NAVY, fontSize: 26, fontWeight: 800, margin: 0 }}>成績統計</h1>
        <span style={{ color: '#999', fontSize: 13 }}>
          色彩提示: <span style={{ background: goodColor, padding: '2px 8px' }}>優秀</span>
          {' '}
          <span style={{ background: badColor, padding: '2px 8px' }}>待加強</span>
        </span>
      </div>
      <Card bordered={false} style={{ borderRadius: 12 }}>
        <Tabs items={tabItems} defaultActiveKey="batting" />
      </Card>
    </div>
  )
}
