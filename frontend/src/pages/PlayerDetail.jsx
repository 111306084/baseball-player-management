import React, { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  Table, Form, Modal, Input, Select, DatePicker, Button, Tag, Card,
  Space, Tabs, Badge, Alert, Popconfirm, message, Spin, InputNumber,
  Avatar, Descriptions, Divider, Row, Col
} from 'antd'
import {
  ArrowLeftOutlined, EditOutlined, PlusOutlined, UserOutlined, MedicineBoxOutlined
} from '@ant-design/icons'
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, Tooltip, Legend
} from 'recharts'
import { playerApi, statsApi, injuryApi, teamApi } from '../services/api'
import dayjs from 'dayjs'

const { Option } = Select
const NAVY = '#1a2a4a'
const POSITIONS = ['SP', 'RP', 'CL', 'C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'DH']
const STATUS_MAP = {
  active: { color: 'green', label: '活躍' },
  il_7: { color: 'orange', label: 'IL-7' },
  il_10: { color: 'red', label: 'IL-10' },
  il_15: { color: 'red', label: 'IL-15' },
  il_60: { color: 'volcano', label: 'IL-60' },
  retired: { color: 'default', label: '退役' },
}

export default function PlayerDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [form] = Form.useForm()
  const [injuryForm] = Form.useForm()
  const [trainingForm] = Form.useForm()

  const [player, setPlayer] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [battingStats, setBattingStats] = useState([])
  const [pitchingStats, setPitchingStats] = useState([])
  const [fieldingStats, setFieldingStats] = useState([])
  const [gameLog, setGameLog] = useState([])
  const [injuries, setInjuries] = useState([])
  const [training, setTraining] = useState([])
  const [evaluations, setEvaluations] = useState([])
  const [teams, setTeams] = useState([])

  const [editModalOpen, setEditModalOpen] = useState(false)
  const [injuryModalOpen, setInjuryModalOpen] = useState(false)
  const [trainingModalOpen, setTrainingModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!id) return
    setLoading(true)
    playerApi.getOne(id)
      .then(res => {
        setPlayer(res.data || res)
        setLoading(false)
      })
      .catch(err => {
        setError(err?.message || '載入球員失敗')
        setLoading(false)
      })

    teamApi.getAll().then(res => setTeams(res.data || res || [])).catch(() => {})

    statsApi.getBatting({ player_id: id })
      .then(res => setBattingStats(res.data || res || [])).catch(() => {})
    statsApi.getPitching({ player_id: id })
      .then(res => setPitchingStats(res.data || res || [])).catch(() => {})
    statsApi.getFielding({ player_id: id })
      .then(res => setFieldingStats(res.data || res || [])).catch(() => {})
    playerApi.getGameLog(id)
      .then(res => setGameLog(res.data || res || [])).catch(() => {})
    injuryApi.getAll({ player_id: id })
      .then(res => setInjuries(res.data || res || [])).catch(() => {})
  }, [id])

  const openEdit = () => {
    if (!player) return
    form.setFieldsValue({
      ...player,
      birth_date: player.birth_date ? dayjs(player.birth_date) : null,
    })
    setEditModalOpen(true)
  }

  const handleEditSubmit = () => {
    form.validateFields().then(values => {
      setSaving(true)
      playerApi.update(id, {
        ...values,
        birth_date: values.birth_date ? values.birth_date.format('YYYY-MM-DD') : null,
      })
        .then(res => {
          message.success('更新成功')
          setPlayer(res.data || res)
          setEditModalOpen(false)
          setSaving(false)
        })
        .catch(err => {
          message.error(err?.message || '更新失敗')
          setSaving(false)
        })
    })
  }

  const handleAddInjury = () => {
    injuryForm.validateFields().then(values => {
      setSaving(true)
      injuryApi.create({
        ...values,
        player_id: id,
        injury_date: values.injury_date?.format('YYYY-MM-DD'),
        expected_return: values.expected_return?.format('YYYY-MM-DD'),
      })
        .then(() => {
          message.success('傷病紀錄已新增')
          setInjuryModalOpen(false)
          injuryForm.resetFields()
          injuryApi.getAll({ player_id: id }).then(res => setInjuries(res.data || res || [])).catch(() => {})
          setSaving(false)
        })
        .catch(err => {
          message.error(err?.message || '新增失敗')
          setSaving(false)
        })
    })
  }

  const radarData = () => {
    if (!evaluations.length) return []
    const ev = evaluations[0]
    return [
      { subject: '打擊', value: ev.hit ?? 50 },
      { subject: '力量', value: ev.power ?? 50 },
      { subject: '跑壘', value: ev.run ?? 50 },
      { subject: '傳球', value: ev.arm ?? 50 },
      { subject: '守備', value: ev.field ?? 50 },
    ]
  }

  if (loading) return <div className="flex justify-center items-center h-64"><Spin size="large" /></div>
  if (error) return <Alert type="error" message={error} className="m-6" />
  if (!player) return <Alert type="warning" message="球員不存在" className="m-6" />

  const status = STATUS_MAP[player.status] || { color: 'default', label: player.status }
  const age = player.birth_date
    ? dayjs().diff(dayjs(player.birth_date), 'year')
    : null

  const battingColumns = [
    { title: '賽季', dataIndex: 'season_year', key: 'season_year' },
    { title: '球隊', dataIndex: 'team_name', key: 'team_name' },
    { title: 'G', dataIndex: 'g', key: 'g' },
    { title: 'AB', dataIndex: 'ab', key: 'ab' },
    { title: 'H', dataIndex: 'h', key: 'h' },
    { title: '2B', dataIndex: 'doubles', key: 'doubles' },
    { title: '3B', dataIndex: 'triples', key: 'triples' },
    { title: 'HR', dataIndex: 'hr', key: 'hr' },
    { title: 'RBI', dataIndex: 'rbi', key: 'rbi' },
    { title: 'BB', dataIndex: 'bb', key: 'bb' },
    { title: 'SO', dataIndex: 'so', key: 'so' },
    { title: 'BA', dataIndex: 'ba', key: 'ba', render: v => v != null ? Number(v).toFixed(3) : '-' },
    { title: 'OBP', dataIndex: 'obp', key: 'obp', render: v => v != null ? Number(v).toFixed(3) : '-' },
    { title: 'SLG', dataIndex: 'slg', key: 'slg', render: v => v != null ? Number(v).toFixed(3) : '-' },
    { title: 'OPS', dataIndex: 'ops', key: 'ops', render: v => v != null ? Number(v).toFixed(3) : '-' },
  ]

  const pitchingColumns = [
    { title: '賽季', dataIndex: 'season_year', key: 'season_year' },
    { title: '球隊', dataIndex: 'team_name', key: 'team_name' },
    { title: 'G', dataIndex: 'g', key: 'g' },
    { title: 'GS', dataIndex: 'gs', key: 'gs' },
    { title: 'IP', dataIndex: 'ip', key: 'ip' },
    { title: 'W', dataIndex: 'w', key: 'w' },
    { title: 'L', dataIndex: 'l', key: 'l' },
    { title: 'SV', dataIndex: 'sv', key: 'sv' },
    { title: 'ER', dataIndex: 'er', key: 'er' },
    { title: 'SO', dataIndex: 'so', key: 'so' },
    { title: 'BB', dataIndex: 'bb', key: 'bb' },
    { title: 'ERA', dataIndex: 'era', key: 'era', render: v => v != null ? Number(v).toFixed(2) : '-' },
    { title: 'WHIP', dataIndex: 'whip', key: 'whip', render: v => v != null ? Number(v).toFixed(2) : '-' },
    { title: 'K/9', dataIndex: 'k9', key: 'k9', render: v => v != null ? Number(v).toFixed(1) : '-' },
    { title: 'BB/9', dataIndex: 'bb9', key: 'bb9', render: v => v != null ? Number(v).toFixed(1) : '-' },
    { title: 'FIP', dataIndex: 'fip', key: 'fip', render: v => v != null ? Number(v).toFixed(2) : '-' },
  ]

  const fieldingColumns = [
    { title: '賽季', dataIndex: 'season_year', key: 'season_year' },
    { title: '位置', dataIndex: 'position', key: 'position' },
    { title: 'G', dataIndex: 'g', key: 'g' },
    { title: 'GS', dataIndex: 'gs', key: 'gs' },
    { title: 'INN', dataIndex: 'inn', key: 'inn' },
    { title: 'PO', dataIndex: 'po', key: 'po' },
    { title: 'A', dataIndex: 'a', key: 'a' },
    { title: 'E', dataIndex: 'e', key: 'e' },
    { title: 'DP', dataIndex: 'dp', key: 'dp' },
    { title: 'FLD%', dataIndex: 'fld_pct', key: 'fld_pct',
      render: v => v != null ? Number(v).toFixed(3) : '-' },
  ]

  const gameLogColumns = [
    { title: '日期', dataIndex: 'game_date', key: 'game_date',
      render: v => dayjs(v).format('YYYY-MM-DD') },
    { title: '對手', dataIndex: 'opponent_name', key: 'opponent_name' },
    { title: 'AB', dataIndex: 'ab', key: 'ab' },
    { title: 'H', dataIndex: 'h', key: 'h' },
    { title: 'HR', dataIndex: 'hr', key: 'hr' },
    { title: 'RBI', dataIndex: 'rbi', key: 'rbi' },
    { title: 'BB', dataIndex: 'bb', key: 'bb' },
    { title: 'SO', dataIndex: 'so', key: 'so' },
    { title: 'BA', dataIndex: 'ba_game', key: 'ba_game',
      render: v => v != null ? Number(v).toFixed(3) : '-' },
  ]

  const injuryColumns = [
    { title: 'IL類型', dataIndex: 'il_type', key: 'il_type',
      render: v => <Tag color="red">{v}</Tag> },
    { title: '傷病部位', dataIndex: 'injury_body_part', key: 'injury_body_part' },
    { title: '傷病類型', dataIndex: 'injury_type', key: 'injury_type' },
    { title: '受傷日期', dataIndex: 'injury_date', key: 'injury_date',
      render: v => v ? dayjs(v).format('YYYY-MM-DD') : '-' },
    { title: '預計復出', dataIndex: 'expected_return', key: 'expected_return',
      render: v => v ? dayjs(v).format('YYYY-MM-DD') : '-' },
    { title: '實際復出', dataIndex: 'actual_return', key: 'actual_return',
      render: v => v ? dayjs(v).format('YYYY-MM-DD') : '尚未復出' },
    { title: '狀態', dataIndex: 'is_active', key: 'is_active',
      render: v => v ? <Tag color="red">傷停中</Tag> : <Tag color="green">已復出</Tag> },
  ]

  const tabItems = [
    {
      key: 'batting',
      label: '打擊成績',
      children: (
        <Table
          dataSource={battingStats}
          columns={battingColumns}
          rowKey={(r, i) => r.stat_id ?? i}
          pagination={false}
          size="small"
          scroll={{ x: true }}
        />
      )
    },
    {
      key: 'pitching',
      label: '投球成績',
      children: (
        <Table
          dataSource={pitchingStats}
          columns={pitchingColumns}
          rowKey={(r, i) => r.stat_id ?? i}
          pagination={false}
          size="small"
          scroll={{ x: true }}
        />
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
          scroll={{ x: true }}
        />
      )
    },
    {
      key: 'gamelog',
      label: '逐場成績',
      children: (
        <Table
          dataSource={gameLog}
          columns={gameLogColumns}
          rowKey={(r, i) => r.game_id ?? i}
          pagination={{ pageSize: 20 }}
          size="small"
        />
      )
    },
    {
      key: 'injury',
      label: '傷病紀錄',
      children: (
        <div>
          <div className="mb-4">
            <Button type="primary" icon={<PlusOutlined />}
              style={{ background: NAVY, borderColor: NAVY }}
              onClick={() => { injuryForm.resetFields(); setInjuryModalOpen(true) }}>
              新增傷病紀錄
            </Button>
          </div>
          <Table
            dataSource={injuries}
            columns={injuryColumns}
            rowKey={(r, i) => r.injury_id ?? i}
            pagination={false}
            size="small"
          />
        </div>
      )
    },
    {
      key: 'training',
      label: '訓練紀錄',
      children: (
        <div>
          <div className="mb-4">
            <Button type="primary" icon={<PlusOutlined />}
              style={{ background: NAVY, borderColor: NAVY }}
              onClick={() => { trainingForm.resetFields(); setTrainingModalOpen(true) }}>
              新增訓練紀錄
            </Button>
          </div>
          <Table
            dataSource={training}
            columns={[
              { title: '日期', dataIndex: 'training_date', key: 'training_date',
                render: v => v ? dayjs(v).format('YYYY-MM-DD') : '-' },
              { title: '訓練類型', dataIndex: 'training_type', key: 'training_type' },
              { title: '時間(分鐘)', dataIndex: 'duration_minutes', key: 'duration_minutes' },
              { title: '強度', dataIndex: 'intensity', key: 'intensity' },
              { title: '備註', dataIndex: 'notes', key: 'notes' },
            ]}
            rowKey={(r, i) => r.training_id ?? i}
            pagination={false}
            size="small"
          />
        </div>
      )
    },
    {
      key: 'evaluation',
      label: '球員評估',
      children: (
        <Row gutter={24}>
          <Col span={12}>
            <Card title="能力雷達圖" bordered={false}>
              {radarData().length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <RadarChart data={radarData()}>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="subject" />
                    <Radar name="評分" dataKey="value" stroke={NAVY} fill={NAVY} fillOpacity={0.4} />
                    <Tooltip />
                    <Legend />
                  </RadarChart>
                </ResponsiveContainer>
              ) : (
                <p style={{ color: '#999' }}>尚無評估資料</p>
              )}
            </Card>
          </Col>
          <Col span={12}>
            <Card title="評估詳情" bordered={false}>
              {evaluations.length > 0 ? (
                <Descriptions column={1} size="small">
                  {evaluations.map((ev, i) => (
                    <React.Fragment key={i}>
                      <Descriptions.Item label="打擊">{ev.hit ?? '-'}/80</Descriptions.Item>
                      <Descriptions.Item label="力量">{ev.power ?? '-'}/80</Descriptions.Item>
                      <Descriptions.Item label="跑壘">{ev.run ?? '-'}/80</Descriptions.Item>
                      <Descriptions.Item label="傳球">{ev.arm ?? '-'}/80</Descriptions.Item>
                      <Descriptions.Item label="守備">{ev.field ?? '-'}/80</Descriptions.Item>
                      <Descriptions.Item label="評估日期">
                        {ev.eval_date ? dayjs(ev.eval_date).format('YYYY-MM-DD') : '-'}
                      </Descriptions.Item>
                    </React.Fragment>
                  ))}
                </Descriptions>
              ) : (
                <p style={{ color: '#999' }}>尚無評估資料</p>
              )}
            </Card>
          </Col>
        </Row>
      )
    },
  ]

  return (
    <div className="p-6" style={{ background: '#f5f7fa', minHeight: '100vh' }}>
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/players')}>
          返回
        </Button>
        <h1 style={{ color: NAVY, fontSize: 24, fontWeight: 800, margin: 0 }}>
          球員詳情
        </h1>
      </div>

      {/* Player Info Card */}
      <Card bordered={false} style={{ borderRadius: 12, marginBottom: 24 }}>
        <Row gutter={24} align="middle">
          <Col flex="80px">
            <Avatar size={80} icon={<UserOutlined />}
              style={{ background: NAVY, fontSize: 36 }}>
              {player.jersey_number != null ? `#${player.jersey_number}` : null}
            </Avatar>
          </Col>
          <Col flex="1">
            <div className="flex items-center gap-3 mb-2">
              <span style={{ fontSize: 26, fontWeight: 800, color: NAVY }}>
                {player.player_name}
              </span>
              {player.jersey_number != null && (
                <span style={{ fontSize: 18, color: '#666' }}>#{player.jersey_number}</span>
              )}
              <Tag color={status.color} style={{ fontSize: 13 }}>{status.label}</Tag>
            </div>
            <Space wrap>
              {player.primary_position && <Tag color="blue">{player.primary_position}</Tag>}
              {player.team_name && <span style={{ color: '#555' }}>{player.team_name}</span>}
              {age != null && <span style={{ color: '#555' }}>{age} 歲</span>}
              {(player.height_cm || player.weight_kg) && (
                <span style={{ color: '#555' }}>
                  {player.height_cm ? `${player.height_cm}cm` : ''}
                  {player.height_cm && player.weight_kg ? ' / ' : ''}
                  {player.weight_kg ? `${player.weight_kg}kg` : ''}
                </span>
              )}
              {player.bats && player.throws && (
                <span style={{ color: '#555' }}>打:{player.bats} 投:{player.throws}</span>
              )}
              {player.nationality && <span style={{ color: '#555' }}>{player.nationality}</span>}
            </Space>
            {player.bio && (
              <p style={{ color: '#666', marginTop: 8, marginBottom: 0 }}>{player.bio}</p>
            )}
          </Col>
          <Col>
            <Button type="primary" icon={<EditOutlined />} onClick={openEdit}
              style={{ background: NAVY, borderColor: NAVY }}>
              編輯球員
            </Button>
          </Col>
        </Row>
      </Card>

      {/* Tabs */}
      <Card bordered={false} style={{ borderRadius: 12 }}>
        <Tabs items={tabItems} defaultActiveKey="batting" />
      </Card>

      {/* Edit Modal */}
      <Modal
        title={<span style={{ color: NAVY, fontWeight: 700 }}>編輯球員</span>}
        open={editModalOpen}
        onCancel={() => setEditModalOpen(false)}
        onOk={handleEditSubmit}
        confirmLoading={saving}
        okText="更新" cancelText="取消"
        width={700}
      >
        <Form form={form} layout="vertical" style={{ maxHeight: '65vh', overflowY: 'auto' }}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="player_name" label="球員姓名" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="jersey_number" label="背號">
                <InputNumber min={0} max={99} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="primary_position" label="主要位置" rules={[{ required: true }]}>
                <Select>{POSITIONS.map(p => <Option key={p} value={p}>{p}</Option>)}</Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="team_id" label="球隊">
                <Select allowClear placeholder="選擇球隊">
                  {teams.map(t => <Option key={t.team_id} value={t.team_id}>{t.team_name}</Option>)}
                </Select>
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="bats" label="打擊慣用手">
                <Select placeholder="打擊">
                  <Option value="R">右打(R)</Option>
                  <Option value="L">左打(L)</Option>
                  <Option value="S">兩打(S)</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="throws" label="投擲慣用手">
                <Select placeholder="投擲">
                  <Option value="R">右投(R)</Option>
                  <Option value="L">左投(L)</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="birth_date" label="生日">
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="height_cm" label="身高(cm)">
                <InputNumber style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="weight_kg" label="體重(kg)">
                <InputNumber style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="birth_place" label="出生地">
                <Input />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="nationality" label="國籍">
                <Input />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="status" label="狀態">
                <Select>
                  {Object.entries(STATUS_MAP).map(([k, v]) =>
                    <Option key={k} value={k}>{v.label}</Option>
                  )}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="bio" label="球員簡介">
            <Input.TextArea rows={3} />
          </Form.Item>
        </Form>
      </Modal>

      {/* Injury Modal */}
      <Modal
        title={<span style={{ color: NAVY, fontWeight: 700 }}>新增傷病紀錄</span>}
        open={injuryModalOpen}
        onCancel={() => setInjuryModalOpen(false)}
        onOk={handleAddInjury}
        confirmLoading={saving}
        okText="新增" cancelText="取消"
      >
        <Form form={injuryForm} layout="vertical">
          <Form.Item name="il_type" label="IL類型" rules={[{ required: true }]}>
            <Select>
              <Option value="il_7">IL-7</Option>
              <Option value="il_10">IL-10</Option>
              <Option value="il_15">IL-15</Option>
              <Option value="il_60">IL-60</Option>
            </Select>
          </Form.Item>
          <Form.Item name="injury_body_part" label="傷病部位" rules={[{ required: true }]}>
            <Input placeholder="例: 右肩、左膝" />
          </Form.Item>
          <Form.Item name="injury_type" label="傷病類型">
            <Input placeholder="例: 肌肉拉傷、韌帶撕裂" />
          </Form.Item>
          <Form.Item name="injury_date" label="受傷日期" rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="expected_return" label="預計復出日期">
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="notes" label="備註">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>

      {/* Training Modal */}
      <Modal
        title={<span style={{ color: NAVY, fontWeight: 700 }}>新增訓練紀錄</span>}
        open={trainingModalOpen}
        onCancel={() => setTrainingModalOpen(false)}
        onOk={() => {
          trainingForm.validateFields().then(values => {
            setSaving(true)
            import('../services/api').then(({ trainingApi }) => {
              trainingApi.create({
                ...values,
                player_id: id,
                training_date: values.training_date?.format('YYYY-MM-DD'),
              })
                .then(() => {
                  message.success('訓練紀錄已新增')
                  setTrainingModalOpen(false)
                  trainingForm.resetFields()
                  setSaving(false)
                })
                .catch(err => {
                  message.error(err?.message || '新增失敗')
                  setSaving(false)
                })
            })
          })
        }}
        confirmLoading={saving}
        okText="新增" cancelText="取消"
      >
        <Form form={trainingForm} layout="vertical">
          <Form.Item name="training_date" label="訓練日期" rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="training_type" label="訓練類型" rules={[{ required: true }]}>
            <Select placeholder="選擇訓練類型">
              <Option value="batting">打擊訓練</Option>
              <Option value="pitching">投球訓練</Option>
              <Option value="fielding">守備訓練</Option>
              <Option value="running">跑壘訓練</Option>
              <Option value="strength">體能訓練</Option>
              <Option value="rehabilitation">復健訓練</Option>
            </Select>
          </Form.Item>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="duration_minutes" label="時間(分鐘)">
                <InputNumber min={1} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="intensity" label="強度">
                <Select>
                  <Option value="low">低</Option>
                  <Option value="medium">中</Option>
                  <Option value="high">高</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="notes" label="備註">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
