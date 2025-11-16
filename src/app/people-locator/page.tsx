'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'

interface Employee {
  id: string
  name: string
  email: string
  role: string
  department: string
  phone?: string
  availability?: {
    is_available: boolean
    current_status: string
    location: string
    reason?: string
    next_available?: string
  }
  contact?: {
    preferred_channel: string
    phone?: string
  }
}

interface AvailabilityUpdate {
  text: string
  parsed: {
    confidence: number
    type: string
    reason?: string
    startTime?: string
    endTime?: string
  }
}

export default function PeopleLocatorPage() {
  const { data: session } = useSession()
  const [employees, setEmployees] = useState<Employee[]>([])
  const [filteredEmployees, setFilteredEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedDepartment, setSelectedDepartment] = useState('')
  const [availabilityText, setAvailabilityText] = useState('')
  const [updatingAvailability, setUpdatingAvailability] = useState(false)
  const [lastUpdate, setLastUpdate] = useState<AvailabilityUpdate | null>(null)

  useEffect(() => {
    loadEmployees()
  }, [])

  useEffect(() => {
    filterEmployees()
  }, [employees, searchTerm, selectedDepartment])

  const loadEmployees = async () => {
    try {
      const response = await fetch('/api/availability/employees')
      if (response.ok) {
        const data = await response.json()
        setEmployees(data.employees || [])
      }
    } catch (error) {
      console.error('Error loading employees:', error)
    } finally {
      setLoading(false)
    }
  }

  const filterEmployees = () => {
    let filtered = employees

    if (searchTerm) {
      filtered = filtered.filter(emp =>
        emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        emp.department.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    if (selectedDepartment) {
      filtered = filtered.filter(emp => emp.department === selectedDepartment)
    }

    setFilteredEmployees(filtered)
  }

  const updateAvailability = async () => {
    if (!availabilityText.trim()) return

    setUpdatingAvailability(true)
    try {
      const response = await fetch('/api/availability/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text: availabilityText
        }),
      })

      if (response.ok) {
        const result = await response.json()
        setLastUpdate({
          text: availabilityText,
          parsed: result.parsed_expression
        })
        setAvailabilityText('')
        loadEmployees() // Recargar empleados para ver cambios
        alert('Disponibilidad actualizada correctamente')
      } else {
        alert('Error al actualizar disponibilidad')
      }
    } catch (error) {
      console.error('Error updating availability:', error)
      alert('Error al actualizar disponibilidad')
    } finally {
      setUpdatingAvailability(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available': return 'bg-green-100 text-green-800'
      case 'busy': return 'bg-yellow-100 text-yellow-800'
      case 'meeting': return 'bg-blue-100 text-blue-800'
      case 'medical': return 'bg-red-100 text-red-800'
      case 'out': return 'bg-gray-100 text-gray-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'available': return '🟢'
      case 'busy': return '🟡'
      case 'meeting': return '🔵'
      case 'medical': return '🔴'
      case 'out': return '⚫'
      default: return '⚪'
    }
  }

  if (!session) {
    return <div className="p-8">Debes iniciar sesión para acceder a esta página.</div>
  }

  const departments = [...new Set(employees.map(emp => emp.department))]

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Localizador de Personas</h1>
          <p className="mt-2 text-gray-600">
            Consulta la disponibilidad de tus compañeros y actualiza tu estado
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Panel de actualización de disponibilidad */}
          <div className="lg:col-span-1">
            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4">
                Mi Disponibilidad
              </h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Actualizar disponibilidad
                  </label>
                  <textarea
                    value={availabilityText}
                    onChange={(e) => setAvailabilityText(e.target.value)}
                    placeholder="Ej: Mañana tengo cita médica de 11:00 a 13:00"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                    rows={3}
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Describe tu disponibilidad en lenguaje natural
                  </p>
                </div>

                <button
                  onClick={updateAvailability}
                  disabled={updatingAvailability || !availabilityText.trim()}
                  className="w-full bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {updatingAvailability ? 'Actualizando...' : 'Actualizar'}
                </button>

                {lastUpdate && (
                  <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-md">
                    <p className="text-sm text-green-800">
                      <strong>Última actualización:</strong> {lastUpdate.text}
                    </p>
                    <p className="text-xs text-green-600 mt-1">
                      Confianza: {(lastUpdate.parsed.confidence * 100).toFixed(0)}%
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Lista de empleados */}
          <div className="lg:col-span-2">
            <div className="bg-white shadow rounded-lg">
              <div className="px-6 py-4 border-b border-gray-200">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
                  <h2 className="text-lg font-medium text-gray-900">
                    Directorio de Empleados
                  </h2>

                  <div className="flex space-x-3">
                    <input
                      type="text"
                      placeholder="Buscar empleados..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
                    />

                    <select
                      value={selectedDepartment}
                      onChange={(e) => setSelectedDepartment(e.target.value)}
                      className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">Todos los departamentos</option>
                      {departments.map(dept => (
                        <option key={dept} value={dept}>{dept}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="divide-y divide-gray-200">
                {loading ? (
                  <div className="p-6 text-center text-gray-500">Cargando empleados...</div>
                ) : filteredEmployees.length === 0 ? (
                  <div className="p-6 text-center text-gray-500">No se encontraron empleados</div>
                ) : (
                  filteredEmployees.map((employee) => (
                    <div key={employee.id} className="p-6 hover:bg-gray-50">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3">
                            <span className="text-lg">
                              {getStatusIcon(employee.availability?.current_status || 'unknown')}
                            </span>
                            <div>
                              <h3 className="text-sm font-medium text-gray-900">
                                {employee.name}
                              </h3>
                              <p className="text-sm text-gray-500">
                                {employee.role} • {employee.department}
                              </p>
                            </div>
                          </div>

                          <div className="mt-2 flex items-center space-x-4 text-sm text-gray-500">
                            <span>📧 {employee.email}</span>
                            {employee.phone && <span>📞 {employee.phone}</span>}
                          </div>

                          {employee.availability && (
                            <div className="mt-3">
                              <div className="flex items-center space-x-2">
                                <span
                                  className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(employee.availability.current_status)}`}
                                >
                                  {employee.availability.current_status}
                                </span>
                                <span className="text-sm text-gray-500">
                                  📍 {employee.availability.location}
                                </span>
                              </div>

                              {employee.availability.reason && (
                                <p className="text-sm text-gray-600 mt-1">
                                  {employee.availability.reason}
                                </p>
                              )}

                              {employee.availability.next_available && (
                                <p className="text-sm text-blue-600 mt-1">
                                  Próxima disponibilidad: {employee.availability.next_available}
                                </p>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-col items-end space-y-2">
                          {employee.contact?.preferred_channel && (
                            <span className="text-xs text-gray-500 capitalize">
                              Prefiere: {employee.contact.preferred_channel}
                            </span>
                          )}

                          <div className="flex space-x-2">
                            {employee.availability?.is_available && (
                              <>
                                {employee.contact?.preferred_channel === 'phone' && employee.phone && (
                                  <button className="text-blue-600 hover:text-blue-800 text-sm">
                                    📞 Llamar
                                  </button>
                                )}
                                {employee.contact?.preferred_channel === 'telegram' && (
                                  <button className="text-blue-600 hover:text-blue-800 text-sm">
                                    ✈️ Telegram
                                  </button>
                                )}
                                <button className="text-blue-600 hover:text-blue-800 text-sm">
                                  ✉️ Email
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
