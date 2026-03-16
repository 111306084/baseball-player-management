import React from 'react'
import ReactDOM from 'react-dom/client'
import { ConfigProvider } from 'antd'
import zhTW from 'antd/locale/zh_TW'
import App from './App.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <ConfigProvider locale={zhTW} theme={{
    token: {
      colorPrimary: '#1a2a4a',
      colorError: '#c8102e',
      borderRadius: 6,
      fontFamily: "'Noto Sans TC', 'Inter', sans-serif",
    },
  }}>
    <App />
  </ConfigProvider>
)
