import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Table, Form, Modal, Input, Select, Button, Tag, Card, Space,
  Popconfirm, message, Spin, Drawer, Badge, Divider, Row, Col,
  Avatar, List
} from 'antd'
import {
  PlusOutlined, EditOutlined, DeleteOutlined, EyeOutlined, TeamOutlined,
  UserOutlined
} from '@ant-design/icons'
import { teamApi } from '../services/api'
import dayjs from 'dayjs'

const { Option } = Select
const NAVY = '#1a2a4a'

const STATUS_MAP = {
  active: { color: 'green', label: '活躍' },
  il_7: { color: 'orange', label: 'IL-7' },
  il_10: { color: 'red', label: 'IL-10' },
  il_15: { color: 'red', label: 'IL-15' },
  il_60: { color: 'volcano', label: 'IL-60' },
  retired: { color: 'default', label: '退役' },
}

export default function Teams() {
  const navigate = useNavigate()
  const [form] = Form.useForm()

  const [teams, setTeams] = useState([])
  const [loading, setLoading] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [saving, setSaving] = useState(false)

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [selectedTeam, setSelectedTeam] = useState(null)
  const [roster, setRoster] = useState([])
  const [rosterLoading, setRosterLoading] = useState(false)

  const fetchTeams = () => {
    setLoading(true)
    teamApi.getAll()
      .then(res => {
        setTeams(res.data || res || [])
        setLoading(false)
      })
      .catch(err => {
        message.error(err?.message || '載入球隊失敗')
        setLoading(false)
      })
  }

  useEffect(() => { fetchTeams() }, [])

  const openCreate = () => {
    setEditingId(null)
    form.resetFields()
    setModalOpen(true)
  }

  const openEdit = (record) => {
    setEditingId(record.team_id)
    form.setFieldsValue(record)
    setModalOpen(true)
  }

  const openDrawer = (team) => {
    setSelectedTeam(team)
    setDrawerOpen(true)
    setRosterLoading(true)
    teamApi.getRoster(team.team_id)
      .then(res => {
        setRoster(res.data || res || [])
        setRosterLoading(false)
      })
      .catch(() => setRosterLoading(false))
  }

  const handleDelete = (id) => {
    teamApi.delete(id)
      .then(() => {
        message.success('刪除成功')
        fetchTeams()
      })
      .catch(err => message.error(err?.message || '刪除失敗'))
  }

  const handleSubmit = () => {
    form.validateFields().then(values => {
      setSaving(true)
      const action = editingId
        ? teamApi.update(editingId, values)
        : teamApi.create(values)

      action
        .then(() => {
          message.success(editingId ? '更新成功' : '新增成功')
          setModalOpen(false)
          fetchTeams()
          setSaving(false)
        })
        .catch(err => {
          message.error(err?.message || '操作失敗')
          setSaving(false)
        })
    })
  }

  const columns = [
    { title: '球隊名稱', dataIndex: 'team_name', key: 'team_name',
      render: (name, row) => (
        <div className="flex items-center gap-2">
          <Avatar
            style={{ background: NAVY, flexShrink: 0 }}
            icon={<TeamOutlined />}
            size="small"
          />
          <a style={{ color: NAVY, fontWeight: 700 }} onClick={() => openDrawer(row)}>
            {name}
          </a>
        </div>
      )
    },
    { title: '縮寫', dataIndex: 'abbreviation', key: 'abbreviation', width: 80,
      render: v => v ? <Tag color="blue" style={{ fontWeight: 700 }}>{v}</Tag> : '-' },
    { title: '聯盟', dataIndex: 'league', key: 'league',
      render: v => v || '-' },
    { title: '城市', dataIndex: 'city', key: 'city',
      render: v => v || '-' },
    { title: '主場', dataIndex: 'home_stadium', key: 'home_stadium',
      render: v => v || '-' },
    { title: '總教練', dataIndex: 'manager_name', key: 'manager_name',
      render: v => v || '-' },
    { title: '球員數', dataIndex: 'player_count', key: 'player_count',
      width: 80,
      render: v => (
        <Badge
          count={v ?? 0}
          style={{ background: '#3b82f6' }}
          overflowCount={99}
        />
      )
    },
    { title: '操作', key: 'actions', width: 130,
      render: (_, row) => (
        <Space>
          <Button size="small" icon={<EyeOutlined />}
            onClick={() => openDrawer(row)} />
          <Button size="small" icon={<EditOutlined />}
            onClick={() => openEdit(row)} />
          <Popconfirm
            title="確定要刪除此球隊嗎?"
            onConfirm={() => handleDelete(row.team_id)}
            okText="刪除" cancelText="取消"
          >
            <Button size="small" danger icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      )
    },
  ]

  const activeRoster = roster.filter(p => p.status === 'active')
  const ilRoster = roster.filter(p => p.status && p.status.startsWith('il_'))

  return (
    <div className="p-6" style={{ background: '#f5f7fa', minHeight: '100vh' }}>
      <div className="flex items-center justify-between mb-6">
        <h1 style={{ color: NAVY, fontSize: 26, fontWeight: 800, margin: 0 }}>球隊管理</h1>
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}
          style={{ background: NAVY, borderColor: NAVY }}>
          新增球隊
        </Button>
      </div>

      <Card bordered={false} style={{ borderRadius: 12 }}>
        <Table
          dataSource={teams}
          columns={columns}
          rowKey="team_id"
          loading={loading}
          pagination={{ pageSize: 20, showTotal: t => `共 ${t} 支球隊` }}
          size="middle"
        />
      </Card>

      {/* Create/Edit Modal */}
      <Modal
        title={<span style={{ color: NAVY, fontWeight: 700 }}>{editingId ? '編輯球隊' : '新增球隊'}</span>}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleSubmit}
        confirmLoading={saving}
        okText={editingId ? '更新' : '新增'}
        cancelText="取消"
        width={600}
      >
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col span={14}>
              <Form.Item name="team_name" label="球隊名稱" rules={[{ required: true, message: '請輸入球隊名稱' }]}>
                <Input placeholder="球隊名稱" />
              </Form.Item>
            </Col>
            <Col span={10}>
              <Form.Item name="abbreviation" label="縮寫">
                <Input placeholder="例: NYY" maxLength={5} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="league" label="聯盟">
                <Select placeholder="選擇聯盟" allowClear>
                  <Option value="AL">美聯 (AL)</Option>
                  <Option value="NL">國聯 (NL)</Option>
                  <Option value="CPBL">中職 (CPBL)</Option>
                  <Option value="NPB">日職 (NPB)</Option>
                  <Option value="KBO">韓職 (KBO)</Option>
                  <Option value="OTHER">其他</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="city" label="城市">
                <Input placeholder="城市" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="home_stadium" label="主場球場">
                <Input placeholder="主場球場名稱" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="manager_name" label="總教練">
                <Input placeholder="總教練姓名" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="founded_year" label="成立年份">
                <Input placeholder="例: 1990" type="number" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="team_color" label="球隊顏色">
                <Input placeholder="例: #1a2a4a" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="description" label="球隊簡介">
            <Input.TextArea rows={3} placeholder="球隊介紹..." />
          </Form.Item>
        </Form>
      </Modal>

      {/* Team Detail Drawer */}
      <Drawer
        title={
          <div className="flex items-center gap-3">
            <Avatar style={{ background: NAVY }} icon={<TeamOutlined />} />
            <span style={{ color: NAVY, fontWeight: 700, fontSize: 18 }}>
              {selectedTeam?.team_name}
            </span>
            {selectedTeam?.abbreviation && (
              <Tag color="blue">{selectedTeam.abbreviation}</Tag>
            )}
          </div>
        }
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        width={520}
      >
        {selectedTeam && (
          <>
            {/* Team Info */}
            <Card bordered={false} style={{ background: '#f8fafc', marginBottom: 16, borderRadius: 8 }}>
              <Row gutter={[12, 8]}>
                {selectedTeam.league && (
                  <Col span={12}>
                    <span style={{ color: '#888' }}>聯盟:</span>{' '}
                    <span style={{ fontWeight: 600 }}>{selectedTeam.league}</span>
                  </Col>
                )}
                {selectedTeam.city && (
                  <Col span={12}>
                    <span style={{ color: '#888' }}>城市:</span>{' '}
                    <span style={{ fontWeight: 600 }}>{selectedTeam.city}</span>
                  </Col>
                )}
                {selectedTeam.home_stadium && (
                  <Col span={24}>
                    <span style={{ color: '#888' }}>主場:</span>{' '}
                    <span style={{ fontWeight: 600 }}>{selectedTeam.home_stadium}</span>
                  </Col>
                )}
                {selectedTeam.manager_name && (
                  <Col span={24}>
                    <span style={{ color: '#888' }}>總教練:</span>{' '}
                    <span style={{ fontWeight: 600 }}>{selectedTeam.manager_name}</span>
                  </Col>
                )}
              </Row>
            </Card>

            {rosterLoading ? (
              <div className="flex justify-center py-8"><Spin /></div>
            ) : (
              <>
                {/* Active Roster */}
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontWeight: 700, color: NAVY, fontSize: 15, marginBottom: 8 }}>
                    活躍名單 <Badge count={activeRoster.length} style={{ background: '#22c55e' }} />
                  </div>
                  {activeRoster.length === 0 ? (
                    <p style={{ color: '#999' }}>無活躍球員</p>
                  ) : (
                    <List
                      size="small"
                      dataSource={activeRoster}
                      renderItem={p => (
                        <List.Item
                          style={{ padding: '6px 0', cursor: 'pointer' }}
                          onClick={() => navigate(`/players/${p.player_id}`)}
                        >
                          <div className="flex items-center gap-3 w-full">
                            <Avatar size="small" icon={<UserOutlined />}
                              style={{ background: NAVY, flexShrink: 0 }} />
                            <span style={{ fontWeight: 600, color: NAVY, flex: 1 }}>
                              {p.player_name}
                            </span>
                            {p.jersey_number != null && (
                              <span style={{ color: '#888', fontSize: 12 }}>#{p.jersey_number}</span>
                            )}
                            {p.primary_position && (
                              <Tag color="blue" style={{ margin: 0 }}>{p.primary_position}</Tag>
                            )}
                            <Tag color="green" style={{ margin: 0 }}>活躍</Tag>
                          </div>
                        </List.Item>
                      )}
                    />
                  )}
                </div>

                {/* IL Roster */}
                {ilRoster.length > 0 && (
                  <>
                    <Divider />
                    <div>
                      <div style={{ fontWeight: 700, color: '#c8102e', fontSize: 15, marginBottom: 8 }}>
                        傷停名單 <Badge count={ilRoster.length} style={{ background: '#c8102e' }} />
                      </div>
                      <List
                        size="small"
                        dataSource={ilRoster}
                        renderItem={p => (
                          <List.Item
                            style={{ padding: '6px 0', cursor: 'pointer' }}
                            onClick={() => navigate(`/players/${p.player_id}`)}
                          >
                            <div className="flex items-center gap-3 w-full">
                              <Avatar size="small" icon={<UserOutlined />}
                                style={{ background: '#c8102e', flexShrink: 0 }} />
                              <span style={{ fontWeight: 600, color: NAVY, flex: 1 }}>
                                {p.player_name}
                              </span>
                              {p.primary_position && (
                                <Tag color="blue" style={{ margin: 0 }}>{p.primary_position}</Tag>
                              )}
                              {p.status && (
                                <Tag
                                  color={STATUS_MAP[p.status]?.color || 'red'}
                                  style={{ margin: 0 }}
                                >
                                  {STATUS_MAP[p.status]?.label || p.status}
                                </Tag>
                              )}
                            </div>
                          </List.Item>
                        )}
                      />
                    </div>
                  </>
                )}

                {roster.length === 0 && (
                  <p style={{ color: '#999', textAlign: 'center', padding: 24 }}>此球隊尚無球員</p>
                )}
              </>
            )}
          </>
        )}
      </Drawer>
    </div>
  )
}
