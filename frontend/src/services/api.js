import axios from 'axios'

const api = axios.create({ baseURL: '/api', timeout: 10000 })

api.interceptors.response.use(
  r => r.data,
  e => Promise.reject(e.response?.data || e)
)

export const teamApi = {
  getAll:   ()           => api.get('/teams'),
  getOne:   (id)         => api.get(`/teams/${id}`),
  getRoster:(id, params) => api.get(`/teams/${id}/roster`, { params }),
  create:   (data)       => api.post('/teams', data),
  update:   (id, data)   => api.put(`/teams/${id}`, data),
  delete:   (id)         => api.delete(`/teams/${id}`),
}

export const playerApi = {
  getAll:   (params)     => api.get('/players', { params }),
  getOne:   (id)         => api.get(`/players/${id}`),
  getGameLog:(id, params)=> api.get(`/players/${id}/game-log`, { params }),
  create:   (data)       => api.post('/players', data),
  update:   (id, data)   => api.put(`/players/${id}`, data),
  delete:   (id)         => api.delete(`/players/${id}`),
}

export const gameApi = {
  getAll:   (params)     => api.get('/games', { params }),
  getOne:   (id)         => api.get(`/games/${id}`),
  create:   (data)       => api.post('/games', data),
  update:   (id, data)   => api.put(`/games/${id}`, data),
  delete:   (id)         => api.delete(`/games/${id}`),
  upsertLineup: (id, data) => api.post(`/games/${id}/lineup`, data),
}

export const statsApi = {
  getBatting:  (params)  => api.get('/stats/batting', { params }),
  upsertBatting:(data)   => api.post('/stats/batting', data),
  deleteBatting:(id)     => api.delete(`/stats/batting/${id}`),

  getPitching: (params)  => api.get('/stats/pitching', { params }),
  upsertPitching:(data)  => api.post('/stats/pitching', data),
  deletePitching:(id)    => api.delete(`/stats/pitching/${id}`),

  getFielding: (params)  => api.get('/stats/fielding', { params }),
  upsertFielding:(data)  => api.post('/stats/fielding', data),

  getLeaderboard:(params)=> api.get('/stats/leaderboard', { params }),
}

export const injuryApi = {
  getAll:   (params)     => api.get('/injuries', { params }),
  getOne:   (id)         => api.get(`/injuries/${id}`),
  create:   (data)       => api.post('/injuries', data),
  update:   (id, data)   => api.put(`/injuries/${id}`, data),
  delete:   (id)         => api.delete(`/injuries/${id}`),
}

export const trainingApi = {
  getAll:   (params)     => api.get('/training', { params }),
  create:   (data)       => api.post('/training', data),
  delete:   (id)         => api.delete(`/training/${id}`),
}

export const reportApi = {
  dashboard:     ()      => api.get('/reports/dashboard'),
  seasonSummary: (params)=> api.get('/reports/season-summary', { params }),
  playerTrend:   (id, params) => api.get(`/reports/player-trend/${id}`, { params }),
}

export const seasonApi = {
  getAll: () => api.get('/seasons'),
}

export default api
