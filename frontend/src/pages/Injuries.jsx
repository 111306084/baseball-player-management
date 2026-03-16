import React, { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Table, Form, Modal, Input, Select, DatePicker, Button, Tag, Card,
  Space, Popconfirm, message, Switch, Row, Col
} from 'antd'
import {
  PlusOutlined, CheckCircleOutlined, MedicineBoxOutlined, SearchOutlined
} from '@ant-design/icons'
import { injuryApi } from '../services/api'
import dayjs from 'dayjs'

const { Option } = Select
const NAVY = '#1a2a4a'

const IL_TYPE_COLORS = {
  il_7: 'orange',
  il_10: 'red',
  il_15: 'red',
  il_60: 'volcano',
}

const IL_TYPE_LABELS = {
  il_7: 'IL-7',
  il_10: 'IL-10',
  il_15: 'IL-15',
  il_60: 'IL-60',
}

export default function Injuries() {
  const navigate = useNavigate()
  const [form] = Form.useForm()
  const [returnForm] = Form.useForm()

  const [injuries, setInjuries] = useState([])
  const [loading, setLoading] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [returnModalOpen, setReturnModalOpen] = useState(false)
  const [selectedInjury, setSelectedInjury] = useState(null)
  const [saving, setSaving] = useState(false)

  const [filters, setFilters] = useState({
    name: '',
    il_type: '',
    active_only: false,
  })

  const fetchInjuries = useCallback(() => {
    setLoading(true)
    const params = {}
    if (filters.name) params.player_name = filters.name
    if (filters.il_type) params.il_type = filters.il_type
    if (filters.active_only) params.is_active = true

    injuryApi.getAll(params)
      .then(res => {
        setInjuries(res.data || res || [])
        setLoading(false)
      })
      .catch(err => {
        message.error(err?.message || '載入傷病紀錄失敗')
        setLoading(false)
      })
  }, [filters])

  useEffect(() => { fetchInjuries() }, [fetchInjuries])

  const openCreate = () => {
    form.resetFields()
    setModalOpen(true)
  }

  const openReturn = (record) => {
    setSelectedInjury(record)
    returnForm.setFieldsValue({ actual_return: dayjs() })
    setReturnModalOpen(true)
  }

  const handleCreate = () => {
    form.validateFields().then(values => {
      setSaving(true)
      injuryApi.create({
        ...values,
        injury_date: values.injury_date?.format('YYYY-MM-DD'),
        expected_return: values.expected_return?.format('YYYY-MM-DD'),
        is_active: true,
      })
        .then(() => {
          message.success('傷病紀錄已新增')
          setModalOpen(false)
          fetchInjuries()
          setSaving(false)
        })
        .catch(err => {
          message.error(err?.message || '新增失敗')
          setSaving(false)
        })
    })
  }

  const handleMarkReturn = () => {
    returnForm.validateFields().then(values => {
      setSaving(true)
      injuryApi.update(selectedInjury.injury_id, {
        actual_return: values.actual_return?.format('YYYY-MM-DD'),
        notes: values.notes,
        is_active: false,
      })
        .then(() => {
          message.success('已標記球員復出')
          setReturnModalOpen(false)
          fetchInjuries()
          setSaving(false)
        })
        .catch(err => {
          message.error(err?.message || '操作失敗')
          setSaving(false)
        })
    })
  }

  const handleDelete = (id) => {
    injuryApi.delete(id)
      .then(() => {
        message.success('刪除成功')
        fetchInjuries()
      })
      .catch(err => message.error(err?.message || '刪除失敗'))
  }

  const columns = [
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
    { title: '球隊', dataIndex: 'team_name', key: 'team_name',
      render: v => v || '-' },
    { title: 'IL類型', dataIndex: 'il_type', key: 'il_type',
      render: v => v ? (
        <Tag color={IL_TYPE_COLORS[v] || 'red'}>
          {IL_TYPE_LABELS[v] || v}
        </Tag>
      ) : '-'
    },
    { title: '傷病部位', dataIndex: 'injury_body_part', key: 'injury_body_part',
      render: v => v || '-' },
    { title: '傷病類型', dataIndex: 'injury_type', key: 'injury_type',
      render: v => v || '-' },
    { title: '受傷日期', dataIndex: 'injury_date', key: 'injury_date',
      render: v => v ? dayjs(v).format('YYYY-MM-DD') : '-',
      sorter: (a, b) => new Date(a.injury_date || 0) - new Date(b.injury_date || 0),
    },
    { title: '預計復出', dataIndex: 'expected_return', key: 'expected_return',
      render: v => v ? dayjs(v).format('YYYY-MM-DD') : '-' },
    { title: '實際復出', dataIndex: 'actual_return', key: 'actual_return',
      render: v => v ? dayjs(v).format('YYYY-MM-DD') : <span style={{ color: '#aaa' }}>尚未復出</span> },
    { title: '狀態', dataIndex: 'is_active', key: 'is_active',
      render: v => v
        ? <Tag color="red" icon={<MedicineBoxOutlined />}>傷停中</Tag>
        : <Tag color="green" icon={<CheckCircleOutlined />}>已復出</Tag>
    },
    { title: '操作', key: 'actions', width: 130,
      render: (_, row) => (
        <Space>
          {row.is_active && (
            <Button
              size="small"
              icon={<CheckCircleOutlined />}
              style={{ color: '#22c55e', borderColor: '#22c55e' }}
              onClick={() => openReturn(row)}
            >
              標記復出
            </Button>
          )}
          <Popconfirm
            title="確定要刪除此傷病紀錄嗎?"
            onConfirm={() => handleDelete(row.injury_id)}
            okText="刪除" cancelText="取消"
          >
            <Button size="small" danger>刪除</Button>
          </Popconfirm>
        </Space>
      )
    },
  ]

  const activeCount = injuries.filter(i => i.is_active).length

  return (
    <div className="p-6" style={{ background: '#f5f7fa', minHeight: '100vh' }}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 style={{ color: NAVY, fontSize: 26, fontWeight: 800, margin: 0 }}>傷病紀錄</h1>
          <span style={{ color: '#c8102e', fontSize: 13 }}>
            目前傷停中: {activeCount} 人
          </span>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}
          style={{ background: '#c8102e', borderColor: '#c8102e' }}>
          新增傷病紀錄
        </Button>
      </div>

      {/* Filters */}
      <Card bordered={false} style={{ borderRadius: 12, marginBottom: 16 }}>
        <Row gutter={12} align="middle">
          <Col span={5}>
            <Input
              placeholder="搜尋球員姓名"
              prefix={<SearchOutlined />}
              value={filters.name}
              onChange={e => setFilters(f => ({ ...f, name: e.target.value }))}
              onPressEnter={fetchInjuries}
            />
          </Col>
          <Col span={4}>
            <Select
              placeholder="IL類型"
              allowClear
              style={{ width: '100%' }}
              value={filters.il_type || undefined}
              onChange={v => setFilters(f => ({ ...f, il_type: v || '' }))}
            >
              {Object.entries(IL_TYPE_LABELS).map(([k, v]) =>
                <Option key={k} value={k}>
                  <Tag color={IL_TYPE_COLORS[k]}>{v}</Tag>
                </Option>
              )}
            </Select>
          </Col>
          <Col>
            <Space>
              <span style={{ color: '#555' }}>僅顯示傷停中:</span>
              <Switch
                checked={filters.active_only}
                onChange={v => setFilters(f => ({ ...f, active_only: v }))}
              />
            </Space>
          </Col>
          <Col>
            <Button type="primary" icon={<SearchOutlined />} onClick={fetchInjuries}
              style={{ background: NAVY, borderColor: NAVY }}>
              搜尋
            </Button>
          </Col>
        </Row>
      </Card>

      <Card bordered={false} style={{ borderRadius: 12 }}>
        <Table
          dataSource={injuries}
          columns={columns}
          rowKey="injury_id"
          loading={loading}
          pagination={{ pageSize: 20, showTotal: t => `共 ${t} 筆紀錄` }}
          size="middle"
          rowClassName={row => row.is_active ? 'bg-red-50' : ''}
        />
      </Card>

      {/* Create Modal */}
      <Modal
        title={<span style={{ color: '#c8102e', fontWeight: 700 }}>新增傷病紀錄</span>}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleCreate}
        confirmLoading={saving}
        okText="新增" cancelText="取消"
        width={580}
      >
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="player_id" label="球員 ID" rules={[{ required: true, message: '請輸入球員ID' }]}>
                <Input placeholder="球員 ID" type="number" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="il_type" label="IL類型" rules={[{ required: true }]}>
                <Select placeholder="選擇IL類型">
                  <Option value="il_7"><Tag color="orange">IL-7</Tag></Option>
                  <Option value="il_10"><Tag color="red">IL-10</Tag></Option>
                  <Option value="il_15"><Tag color="red">IL-15</Tag></Option>
                  <Option value="il_60"><Tag color="volcano">IL-60</Tag></Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="injury_body_part" label="傷病部位" rules={[{ required: true }]}>
                <Input placeholder="例: 右肩、左膝蓋、腰部" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="injury_type" label="傷病類型">
                <Select placeholder="選擇傷病類型" allowClear>
                  <Option value="muscle_strain">肌肉拉傷</Option>
                  <Option value="ligament_tear">韌帶撕裂</Option>
                  <Option value="fracture">骨折</Option>
                  <Option value="contusion">挫傷</Option>
                  <Option value="inflammation">發炎</Option>
                  <Option value="sprain">扭傷</Option>
                  <Option value="surgery">手術</Option>
                  <Option value="other">其他</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="injury_date" label="受傷日期" rules={[{ required: true }]}>
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="expected_return" label="預計復出日期">
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="notes" label="備註">
            <Input.TextArea rows={3} placeholder="傷病詳細說明..." />
          </Form.Item>
        </Form>
      </Modal>

      {/* Mark Return Modal */}
      <Modal
        title={
          <span style={{ color: '#22c55e', fontWeight: 700 }}>
            <CheckCircleOutlined /> 標記復出 - {selectedInjury?.player_name}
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
          <Form.Item name="notes" label="復出備註">
            <Input.TextArea rows={2} placeholder="復出狀況說明..." />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
