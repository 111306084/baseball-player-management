import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Table, Form, Modal, Input, Select, DatePicker, Button, Tag, Card,
  Space, Popconfirm, message, Spin, InputNumber, Radio, Divider, Row, Col
} from 'antd'
import {
  PlusOutlined, EditOutlined, DeleteOutlined, EyeOutlined, SearchOutlined
} from '@ant-design/icons'
import { playerApi, teamApi } from '../services/api'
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

export default function Players() {
  const navigate = useNavigate()
  const [form] = Form.useForm()

  const [players, setPlayers] = useState([])
  const [teams, setTeams] = useState([])
  const [loading, setLoading] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [saving, setSaving] = useState(false)

  const [filters, setFilters] = useState({
    name: '',
    position: '',
    status: '',
    team_id: '',
  })

  const fetchPlayers = useCallback(() => {
    setLoading(true)
    const params = {}
    if (filters.name) params.name = filters.name
    if (filters.position) params.position = filters.position
    if (filters.status) params.status = filters.status
    if (filters.team_id) params.team_id = filters.team_id

    playerApi.getAll(params)
      .then(res => {
        setPlayers(res.data || res || [])
        setLoading(false)
      })
      .catch(err => {
        message.error(err?.message || '載入球員失敗')
        setLoading(false)
      })
  }, [filters])

  useEffect(() => { fetchPlayers() }, [fetchPlayers])

  useEffect(() => {
    teamApi.getAll()
      .then(res => setTeams(res.data || res || []))
      .catch(() => {})
  }, [])

  const openCreate = () => {
    setEditingId(null)
    form.resetFields()
    setModalOpen(true)
  }

  const openEdit = (record) => {
    setEditingId(record.player_id)
    form.setFieldsValue({
      ...record,
      birth_date: record.birth_date ? dayjs(record.birth_date) : null,
    })
    setModalOpen(true)
  }

  const handleDelete = (id) => {
    playerApi.delete(id)
      .then(() => {
        message.success('刪除成功')
        fetchPlayers()
      })
      .catch(err => message.error(err?.message || '刪除失敗'))
  }

  const handleSubmit = () => {
    form.validateFields().then(values => {
      setSaving(true)
      const payload = {
        ...values,
        birth_date: values.birth_date ? values.birth_date.format('YYYY-MM-DD') : null,
      }
      const action = editingId
        ? playerApi.update(editingId, payload)
        : playerApi.create(payload)

      action
        .then(() => {
          message.success(editingId ? '更新成功' : '新增成功')
          setModalOpen(false)
          fetchPlayers()
          setSaving(false)
        })
        .catch(err => {
          message.error(err?.message || '操作失敗')
          setSaving(false)
        })
    })
  }

  const columns = [
    { title: '背號', dataIndex: 'jersey_number', key: 'jersey_number', width: 60,
      render: v => v != null ? <span style={{ fontWeight: 700, color: NAVY }}>#{v}</span> : '-' },
    { title: '球員姓名', dataIndex: 'player_name', key: 'player_name',
      render: (name, row) => (
        <a
          style={{ color: NAVY, fontWeight: 600 }}
          onClick={() => navigate(`/players/${row.player_id}`)}
        >
          {name}
        </a>
      )
    },
    { title: '位置', dataIndex: 'primary_position', key: 'primary_position',
      render: v => v ? <Tag color="blue">{v}</Tag> : '-' },
    { title: '球隊', dataIndex: 'team_name', key: 'team_name',
      render: v => v || '-' },
    { title: '打/投', key: 'bats_throws',
      render: (_, row) => `${row.bats || '-'}/${row.throws || '-'}` },
    { title: '身高/體重', key: 'hw',
      render: (_, row) => `${row.height_cm ?? '-'}cm / ${row.weight_kg ?? '-'}kg` },
    { title: '狀態', dataIndex: 'status', key: 'status',
      render: v => {
        const s = STATUS_MAP[v] || { color: 'default', label: v || '未知' }
        return <Tag color={s.color}>{s.label}</Tag>
      }
    },
    { title: '操作', key: 'actions', width: 120,
      render: (_, row) => (
        <Space>
          <Button size="small" icon={<EyeOutlined />}
            onClick={() => navigate(`/players/${row.player_id}`)} />
          <Button size="small" icon={<EditOutlined />}
            onClick={() => openEdit(row)} />
          <Popconfirm
            title="確定要刪除此球員嗎?"
            onConfirm={() => handleDelete(row.player_id)}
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
        <h1 style={{ color: NAVY, fontSize: 26, fontWeight: 800, margin: 0 }}>球員管理</h1>
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}
          style={{ background: NAVY, borderColor: NAVY }}>
          新增球員
        </Button>
      </div>

      {/* Filter Bar */}
      <Card bordered={false} style={{ borderRadius: 12, marginBottom: 16 }}>
        <Row gutter={12}>
          <Col span={6}>
            <Input
              placeholder="搜尋球員姓名"
              prefix={<SearchOutlined />}
              value={filters.name}
              onChange={e => setFilters(f => ({ ...f, name: e.target.value }))}
              onPressEnter={fetchPlayers}
            />
          </Col>
          <Col span={4}>
            <Select
              placeholder="位置"
              allowClear
              style={{ width: '100%' }}
              value={filters.position || undefined}
              onChange={v => setFilters(f => ({ ...f, position: v || '' }))}
            >
              {POSITIONS.map(p => <Option key={p} value={p}>{p}</Option>)}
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
          <Col span={4}>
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
          <Col span={4}>
            <Button type="primary" icon={<SearchOutlined />} onClick={fetchPlayers}
              style={{ background: NAVY, borderColor: NAVY }}>
              搜尋
            </Button>
          </Col>
        </Row>
      </Card>

      <Card bordered={false} style={{ borderRadius: 12 }}>
        <Table
          dataSource={players}
          columns={columns}
          rowKey="player_id"
          loading={loading}
          pagination={{ pageSize: 20, showTotal: t => `共 ${t} 名球員` }}
          size="middle"
        />
      </Card>

      {/* Player Modal */}
      <Modal
        title={<span style={{ color: NAVY, fontWeight: 700 }}>{editingId ? '編輯球員' : '新增球員'}</span>}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleSubmit}
        confirmLoading={saving}
        okText={editingId ? '更新' : '新增'}
        cancelText="取消"
        width={700}
      >
        <Form form={form} layout="vertical" style={{ maxHeight: '65vh', overflowY: 'auto' }}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="player_name" label="球員姓名" rules={[{ required: true, message: '請輸入球員姓名' }]}>
                <Input placeholder="球員姓名" />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="jersey_number" label="背號">
                <InputNumber min={0} max={99} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="primary_position" label="主要位置" rules={[{ required: true, message: '請選擇位置' }]}>
                <Select placeholder="位置">
                  {POSITIONS.map(p => <Option key={p} value={p}>{p}</Option>)}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="team_id" label="球隊">
                <Select placeholder="選擇球隊" allowClear>
                  {teams.map(t => <Option key={t.team_id} value={t.team_id}>{t.team_name}</Option>)}
                </Select>
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="bats" label="打擊慣用手">
                <Select placeholder="打擊">
                  <Option value="R">右打 (R)</Option>
                  <Option value="L">左打 (L)</Option>
                  <Option value="S">兩打 (S)</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item name="throws" label="投擲慣用手">
                <Select placeholder="投擲">
                  <Option value="R">右投 (R)</Option>
                  <Option value="L">左投 (L)</Option>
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
              <Form.Item name="birth_place" label="出生地">
                <Input placeholder="出生地" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="nationality" label="國籍">
                <Input placeholder="國籍" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="height_cm" label="身高 (cm)">
                <InputNumber min={100} max={250} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="weight_kg" label="體重 (kg)">
                <InputNumber min={40} max={200} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="status" label="狀態">
                <Select placeholder="狀態">
                  {Object.entries(STATUS_MAP).map(([k, v]) =>
                    <Option key={k} value={k}>{v.label}</Option>
                  )}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="annual_salary" label="年薪 (USD)">
                <InputNumber min={0} style={{ width: '100%' }} formatter={v => `$ ${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="bio" label="球員簡介">
            <Input.TextArea rows={3} placeholder="球員簡介..." />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
