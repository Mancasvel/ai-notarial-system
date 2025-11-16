'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'

interface Incident {
  incident_id: string
  title: string
  description: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  status: 'open' | 'investigating' | 'resolved' | 'closed'
  category: string
  source: string
  assigned_to?: string
  priority_score: number
  sla_breached: boolean
  created_at: string
  updated_at: string
  resolved_at?: string
  tags: string[]
}

interface IncidentStats {
  total_incidents: number
  open_incidents: number
  incidents_by_severity: Record<string, number>
  incidents_by_category: Record<string, number>
  avg_resolution_time: number
  sla_breach_rate: number
}

export default function IncidentsPage() {
  const { data: session } = useSession()
  const [activeTab, setActiveTab] = useState<'dashboard' | 'incidents' | 'create'>('dashboard')
  const [stats, setStats] = useState<IncidentStats | null>(null)
  const [incidents, setIncidents] = useState<Incident[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null)
  const [newIncident, setNewIncident] = useState({
    title: '',
    description: '',
    severity: 'medium' as 'low' | 'medium' | 'high' | 'critical',
    category: 'system'
  })

  useEffect(() => {
    loadStats()
    loadIncidents()
  }, [])

  const loadStats = async () => {
    try {
      const response = await fetch('/api/incidents/stats')
      if (response.ok) {
        const data = await response.json()
        setStats(data)
      }
    } catch (error) {
      console.error('Error loading stats:', error)
    }
  }

  const loadIncidents = async () => {
    try {
      const response = await fetch('/api/incidents?limit=20')
      if (response.ok) {
        const data = await response.json()
        setIncidents(data.incidents || [])
      }
    } catch (error) {
      console.error('Error loading incidents:', error)
    } finally {
      setLoading(false)
    }
  }

  const createIncident = async () => {
    if (!newIncident.title.trim() || !newIncident.description.trim()) {
      alert('Por favor, complete título y descripción')
      return
    }

    try {
      const response = await fetch('/api/incidents', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...newIncident,
          reported_by: session?.user?.email || 'unknown'
        }),
      })

      if (response.ok) {
        alert('Incidencia creada correctamente')
        setNewIncident({
          title: '',
          description: '',
          severity: 'medium',
          category: 'system'
        })
        loadStats()
        loadIncidents()
      } else {
        alert('Error al crear incidencia')
      }
    } catch (error) {
      console.error('Error creating incident:', error)
      alert('Error al crear incidencia')
    }
  }

  const updateIncidentStatus = async (incidentId: string, status: string, notes?: string) => {
    try {
      const response = await fetch(`/api/incidents/${incidentId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status, notes }),
      })

      if (response.ok) {
        loadStats()
        loadIncidents()
        setSelectedIncident(null)
      } else {
        alert('Error al actualizar incidencia')
      }
    } catch (error) {
      console.error('Error updating incident:', error)
      alert('Error al actualizar incidencia')
    }
  }

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'low': return 'bg-green-100 text-green-800'
      case 'medium': return 'bg-yellow-100 text-yellow-800'
      case 'high': return 'bg-orange-100 text-orange-800'
      case 'critical': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return 'bg-red-100 text-red-800'
      case 'investigating': return 'bg-yellow-100 text-yellow-800'
      case 'resolved': return 'bg-green-100 text-green-800'
      case 'closed': return 'bg-gray-100 text-gray-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  if (!session) {
    return <div className="p-8">Debes iniciar sesión para acceder a esta página.</div>
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Gestor de Incidencias</h1>
          <p className="mt-2 text-gray-600">
            Monitoreo y gestión automática de incidentes del sistema
          </p>
        </div>

        {/* Tabs */}
        <div className="mb-8">
          <nav className="flex space-x-8">
            {[
              { id: 'dashboard', name: 'Dashboard', current: activeTab === 'dashboard' },
              { id: 'incidents', name: 'Incidencias', current: activeTab === 'incidents' },
              { id: 'create', name: 'Crear Incidencia', current: activeTab === 'create' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  tab.current
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.name}
              </button>
            ))}
          </nav>
        </div>

        {activeTab === 'dashboard' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {/* Stats Cards */}
            <div className="bg-white p-6 rounded-lg shadow">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <svg className="h-8 w-8 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Total Incidencias</dt>
                    <dd className="text-lg font-medium text-gray-900">{stats?.total_incidents || 0}</dd>
                  </dl>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <svg className="h-8 w-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Incidencias Abiertas</dt>
                    <dd className="text-lg font-medium text-gray-900">{stats?.open_incidents || 0}</dd>
                  </dl>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <svg className="h-8 w-8 text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Tiempo Medio Resolución</dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {stats?.avg_resolution_time ? `${stats.avg_resolution_time.toFixed(1)}h` : '0h'}
                    </dd>
                  </dl>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <svg className="h-8 w-8 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Tasa SLA Incumplido</dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {stats?.sla_breach_rate ? `${stats.sla_breach_rate.toFixed(1)}%` : '0%'}
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'incidents' && (
          <div className="bg-white shadow rounded-lg">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-medium text-gray-900">Lista de Incidencias</h2>
            </div>

            <div className="divide-y divide-gray-200">
              {loading ? (
                <div className="p-6 text-center text-gray-500">Cargando incidencias...</div>
              ) : incidents.length === 0 ? (
                <div className="p-6 text-center text-gray-500">No hay incidencias registradas</div>
              ) : (
                incidents.map((incident) => (
                  <div
                    key={incident.incident_id}
                    className="p-6 hover:bg-gray-50 cursor-pointer"
                    onClick={() => setSelectedIncident(incident)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3">
                          <h3 className="text-sm font-medium text-gray-900">{incident.title}</h3>
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getSeverityColor(incident.severity)}`}>
                            {incident.severity}
                          </span>
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(incident.status)}`}>
                            {incident.status}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-gray-600 line-clamp-2">{incident.description}</p>
                        <div className="mt-2 flex items-center space-x-4 text-xs text-gray-500">
                          <span>ID: {incident.incident_id}</span>
                          <span>Categoría: {incident.category}</span>
                          <span>Creado: {new Date(incident.created_at).toLocaleString()}</span>
                          {incident.assigned_to && <span>Asignado: {incident.assigned_to}</span>}
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        {incident.sla_breached && (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                            SLA Incumplido
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === 'create' && (
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-6">
              Crear Nueva Incidencia
            </h2>

            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700">Título</label>
                <input
                  type="text"
                  value={newIncident.title}
                  onChange={(e) => setNewIncident({...newIncident, title: e.target.value})}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Breve descripción del problema"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Descripción</label>
                <textarea
                  value={newIncident.description}
                  onChange={(e) => setNewIncident({...newIncident, description: e.target.value})}
                  rows={4}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Descripción detallada del problema, pasos para reproducirlo, etc."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Severidad</label>
                  <select
                    value={newIncident.severity}
                    onChange={(e) => setNewIncident({...newIncident, severity: e.target.value as any})}
                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="low">Baja</option>
                    <option value="medium">Media</option>
                    <option value="high">Alta</option>
                    <option value="critical">Crítica</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Categoría</label>
                  <select
                    value={newIncident.category}
                    onChange={(e) => setNewIncident({...newIncident, category: e.target.value})}
                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="system">Sistema</option>
                    <option value="user">Usuario</option>
                    <option value="process">Proceso</option>
                    <option value="security">Seguridad</option>
                    <option value="performance">Rendimiento</option>
                    <option value="communication">Comunicación</option>
                  </select>
                </div>
              </div>

              <button
                onClick={createIncident}
                className="w-full bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Crear Incidencia
              </button>
            </div>
          </div>
        )}

        {/* Modal de detalles de incidencia */}
        {selectedIncident && (
          <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
            <div className="relative top-20 mx-auto p-5 border w-11/12 max-w-4xl shadow-lg rounded-md bg-white">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-medium text-gray-900">
                  Incidencia {selectedIncident.incident_id}
                </h3>
                <button
                  onClick={() => setSelectedIncident(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <h4 className="font-medium text-gray-900">{selectedIncident.title}</h4>
                  <p className="text-gray-600 mt-2">{selectedIncident.description}</p>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <span className="text-sm text-gray-500">Estado</span>
                    <div className="mt-1">
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(selectedIncident.status)}`}>
                        {selectedIncident.status}
                      </span>
                    </div>
                  </div>

                  <div>
                    <span className="text-sm text-gray-500">Severidad</span>
                    <div className="mt-1">
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getSeverityColor(selectedIncident.severity)}`}>
                        {selectedIncident.severity}
                      </span>
                    </div>
                  </div>

                  <div>
                    <span className="text-sm text-gray-500">Categoría</span>
                    <p className="text-sm font-medium mt-1">{selectedIncident.category}</p>
                  </div>

                  <div>
                    <span className="text-sm text-gray-500">Prioridad</span>
                    <p className="text-sm font-medium mt-1">{selectedIncident.priority_score}/100</p>
                  </div>
                </div>

                <div className="flex space-x-3">
                  {selectedIncident.status === 'open' && (
                    <button
                      onClick={() => updateIncidentStatus(selectedIncident.incident_id, 'investigating')}
                      className="bg-yellow-600 text-white px-4 py-2 rounded-md hover:bg-yellow-700 text-sm"
                    >
                      Investigar
                    </button>
                  )}

                  {(selectedIncident.status === 'open' || selectedIncident.status === 'investigating') && (
                    <button
                      onClick={() => {
                        const notes = prompt('Notas de resolución:')
                        if (notes) updateIncidentStatus(selectedIncident.incident_id, 'resolved', notes)
                      }}
                      className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 text-sm"
                    >
                      Resolver
                    </button>
                  )}

                  {selectedIncident.status === 'resolved' && (
                    <button
                      onClick={() => updateIncidentStatus(selectedIncident.incident_id, 'closed')}
                      className="bg-gray-600 text-white px-4 py-2 rounded-md hover:bg-gray-700 text-sm"
                    >
                      Cerrar
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
