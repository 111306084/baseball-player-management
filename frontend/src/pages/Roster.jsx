import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Table, Select, Card, Button, Tag, Space, message, Spin, Alert,
  Form, Modal, DatePicker, Input, InputNumber, Divider, Badge, Row, Col
} from 'antd'
import {
  MedicineBoxOutlined, CheckCircleOutlined, UserOutlined
} from '@ant-design/icons'
import { teamApi, injuryApi } from '../services/api'
import dayjs from 'dayjs'

const { Option } = Select
const NAVY = '#1a2a4a'
const RED = '#c8102e'

const POSITION_GROUPS = {
  SP: '先發投手',
  RP: '後援投手',
  CL: '終結者',
  C: '捕手',
  '1B': '一壘手',
  '2B': '二壘手',
  '3B': '三壘手',
  SS: '游擊手',
  LF: '左外野',
  CF: '中外野',
  RF: '右外野',
  DH: '指定打擊',
}

const STATUS_MAP = {
  active: { color: 'green', label: '活躍' },
  il_7: { color: 'orange', label: 'IL-7' },
  il_10: { color: 'red', label: 'IL-10' },
  il_15: { color: 'red', label: 'IL-15' },
  il_60: { color: 'volcano', label: 'IL-60' },
  retired: { color: 'default', label: '退役' },
}

export default function Roster() {
  const navigate = useNavigate()
  const [injuryForm] = Form.useForm()
  const [returnForm] = Form.useForm()

  const [teams, setTeams] = useState([])
  const [selectedTeamId, setSelectedTeamId] = useState(null)
  const [roster, setRoster] = useState({ active: [], il: [] })
  const [loading, setLoading] = useState(false)

  const [injuryModalOpen, setInjuryModalOpen] = useState(false)
  const [returnModalOpen, setReturnModalOpen] = useState(false)
  const [selectedPlayer, setSelectedPlayer] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    teamApi.getAll()
      .then(res => {
        const list = res.data || res || []
        setTeams(list)
        if (list.length > 0) {
          setSelectedTeamId(list[0].team_id)
        }
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!selectedTeamId) return
    setLoading(true)
    teamApi.getRoster(selectedTeamId)
      .then(res => {
        const players = res.data || res || []
        const active = players.filter(p => p.status === 'active')
        const il = players.filter(p => p.status && p.status.startsWith('il_'))
        setRoster({ active, il })
        setLoading(false)
      })
      .catch(err => {
        message.error(err?.message || '載入名單失敗')
        setLoading(false)
      })
  }, [selectedTeamId])

  const openInjuryModal = (player) => {
    setSelectedPlayer(player)
    injuryForm.resetFields()
    setInjuryModalOpen(true)
  }

  const openReturnModal = (player) => {
    setSelectedPlayer(player)
    returnForm.setFieldsValue({ actual_return: dayjs() })
    setReturnModalOpen(true)
  }

  const handleAddToIL = () => {
    injuryForm.validateFields().then(values => {
      setSaving(true)
      injuryApi.create({
        ...values,
        player_id: selectedPlayer.player_id,
        injury_date: values.injury_date?.format('YYYY-MM-DD'),
        expected_return: values.expected_return?.format('YYYY-MM-DD'),
        is_active: true,
      })
        .then(() => {
          message.success(`${selectedPlayer.player_name} 已放入傷停名單`)
          setInjuryModalOpen(false)
          // Refresh roster
          setLoading(true)
          teamApi.getRoster(selectedTeamId)
            .then(res => {
              const players = res.data || res || []
              setRoster({
                active: players.filter(p => p.status === 'active'),
                il: players.filter(p => p.status && p.status.startsWith('il_')),
              })
              setLoading(false)
            }).catch(() => setLoading(false))
          setSaving(false)
        })
        .catch(err => {
          message.error(err?.message || '操作失敗')
          setSaving(false)
        })
    })
  }

  const handleMarkReturn = () => {
    returnForm.validateFields().then(values => {
      if (!selectedPlayer?.injury_id) {
        message.warning('找不到傷病記錄')
        return
      }
      setSaving(true)
      injuryApi.update(selectedPlayer.injury_id, {
        actual_return: values.actual_return?.format('YYYY-MM-DD'),
        is_active: false,
      })
        .then(() => {
          message.success(`${selectedPlayer.player_name} 已標記復出`)
          setReturnModalOpen(false)
          setLoading(true)
          teamApi.getRoster(selectedTeamId)
            .then(res => {
              const players = res.data || res || []
              setRoster({
                active: players.filter(p => p.status === 'active'),
                il: players.filter(p => p.status && p.status.startsWith('il_')),
              })
              setLoading(false)
            }).catch(() => setLoading(false))
          setSaving(false)
        })
        .catch(err => {
          message.error(err?.message || '操作失敗')
          setSaving(false)
        })
    })
  }

  // Group active players by position
  const groupedActive = {}
  roster.active.forEach(p => {
    const pos = p.primary_position || 'OTHER'
    if (!groupedActive[pos]) groupedActive[pos] = []
    groupedActive[pos].push(p)
  })

  const activeColumns = [
    { title: '背號', dataIndex: 'jersey_number', key: 'jersey_number', width: 60,
      render: v => v != null ? `#${v}` : '-' },
    { title: '球員', dataIndex: 'player_name', key: 'player_name',
      render: (name, row) => (
        <a style={{ color: NAVY, fontWeight: 600 }}
          onClick={() => navigate(`/players/${row.player_id}`)}>
          {name}
        </a>
      )
    },
    { title: '位置', dataIndex: 'primary_position', key: 'primary_position',
      render: v => v ? <Tag color="blue">{v}</Tag> : '-' },
    { title: '打/投', key: 'bats_throws',
      render: (_, row) => `${row.bats || '-'}/${row.throws || '-'}` },
    { title: '年齡', dataIndex: 'birth_date', key: 'birth_date', width: 60,
      render: v => v ? dayjs().diff(dayjs(v), 'year') : '-' },
    { title: '狀態', dataIndex: 'status', key: 'status',
      render: v => {
        const s = STATUS_MAP[v] || { color: 'default', label: v }
        return <Tag color={s.color}>{s.label}</Tag>
      }
    },
    { title: '操作', key: 'actions', width: 100,
      render: (_, row) => (
        <Button
          size="small"
          icon={<MedicineBoxOutlined />}
          danger
          onClick={() => openInjuryModal(row)}
        >
          放傷停
        </Button>
      )
    },
  ]

  const ilColumns = [
    { title: '球員', dataIndex: 'player_name', key: 'player_name',
      render: (name, row) => (
        <a style={{ color: NAVY, fontWeight: 600 }}
          onClick={() => navigate(`/players/${row.player_id}`)}>
          {name}
        </a>
      )
    },
    { title: 'IL類型', dataIndex: 'status', key: 'status',
      render: v => {
        const s = STATUS_MAP[v] || { color: 'red', label: v }
        return <Tag color={s.color}>{s.label}</Tag>
      }
    },
    { title: '傷病', dataIndex: 'injury_description', key: 'injury_description',
      render: v => v || '-' },
    { title: '受傷日期', dataIndex: 'injury_date', key: 'injury_date',
      render: v => v ? dayjs(v).format('YYYY-MM-DD') : '-' },
    { title: '預計復出', dataIndex: 'expected_return', key: 'expected_return',
      render: v => v ? dayjs(v).format('YYYY-MM-DD') : '-' },
    { title: '操作', key: 'actions', width: 100,
      render: (_, row) => (
        <Button
          size="small"
          icon={<CheckCircleOutlined />}
          style={{ color: '#22c55e', borderColor: '#22c55e' }}
          onClick={() => openReturnModal(row)}
        >
          復出
        </Button>
      )
    },
  ]

  const activeCount = roster.active.length
  const ilCount = roster.il.length
  const totalCount = activeCount + ilCount

  return (
    <div className="p-6" style={{ background: '#f5f7fa', minHeight: '100vh' }}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 style={{ color: NAVY, fontSize: 26, fontWeight: 800, margin: 0 }}>名單管理</h1>
        <Badge
          count={`${totalCount} 人`}
          style={{ background: NAVY, fontSize: 14, padding: '0 10px', height: 28, lineHeight: '28px' }}
        />
      </div>

      {/* Team Selector */}
      <Card bordered={false} style={{ borderRadius: 12, marginBottom: 16 }}>
        <Row gutter={16} align="middle">
          <Col>
            <span style={{ fontWeight: 600, color: NAVY }}>選擇球隊:</span>
          </Col>
          <Col span={8}>
            <Select
              style={{ width: '100%' }}
              value={selectedTeamId}
              onChange={v => setSelectedTeamId(v)}
              placeholder="選擇球隊"
            >
              {teams.map(t => (
                <Option key={t.team_id} value={t.team_id}>{t.team_name}</Option>
              ))}
            </Select>
          </Col>
          <Col>
            <Space>
              <Tag color="green">活躍: {activeCount} 人</Tag>
              <Tag color="red">傷停: {ilCount} 人</Tag>
              <Tag color={NAVY}>總計: {totalCount} 人</Tag>
            </Space>
          </Col>
        </Row>
      </Card>

      {loading ? (
        <div className="flex justify-center items-center h-32"><Spin /></div>
      ) : (
        <>
          {/* Active Roster - Grouped by Position */}
          <Card
            title={
              <span style={{ color: NAVY, fontWeight: 700 }}>
                活躍名單
                <Badge count={activeCount} style={{ background: '#22c55e', marginLeft: 8 }} />
              </span>
            }
            bordered={false}
            style={{ borderRadius: 12, marginBottom: 16 }}
            headStyle={{ borderBottom: `3px solid ${NAVY}` }}
          >
            {Object.entries(POSITION_GROUPS).map(([pos, label]) => {
              const players = groupedActive[pos]
              if (!players || players.length === 0) return null
              return (
                <div key={pos} style={{ marginBottom: 16 }}>
                  <div style={{
                    background: '#eef2f8', padding: '4px 12px', borderRadius: 4,
                    fontWeight: 700, color: NAVY, marginBottom: 4
                  }}>
                    {pos} - {label} ({players.length})
                  </div>
                  <Table
                    dataSource={players}
                    columns={activeColumns}
                    rowKey="player_id"
                    pagination={false}
                    size="small"
                    showHeader={false}
                  />
                </div>
              )
            })}
            {activeCount === 0 && (
              <p style={{ color: '#999', textAlign: 'center', padding: 24 }}>無活躍球員</p>
            )}
          </Card>

          {/* IL Roster */}
          <Card
            title={
              <span style={{ color: RED, fontWeight: 700 }}>
                傷停名單 (IL)
                <Badge count={ilCount} style={{ background: RED, marginLeft: 8 }} />
              </span>
            }
            bordered={false}
            style={{ borderRadius: 12 }}
            headStyle={{ borderBottom: `3px solid ${RED}` }}
          >
            {ilCount === 0 ? (
              <p style={{ color: '#999', textAlign: 'center', padding: 24 }}>目前無傷停球員</p>
            ) : (
              <Table
                dataSource={roster.il}
                columns={ilColumns}
                rowKey="player_id"
                pagination={false}
                size="small"
              />
            )}
          </Card>
        </>
      )}

      {/* Add to IL Modal */}
      <Modal
        title={
          <span style={{ color: RED, fontWeight: 700 }}>
            <MedicineBoxOutlined /> 放置傷停名單 - {selectedPlayer?.player_name}
          </span>
        }
        open={injuryModalOpen}
        onCancel={() => setInjuryModalOpen(false)}
        onOk={handleAddToIL}
        confirmLoading={saving}
        okText="確認放傷停" cancelText="取消"
        okButtonProps={{ danger: true }}
      >
        <Form form={injuryForm} layout="vertical">
          <Form.Item name="il_type" label="IL類型" rules={[{ required: true }]}>
            <Select placeholder="選擇IL類型">
              <Option value="il_7">IL-7</Option>
              <Option value="il_10">IL-10</Option>
              <Option value="il_15">IL-15</Option>
              <Option value="il_60">IL-60</Option>
            </Select>
          </Form.Item>
          <Form.Item name="injury_body_part" label="傷病部位" rules={[{ required: true }]}>
            <Input placeholder="例: 右肩、左膝蓋" />
          </Form.Item>
          <Form.Item name="injury_type" label="傷病類型">
            <Input placeholder="例: 肌肉拉傷、韌帶撕裂" />
          </Form.Item>
          <Form.Item name="injury_date" label="受傷日期" rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} defaultValue={dayjs()} />
          </Form.Item>
          <Form.Item name="expected_return" label="預計復出日期">
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="notes" label="備註">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>

      {/* Mark Return Modal */}
      <Modal
        title={
          <span style={{ color: '#22c55e', fontWeight: 700 }}>
            <CheckCircleOutlined /> 標記復出 - {selectedPlayer?.player_name}
          </span>
        }
        open={returnModalOpen}
        onCancel={() => setReturnModalOpen(false)}
        onOk={handleMarkReturn}
        confirmLoading={saving}
        okText="確認復出" cancelText="取消"
        okButtonProps={{ style: { background: '#22c55e', borderColor: '#22c55e' } }}
      >
        <Form form={returnForm} layout="vertical">
          <Form.Item name="actual_return" label="實際復出日期" rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="notes" label="備註">
            <Input.TextArea rows={2} placeholder="復出備註..." />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
