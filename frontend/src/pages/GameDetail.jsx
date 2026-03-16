import React, { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Table, Form, Modal, Input, Select, Button, Tag, Card,
  Space, Tabs, Alert, message, Spin, InputNumber, Row, Col,
  Statistic, Divider, Descriptions
} from 'antd'
import {
  ArrowLeftOutlined, EditOutlined, PlusOutlined
} from '@ant-design/icons'
import { gameApi, statsApi, teamApi } from '../services/api'
import dayjs from 'dayjs'

const { Option } = Select
const NAVY = '#1a2a4a'

const STATUS_MAP = {
  scheduled: { color: 'blue', label: '預定' },
  completed: { color: 'green', label: '完賽' },
  postponed: { color: 'orange', label: '延期' },
  cancelled: { color: 'red', label: '取消' },
}

const POSITIONS = ['SP', 'RP', 'CL', 'C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'DH']

export default function GameDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [resultForm] = Form.useForm()
  const [battingForm] = Form.useForm()
  const [pitchingForm] = Form.useForm()
  const [lineupForm] = Form.useForm()

  const [game, setGame] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [battingStats, setBattingStats] = useState([])
  const [pitchingStats, setPitchingStats] = useState([])
  const [fieldingStats, setFieldingStats] = useState([])
  const [allPlayers, setAllPlayers] = useState([])

  const [resultModalOpen, setResultModalOpen] = useState(false)
  const [battingModalOpen, setBattingModalOpen] = useState(false)
  const [pitchingModalOpen, setPitchingModalOpen] = useState(false)
  const [lineupModalOpen, setLineupModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  const fetchGame = () => {
    gameApi.getOne(id)
      .then(res => {
        setGame(res.data || res)
        setLoading(false)
      })
      .catch(err => {
        setError(err?.message || '載入比賽失敗')
        setLoading(false)
      })
  }

  const fetchStats = () => {
    statsApi.getBatting({ game_id: id })
      .then(res => setBattingStats(res.data || res || [])).catch(() => {})
    statsApi.getPitching({ game_id: id })
      .then(res => setPitchingStats(res.data || res || [])).catch(() => {})
    statsApi.getFielding({ game_id: id })
      .then(res => setFieldingStats(res.data || res || [])).catch(() => {})
  }

  useEffect(() => {
    if (!id) return
    fetchGame()
    fetchStats()
  }, [id])

  useEffect(() => {
    if (game) {
      const playerPromises = []
      if (game.home_team_id) {
        playerPromises.push(
          teamApi.getRoster(game.home_team_id)
            .then(res => res.data || res || [])
            .catch(() => [])
        )
      }
      if (game.away_team_id) {
        playerPromises.push(
          teamApi.getRoster(game.away_team_id)
            .then(res => res.data || res || [])
            .catch(() => [])
        )
      }
      Promise.all(playerPromises).then(results => {
        setAllPlayers(results.flat())
      })
    }
  }, [game])

  const handleUpdateResult = () => {
    resultForm.validateFields().then(values => {
      setSaving(true)
      gameApi.update(id, values)
        .then(() => {
          message.success('比賽結果已更新')
          setResultModalOpen(false)
          fetchGame()
          setSaving(false)
        })
        .catch(err => {
          message.error(err?.message || '更新失敗')
          setSaving(false)
        })
    })
  }

  const handleAddBatting = () => {
    battingForm.validateFields().then(values => {
      setSaving(true)
      statsApi.upsertBatting({ ...values, game_id: id })
        .then(() => {
          message.success('打擊成績已新增')
          setBattingModalOpen(false)
          battingForm.resetFields()
          fetchStats()
          setSaving(false)
        })
        .catch(err => {
          message.error(err?.message || '新增失敗')
          setSaving(false)
        })
    })
  }

  const handleAddPitching = () => {
    pitchingForm.validateFields().then(values => {
      setSaving(true)
      statsApi.upsertPitching({ ...values, game_id: id })
        .then(() => {
          message.success('投球成績已新增')
          setPitchingModalOpen(false)
          pitchingForm.resetFields()
          fetchStats()
          setSaving(false)
        })
        .catch(err => {
          message.error(err?.message || '新增失敗')
          setSaving(false)
        })
    })
  }

  if (loading) return <div className="flex justify-center items-center h-64"><Spin size="large" /></div>
  if (error) return <Alert type="error" message={error} className="m-6" />
  if (!game) return <Alert type="warning" message="比賽不存在" className="m-6" />

  const homeLineup = (game.lineup || []).filter(l => l.team_id === game.home_team_id)
  const awayLineup = (game.lineup || []).filter(l => l.team_id === game.away_team_id)
  const statusInfo = STATUS_MAP[game.status] || { color: 'default', label: game.status }

  const lineupColumns = [
    { title: '打序', dataIndex: 'batting_order', key: 'batting_order', width: 50 },
    { title: '球員', dataIndex: 'player_name', key: 'player_name' },
    { title: '位置', dataIndex: 'position', key: 'position',
      render: v => v ? <Tag color="blue">{v}</Tag> : '-' },
  ]

  const battingColumns = [
    { title: '球員', dataIndex: 'player_name', key: 'player_name', fixed: 'left' },
    { title: '隊伍', dataIndex: 'team_name', key: 'team_name' },
    { title: 'PA', dataIndex: 'pa', key: 'pa' },
    { title: 'AB', dataIndex: 'ab', key: 'ab' },
    { title: 'R', dataIndex: 'r', key: 'r' },
    { title: 'H', dataIndex: 'h', key: 'h' },
    { title: '2B', dataIndex: 'doubles', key: 'doubles' },
    { title: '3B', dataIndex: 'triples', key: 'triples' },
    { title: 'HR', dataIndex: 'hr', key: 'hr' },
    { title: 'RBI', dataIndex: 'rbi', key: 'rbi' },
    { title: 'BB', dataIndex: 'bb', key: 'bb' },
    { title: 'SO', dataIndex: 'so', key: 'so' },
    { title: 'BA', dataIndex: 'ba', key: 'ba',
      render: v => v != null ? Number(v).toFixed(3) : '-' },
  ]

  const pitchingColumns = [
    { title: '球員', dataIndex: 'player_name', key: 'player_name', fixed: 'left' },
    { title: '隊伍', dataIndex: 'team_name', key: 'team_name' },
    { title: 'IP', dataIndex: 'ip', key: 'ip' },
    { title: 'H', dataIndex: 'h', key: 'h' },
    { title: 'R', dataIndex: 'r', key: 'r' },
    { title: 'ER', dataIndex: 'er', key: 'er' },
    { title: 'BB', dataIndex: 'bb', key: 'bb' },
    { title: 'SO', dataIndex: 'so', key: 'so' },
    { title: 'HR', dataIndex: 'hr', key: 'hr' },
    { title: '結果', dataIndex: 'result', key: 'result',
      render: v => {
        if (!v) return '-'
        const color = v === 'W' ? 'green' : v === 'L' ? 'red' : v === 'SV' ? 'blue' : 'default'
        return <Tag color={color}>{v}</Tag>
      }
    },
  ]

  const fieldingColumns = [
    { title: '球員', dataIndex: 'player_name', key: 'player_name' },
    { title: '位置', dataIndex: 'position', key: 'position' },
    { title: 'PO', dataIndex: 'po', key: 'po' },
    { title: 'A', dataIndex: 'a', key: 'a' },
    { title: 'E', dataIndex: 'e', key: 'e' },
    { title: 'DP', dataIndex: 'dp', key: 'dp' },
    { title: 'FLD%', dataIndex: 'fld_pct', key: 'fld_pct',
      render: v => v != null ? Number(v).toFixed(3) : '-' },
  ]

  const tabItems = [
    {
      key: 'lineup',
      label: '先發名單',
      children: (
        <div>
          <div className="mb-4">
            <Button type="primary" icon={<PlusOutlined />}
              style={{ background: NAVY, borderColor: NAVY }}
              onClick={() => { lineupForm.resetFields(); setLineupModalOpen(true) }}>
              設定先發名單
            </Button>
          </div>
          <Row gutter={24}>
            <Col span={12}>
              <Card title={<span style={{ color: NAVY, fontWeight: 600 }}>{game.home_team_name} (主隊)</span>}
                bordered={false} size="small">
                <Table
                  dataSource={homeLineup}
                  columns={lineupColumns}
                  rowKey={(r, i) => r.lineup_id ?? i}
                  pagination={false}
                  size="small"
                />
              </Card>
            </Col>
            <Col span={12}>
              <Card title={<span style={{ color: NAVY, fontWeight: 600 }}>{game.away_team_name} (客隊)</span>}
                bordered={false} size="small">
                <Table
                  dataSource={awayLineup}
                  columns={lineupColumns}
                  rowKey={(r, i) => r.lineup_id ?? i}
                  pagination={false}
                  size="small"
                />
              </Card>
            </Col>
          </Row>
        </div>
      )
    },
    {
      key: 'batting',
      label: '打擊成績',
      children: (
        <div>
          <div className="mb-4">
            <Button type="primary" icon={<PlusOutlined />}
              style={{ background: NAVY, borderColor: NAVY }}
              onClick={() => { battingForm.resetFields(); setBattingModalOpen(true) }}>
              新增打擊成績
            </Button>
          </div>
          <Table
            dataSource={battingStats}
            columns={battingColumns}
            rowKey={(r, i) => r.stat_id ?? i}
            pagination={false}
            size="small"
            scroll={{ x: true }}
          />
        </div>
      )
    },
    {
      key: 'pitching',
      label: '投球成績',
      children: (
        <div>
          <div className="mb-4">
            <Button type="primary" icon={<PlusOutlined />}
              style={{ background: NAVY, borderColor: NAVY }}
              onClick={() => { pitchingForm.resetFields(); setPitchingModalOpen(true) }}>
              新增投球成績
            </Button>
          </div>
          <Table
            dataSource={pitchingStats}
            columns={pitchingColumns}
            rowKey={(r, i) => r.stat_id ?? i}
            pagination={false}
            size="small"
            scroll={{ x: true }}
          />
        </div>
      )
    },
    {
      key: 'fielding',
      label: '守備成績',
      children: (
        <Table
          dataSource={fieldingStats}
          columns={fieldingColumns}
          rowKey={(r, i) => r.stat_id ?? i}
          pagination={false}
          size="small"
        />
      )
    },
  ]

  return (
    <div className="p-6" style={{ background: '#f5f7fa', minHeight: '100vh' }}>
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/games')}>返回</Button>
        <h1 style={{ color: NAVY, fontSize: 24, fontWeight: 800, margin: 0 }}>比賽詳情</h1>
      </div>

      {/* Game Info Card */}
      <Card bordered={false} style={{ borderRadius: 12, marginBottom: 24 }}>
        <Row gutter={24} align="middle">
          <Col flex="1">
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 18, color: '#555', marginBottom: 8 }}>
                {game.game_date ? dayjs(game.game_date).format('YYYY年MM月DD日') : ''}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 24 }}>
                <span style={{ fontSize: 22, fontWeight: 700, color: NAVY }}>
                  {game.home_team_name}
                </span>
                <div style={{ textAlign: 'center' }}>
                  {game.status === 'completed' ? (
                    <div style={{ fontSize: 42, fontWeight: 900, color: NAVY, lineHeight: 1 }}>
                      {game.home_score ?? 0} : {game.away_score ?? 0}
                    </div>
                  ) : (
                    <div style={{ fontSize: 24, color: '#aaa' }}>vs</div>
                  )}
                  <Tag color={statusInfo.color} style={{ marginTop: 6 }}>{statusInfo.label}</Tag>
                </div>
                <span style={{ fontSize: 22, fontWeight: 700, color: NAVY }}>
                  {game.away_team_name}
                </span>
              </div>
              <div style={{ marginTop: 12, color: '#666' }}>
                {game.venue && <span style={{ marginRight: 16 }}>場地: {game.venue}</span>}
                {game.weather && <span style={{ marginRight: 16 }}>天氣: {game.weather}</span>}
                {game.attendance != null && <span>觀眾: {game.attendance?.toLocaleString()}</span>}
              </div>
            </div>
          </Col>
          <Col>
            <Button icon={<EditOutlined />}
              onClick={() => {
                resultForm.setFieldsValue({
                  home_score: game.home_score,
                  away_score: game.away_score,
                  status: game.status,
                  notes: game.notes,
                })
                setResultModalOpen(true)
              }}>
              更新比賽結果
            </Button>
          </Col>
        </Row>
      </Card>

      {/* Tabs */}
      <Card bordered={false} style={{ borderRadius: 12 }}>
        <Tabs items={tabItems} defaultActiveKey="lineup" />
      </Card>

      {/* Update Result Modal */}
      <Modal
        title={<span style={{ color: NAVY, fontWeight: 700 }}>更新比賽結果</span>}
        open={resultModalOpen}
        onCancel={() => setResultModalOpen(false)}
        onOk={handleUpdateResult}
        confirmLoading={saving}
        okText="更新" cancelText="取消"
      >
        <Form form={resultForm} layout="vertical">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="home_score" label={`主隊得分 (${game.home_team_name})`}>
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="away_score" label={`客隊得分 (${game.away_team_name})`}>
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="status" label="比賽狀態">
            <Select>
              {Object.entries(STATUS_MAP).map(([k, v]) =>
                <Option key={k} value={k}>{v.label}</Option>
              )}
            </Select>
          </Form.Item>
          <Form.Item name="notes" label="備註">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>

      {/* Batting Stats Modal */}
      <Modal
        title={<span style={{ color: NAVY, fontWeight: 700 }}>新增打擊成績</span>}
        open={battingModalOpen}
        onCancel={() => setBattingModalOpen(false)}
        onOk={handleAddBatting}
        confirmLoading={saving}
        okText="新增" cancelText="取消"
        width={600}
      >
        <Form form={battingForm} layout="vertical">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="player_id" label="球員" rules={[{ required: true }]}>
                <Select
                  showSearch
                  placeholder="選擇球員"
                  filterOption={(input, option) =>
                    option.children?.toLowerCase().includes(input.toLowerCase())
                  }
                >
                  {allPlayers.map(p => (
                    <Option key={p.player_id} value={p.player_id}>{p.player_name}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="team_id" label="隊伍" rules={[{ required: true }]}>
                <Select placeholder="選擇隊伍">
                  <Option value={game.home_team_id}>{game.home_team_name}</Option>
                  <Option value={game.away_team_id}>{game.away_team_name}</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            {['pa', 'ab', 'r', 'h', 'doubles', 'triples', 'hr', 'rbi', 'bb', 'so', 'sb', 'hbp'].map(field => (
              <Col span={6} key={field}>
                <Form.Item name={field} label={field.toUpperCase()}>
                  <InputNumber min={0} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
            ))}
          </Row>
        </Form>
      </Modal>

      {/* Pitching Stats Modal */}
      <Modal
        title={<span style={{ color: NAVY, fontWeight: 700 }}>新增投球成績</span>}
        open={pitchingModalOpen}
        onCancel={() => setPitchingModalOpen(false)}
        onOk={handleAddPitching}
        confirmLoading={saving}
        okText="新增" cancelText="取消"
        width={600}
      >
        <Form form={pitchingForm} layout="vertical">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="player_id" label="球員" rules={[{ required: true }]}>
                <Select
                  showSearch
                  placeholder="選擇球員"
                  filterOption={(input, option) =>
                    option.children?.toLowerCase().includes(input.toLowerCase())
                  }
                >
                  {allPlayers.map(p => (
                    <Option key={p.player_id} value={p.player_id}>{p.player_name}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="team_id" label="隊伍" rules={[{ required: true }]}>
                <Select placeholder="選擇隊伍">
                  <Option value={game.home_team_id}>{game.home_team_name}</Option>
                  <Option value={game.away_team_id}>{game.away_team_name}</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={12}>
            {[
              { field: 'ip', label: 'IP' },
              { field: 'h', label: 'H' },
              { field: 'r', label: 'R' },
              { field: 'er', label: 'ER' },
              { field: 'bb', label: 'BB' },
              { field: 'so', label: 'SO' },
              { field: 'hr', label: 'HR' },
              { field: 'hbp', label: 'HBP' },
            ].map(({ field, label }) => (
              <Col span={6} key={field}>
                <Form.Item name={field} label={label}>
                  <InputNumber min={0} step={field === 'ip' ? 0.1 : 1} style={{ width: '100%' }} />
                </Form.Item>
              </Col>
            ))}
          </Row>
          <Form.Item name="result" label="結果">
            <Select allowClear placeholder="投手結果">
              <Option value="W">勝 (W)</Option>
              <Option value="L">敗 (L)</Option>
              <Option value="SV">救援 (SV)</Option>
              <Option value="BS">救援失敗 (BS)</Option>
              <Option value="HLD">中繼成功 (HLD)</Option>
              <Option value="ND">無決定 (ND)</Option>
            </Select>
          </Form.Item>
        </Form>
      </Modal>

      {/* Lineup Modal */}
      <Modal
        title={<span style={{ color: NAVY, fontWeight: 700 }}>設定先發名單</span>}
        open={lineupModalOpen}
        onCancel={() => setLineupModalOpen(false)}
        footer={null}
        width={400}
      >
        <p style={{ color: '#666' }}>先發名單功能開發中...</p>
      </Modal>
    </div>
  )
}
