import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Table, Form, Modal, Input, Select, DatePicker, Button, Tag, Card,
  Space, Popconfirm, message, Spin, InputNumber, Row, Col, TimePicker
} from 'antd'
import {
  PlusOutlined, EditOutlined, DeleteOutlined, EyeOutlined, SearchOutlined
} from '@ant-design/icons'
import { gameApi, teamApi, seasonApi } from '../services/api'
import dayjs from 'dayjs'

const { Option } = Select
const NAVY = '#1a2a4a'

const STATUS_MAP = {
  scheduled: { color: 'blue', label: '預定' },
  completed: { color: 'green', label: '完賽' },
  postponed: { color: 'orange', label: '延期' },
  cancelled: { color: 'red', label: '取消' },
}

export default function Games() {
  const navigate = useNavigate()
  const [form] = Form.useForm()
  const [editForm] = Form.useForm()

  const [games, setGames] = useState([])
  const [teams, setTeams] = useState([])
  const [seasons, setSeasons] = useState([])
  const [loading, setLoading] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [editingGame, setEditingGame] = useState(null)
  const [saving, setSaving] = useState(false)

  const [filters, setFilters] = useState({
    season_id: '',
    status: '',
    team_id: '',
  })

  const fetchGames = useCallback(() => {
    setLoading(true)
    const params = {}
    if (filters.season_id) params.season_id = filters.season_id
    if (filters.status) params.status = filters.status
    if (filters.team_id) params.team_id = filters.team_id

    gameApi.getAll(params)
      .then(res => {
        setGames(res.data || res || [])
        setLoading(false)
      })
      .catch(err => {
        message.error(err?.message || '載入比賽失敗')
        setLoading(false)
      })
  }, [filters])

  useEffect(() => { fetchGames() }, [fetchGames])

  useEffect(() => {
    teamApi.getAll().then(res => setTeams(res.data || res || [])).catch(() => {})
    seasonApi.getAll().then(res => setSeasons(res.data || res || [])).catch(() => {})
  }, [])

  const openCreate = () => {
    form.resetFields()
    setModalOpen(true)
  }

  const openEdit = (record) => {
    setEditingGame(record)
    editForm.setFieldsValue({
      home_score: record.home_score,
      away_score: record.away_score,
      status: record.status,
      notes: record.notes,
      attendance: record.attendance,
      weather: record.weather,
    })
    setEditModalOpen(true)
  }

  const handleDelete = (id) => {
    gameApi.delete(id)
      .then(() => {
        message.success('刪除成功')
        fetchGames()
      })
      .catch(err => message.error(err?.message || '刪除失敗'))
  }

  const handleCreate = () => {
    form.validateFields().then(values => {
      setSaving(true)
      const payload = {
        ...values,
        game_date: values.game_date?.format('YYYY-MM-DD'),
        game_time: values.game_time?.format('HH:mm:ss'),
      }
      gameApi.create(payload)
        .then(() => {
          message.success('比賽已新增')
          setModalOpen(false)
          fetchGames()
          setSaving(false)
        })
        .catch(err => {
          message.error(err?.message || '新增失敗')
          setSaving(false)
        })
    })
  }

  const handleEdit = () => {
    editForm.validateFields().then(values => {
      setSaving(true)
      gameApi.update(editingGame.game_id, values)
        .then(() => {
          message.success('比賽更新成功')
          setEditModalOpen(false)
          fetchGames()
          setSaving(false)
        })
        .catch(err => {
          message.error(err?.message || '更新失敗')
          setSaving(false)
        })
    })
  }

  const getScoreResult = (row) => {
    if (row.status !== 'completed' || row.home_score == null || row.away_score == null) return null
    if (row.home_score > row.away_score) return { text: '主勝', color: 'green' }
    if (row.away_score > row.home_score) return { text: '客勝', color: 'blue' }
    return { text: '平局', color: 'default' }
  }

  const columns = [
    { title: '日期', dataIndex: 'game_date', key: 'game_date', width: 110,
      render: v => v ? dayjs(v).format('YYYY-MM-DD') : '-',
      sorter: (a, b) => new Date(a.game_date) - new Date(b.game_date),
    },
    { title: '主隊', dataIndex: 'home_team_name', key: 'home_team_name', width: 120 },
    { title: 'vs', key: 'vs', width: 30,
      render: () => <span style={{ color: '#aaa' }}>vs</span> },
    { title: '客隊', dataIndex: 'away_team_name', key: 'away_team_name', width: 120 },
    { title: '比分', key: 'score', width: 100,
      render: (_, row) => {
        if (row.status !== 'completed') return <span style={{ color: '#aaa' }}>-</span>
        const result = getScoreResult(row)
        return (
          <Space>
            <span style={{ fontWeight: 700, fontSize: 15 }}>
              {row.home_score} : {row.away_score}
            </span>
            {result && <Tag color={result.color}>{result.text}</Tag>}
          </Space>
        )
      }
    },
    { title: '場地', dataIndex: 'venue', key: 'venue' },
    { title: '賽季', dataIndex: 'season_year', key: 'season_year', width: 80 },
    { title: '狀態', dataIndex: 'status', key: 'status', width: 80,
      render: v => {
        const s = STATUS_MAP[v] || { color: 'default', label: v || '-' }
        return <Tag color={s.color}>{s.label}</Tag>
      }
    },
    { title: '操作', key: 'actions', width: 120,
      render: (_, row) => (
        <Space>
          <Button size="small" icon={<EyeOutlined />}
            onClick={() => navigate(`/games/${row.game_id}`)} />
          <Button size="small" icon={<EditOutlined />}
            onClick={() => openEdit(row)} />
          <Popconfirm
            title="確定要刪除此比賽嗎?"
            onConfirm={() => handleDelete(row.game_id)}
            okText="刪除" cancelText="取消"
          >
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      )
    },
  ]

  return (
    <div className="p-6" style={{ background: '#f5f7fa', minHeight: '100vh' }}>
      <div className="flex items-center justify-between mb-6">
        <h1 style={{ color: NAVY, fontSize: 26, fontWeight: 800, margin: 0 }}>比賽管理</h1>
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}
          style={{ background: NAVY, borderColor: NAVY }}>
          新增比賽
        </Button>
      </div>

      {/* Filters */}
      <Card bordered={false} style={{ borderRadius: 12, marginBottom: 16 }}>
        <Row gutter={12}>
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
          <Col span={4}>
            <Select
              placeholder="狀態"
              allowClear
              style={{ width: '100%' }}
              value={filters.status || undefined}
              onChange={v => setFilters(f => ({ ...f, status: v || '' }))}
            >
              {Object.entries(STATUS_MAP).map(([k, v]) =>
                <Option key={k} value={k}>{v.label}</Option>
              )}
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
          <Col span={3}>
            <Button type="primary" icon={<SearchOutlined />} onClick={fetchGames}
              style={{ background: NAVY, borderColor: NAVY }}>
              搜尋
            </Button>
          </Col>
        </Row>
      </Card>

      <Card bordered={false} style={{ borderRadius: 12 }}>
        <Table
          dataSource={games}
          columns={columns}
          rowKey="game_id"
          loading={loading}
          pagination={{ pageSize: 20, showTotal: t => `共 ${t} 場比賽` }}
          size="middle"
          onRow={row => ({
            onClick: e => {
              if (e.target.closest('button') || e.target.closest('.ant-popconfirm')) return
              navigate(`/games/${row.game_id}`)
            },
            style: { cursor: 'pointer' }
          })}
        />
      </Card>

      {/* Create Modal */}
      <Modal
        title={<span style={{ color: NAVY, fontWeight: 700 }}>新增比賽</span>}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleCreate}
        confirmLoading={saving}
        okText="新增" cancelText="取消"
        width={600}
      >
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="home_team_id" label="主隊" rules={[{ required: true, message: '請選擇主隊' }]}>
                <Select placeholder="選擇主隊">
                  {teams.map(t => <Option key={t.team_id} value={t.team_id}>{t.team_name}</Option>)}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="away_team_id" label="客隊" rules={[{ required: true, message: '請選擇客隊' }]}>
                <Select placeholder="選擇客隊">
                  {teams.map(t => <Option key={t.team_id} value={t.team_id}>{t.team_name}</Option>)}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="game_date" label="日期" rules={[{ required: true, message: '請選擇日期' }]}>
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="game_time" label="時間">
                <TimePicker style={{ width: '100%' }} format="HH:mm" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="venue" label="場地">
                <Input placeholder="比賽場地" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="season_id" label="賽季">
                <Select placeholder="選擇賽季" allowClear>
                  {seasons.map(s => (
                    <Option key={s.season_id} value={s.season_id}>{s.season_year} {s.season_name}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="attendance" label="觀眾數">
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="weather" label="天氣">
                <Input placeholder="例: 晴天、多雲" />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      {/* Edit Result Modal */}
      <Modal
        title={<span style={{ color: NAVY, fontWeight: 700 }}>更新比賽結果</span>}
        open={editModalOpen}
        onCancel={() => setEditModalOpen(false)}
        onOk={handleEdit}
        confirmLoading={saving}
        okText="更新" cancelText="取消"
        width={500}
      >
        {editingGame && (
          <div style={{ marginBottom: 12, color: '#555' }}>
            {editingGame.home_team_name} vs {editingGame.away_team_name}
            {' - '}{editingGame.game_date ? dayjs(editingGame.game_date).format('YYYY-MM-DD') : ''}
          </div>
        )}
        <Form form={editForm} layout="vertical">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="home_score" label="主隊得分">
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="away_score" label="客隊得分">
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="status" label="狀態">
            <Select>
              {Object.entries(STATUS_MAP).map(([k, v]) =>
                <Option key={k} value={k}>{v.label}</Option>
              )}
            </Select>
          </Form.Item>
          <Form.Item name="attendance" label="觀眾數">
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="weather" label="天氣">
            <Input />
          </Form.Item>
          <Form.Item name="notes" label="備註">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
