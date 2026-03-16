import React, { useState } from 'react'
import { BrowserRouter, Routes, Route, Link, useLocation, Navigate } from 'react-router-dom'
import { Layout, Menu, Typography, Badge } from 'antd'
import {
  DashboardOutlined, UserOutlined, TeamOutlined, CalendarOutlined,
  BarChartOutlined, MedicineBoxOutlined, TrophyOutlined, FileTextOutlined,
} from '@ant-design/icons'

import Dashboard   from './pages/Dashboard'
import Players     from './pages/Players'
import PlayerDetail from './pages/PlayerDetail'
import Teams       from './pages/Teams'
import Games       from './pages/Games'
import GameDetail  from './pages/GameDetail'
import Stats       from './pages/Stats'
import Roster      from './pages/Roster'
import Injuries    from './pages/Injuries'
import Analytics   from './pages/Analytics'
import Reports     from './pages/Reports'

const { Sider, Content, Header } = Layout

const NAV = [
  { key: '/',          icon: <DashboardOutlined />,  label: '儀表板' },
  { key: '/players',   icon: <UserOutlined />,       label: '球員管理' },
  { key: '/teams',     icon: <TeamOutlined />,       label: '球隊管理' },
  { key: '/roster',    icon: <TrophyOutlined />,     label: '名單管理' },
  { key: '/games',     icon: <CalendarOutlined />,   label: '比賽管理' },
  { key: '/stats',     icon: <BarChartOutlined />,   label: '成績管理' },
  { key: '/injuries',  icon: <MedicineBoxOutlined />, label: '傷病紀錄' },
  { key: '/analytics', icon: <BarChartOutlined />,  label: '數據分析' },
  { key: '/reports',   icon: <FileTextOutlined />,   label: '報表中心' },
]

function AppLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const location = useLocation()
  const selectedKey = NAV.find(n => location.pathname.startsWith(n.key) && n.key !== '/')?.key
    || (location.pathname === '/' ? '/' : undefined)

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        style={{ background: '#1a2a4a' }}
        width={220}
      >
        <div className="flex items-center justify-center py-5 px-3 border-b border-white/10">
          <span className="text-2xl">⚾</span>
          {!collapsed && (
            <span className="ml-2 text-white font-bold text-sm leading-tight">
              棒球管理<br/>系統
            </span>
          )}
        </div>

        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[selectedKey]}
          style={{ background: '#1a2a4a', borderRight: 0, marginTop: 8 }}
          items={NAV.map(n => ({
            key: n.key,
            icon: n.icon,
            label: <Link to={n.key}>{n.label}</Link>,
          }))}
        />
      </Sider>

      <Layout>
        <Header className="flex items-center px-6" style={{ background: '#fff', borderBottom: '1px solid #e8e8e8', height: 56 }}>
          <Typography.Title level={5} style={{ margin: 0, color: '#1a2a4a' }}>
            ⚾ 棒球球員資料管理系統
          </Typography.Title>
          <div className="ml-auto flex items-center gap-3 text-sm text-gray-500">
            <span>政治大學棒球隊</span>
            <Badge status="processing" text="系統運作中" />
          </div>
        </Header>

        <Content className="m-4 p-0">
          <Routes>
            <Route path="/"            element={<Dashboard />} />
            <Route path="/players"     element={<Players />} />
            <Route path="/players/:id" element={<PlayerDetail />} />
            <Route path="/teams"       element={<Teams />} />
            <Route path="/roster"      element={<Roster />} />
            <Route path="/games"       element={<Games />} />
            <Route path="/games/:id"   element={<GameDetail />} />
            <Route path="/stats"       element={<Stats />} />
            <Route path="/injuries"    element={<Injuries />} />
            <Route path="/analytics"   element={<Analytics />} />
            <Route path="/reports"     element={<Reports />} />
            <Route path="*"            element={<Navigate to="/" replace />} />
          </Routes>
        </Content>
      </Layout>
    </Layout>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppLayout />
    </BrowserRouter>
  )
}
