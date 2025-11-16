'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'

interface CommunicationTest {
  recipientId: string
  recipientInfo: {
    name: string
    email?: string
    phone?: string
    telegramChatId?: string
    preferredChannel?: 'email' | 'sms' | 'voice' | 'telegram'
  }
  message: {
    subject?: string
    content: string
    type: 'notification' | 'reminder' | 'urgent' | 'confirmation'
  }
  options: {
    urgency: 'low' | 'medium' | 'high' | 'critical'
    channels: ('email' | 'sms' | 'voice' | 'telegram')[]
    fallback: boolean
    tracking: boolean
  }
}

interface CommunicationResult {
  success: boolean
  channel: string
  messageId?: string
  error?: string
  deliveryTime?: string
  fallbackUsed?: boolean
}

export default function CommunicationsPage() {
  const { data: session } = useSession()
  const [activeTab, setActiveTab] = useState<'test' | 'workflows' | 'templates'>('test')
  const [testForm, setTestForm] = useState<CommunicationTest>({
    recipientId: 'test_client',
    recipientInfo: {
      name: 'Cliente de Prueba',
      email: 'cliente@ejemplo.com',
      phone: '+34123456789',
      telegramChatId: '123456789',
      preferredChannel: 'email'
    },
    message: {
      subject: 'Notificación de Prueba',
      content: 'Esta es una notificación de prueba del sistema de comunicaciones multicanal.',
      type: 'notification'
    },
    options: {
      urgency: 'medium',
      channels: ['email', 'telegram', 'sms'],
      fallback: true,
      tracking: true
    }
  })
  const [sending, setSending] = useState(false)
  const [lastResult, setLastResult] = useState<CommunicationResult | null>(null)
  const [workflows, setWorkflows] = useState<any[]>([])

  useEffect(() => {
    loadWorkflows()
  }, [])

  const loadWorkflows = async () => {
    try {
      const response = await fetch('/api/communications/workflows')
      if (response.ok) {
        const data = await response.json()
        setWorkflows(data.workflows || [])
      }
    } catch (error) {
      console.error('Error loading workflows:', error)
    }
  }

  const sendTestCommunication = async () => {
    setSending(true)
    setLastResult(null)

    try {
      const response = await fetch('/api/communications/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(testForm),
      })

      const result = await response.json()
      setLastResult(result)
    } catch (error) {
      console.error('Error sending test communication:', error)
      setLastResult({
        success: false,
        channel: 'error',
        error: 'Error de conexión'
      })
    } finally {
      setSending(false)
    }
  }

  const updateRecipientInfo = (field: string, value: string) => {
    setTestForm({
      ...testForm,
      recipientInfo: {
        ...testForm.recipientInfo,
        [field]: value
      }
    })
  }

  const updateMessage = (field: string, value: string) => {
    setTestForm({
      ...testForm,
      message: {
        ...testForm.message,
        [field]: value
      }
    })
  }

  const updateOptions = (field: string, value: any) => {
    setTestForm({
      ...testForm,
      options: {
        ...testForm.options,
        [field]: value
      }
    })
  }

  const toggleChannel = (channel: 'email' | 'sms' | 'voice' | 'telegram') => {
    const channels = testForm.options.channels.includes(channel)
      ? testForm.options.channels.filter(c => c !== channel)
      : [...testForm.options.channels, channel]

    updateOptions('channels', channels)
  }

  if (!session) {
    return <div className="p-8">Debes iniciar sesión para acceder a esta página.</div>
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Comunicaciones Multicanal</h1>
          <p className="mt-2 text-gray-600">
            Gestiona comunicaciones automatizadas a través de múltiples canales
          </p>
        </div>

        {/* Tabs */}
        <div className="mb-8">
          <nav className="flex space-x-8">
            {[
              { id: 'test', name: 'Probar Comunicación', current: activeTab === 'test' },
              { id: 'workflows', name: 'Workflows', current: activeTab === 'workflows' },
              { id: 'templates', name: 'Plantillas', current: activeTab === 'templates' }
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

        {/* Content */}
        {activeTab === 'test' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Formulario de prueba */}
            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-6">
                Probar Comunicación
              </h2>

              <div className="space-y-6">
                {/* Información del destinatario */}
                <div>
                  <h3 className="text-sm font-medium text-gray-700 mb-3">Destinatario</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-gray-600">Nombre</label>
                      <input
                        type="text"
                        value={testForm.recipientInfo.name}
                        onChange={(e) => updateRecipientInfo('name', e.target.value)}
                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-gray-600">Canal Preferido</label>
                      <select
                        value={testForm.recipientInfo.preferredChannel}
                        onChange={(e) => updateRecipientInfo('preferredChannel', e.target.value)}
                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                      >
                        <option value="email">Email</option>
                        <option value="sms">SMS</option>
                        <option value="telegram">Telegram</option>
                        <option value="voice">Voz</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4 mt-4">
                    <div>
                      <label className="block text-sm text-gray-600">Email</label>
                      <input
                        type="email"
                        value={testForm.recipientInfo.email || ''}
                        onChange={(e) => updateRecipientInfo('email', e.target.value)}
                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-gray-600">Teléfono</label>
                      <input
                        type="tel"
                        value={testForm.recipientInfo.phone || ''}
                        onChange={(e) => updateRecipientInfo('phone', e.target.value)}
                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-gray-600">Telegram ID</label>
                      <input
                        type="text"
                        value={testForm.recipientInfo.telegramChatId || ''}
                        onChange={(e) => updateRecipientInfo('telegramChatId', e.target.value)}
                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Mensaje */}
                <div>
                  <h3 className="text-sm font-medium text-gray-700 mb-3">Mensaje</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm text-gray-600">Asunto</label>
                      <input
                        type="text"
                        value={testForm.message.subject || ''}
                        onChange={(e) => updateMessage('subject', e.target.value)}
                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm text-gray-600">Contenido</label>
                      <textarea
                        value={testForm.message.content}
                        onChange={(e) => updateMessage('content', e.target.value)}
                        rows={4}
                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Opciones */}
                <div>
                  <h3 className="text-sm font-medium text-gray-700 mb-3">Opciones</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-gray-600">Urgencia</label>
                      <select
                        value={testForm.options.urgency}
                        onChange={(e) => updateOptions('urgency', e.target.value)}
                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                      >
                        <option value="low">Baja</option>
                        <option value="medium">Media</option>
                        <option value="high">Alta</option>
                        <option value="critical">Crítica</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm text-gray-600">Canales Permitidos</label>
                      <div className="mt-2 space-x-2">
                        {['email', 'sms', 'telegram', 'voice'].map(channel => (
                          <label key={channel} className="inline-flex items-center">
                            <input
                              type="checkbox"
                              checked={testForm.options.channels.includes(channel as any)}
                              onChange={() => toggleChannel(channel as any)}
                              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <span className="ml-2 text-sm capitalize">{channel}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  onClick={sendTestCommunication}
                  disabled={sending}
                  className="w-full bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {sending ? 'Enviando...' : 'Enviar Comunicación de Prueba'}
                </button>
              </div>
            </div>

            {/* Resultado */}
            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-6">
                Resultado
              </h2>

              {lastResult ? (
                <div className={`p-4 rounded-md ${
                  lastResult.success
                    ? 'bg-green-50 border border-green-200'
                    : 'bg-red-50 border border-red-200'
                }`}>
                  <div className="flex items-center">
                    <span className={`text-lg ${lastResult.success ? 'text-green-600' : 'text-red-600'}`}>
                      {lastResult.success ? '✅' : '❌'}
                    </span>
                    <div className="ml-3">
                      <p className={`text-sm font-medium ${
                        lastResult.success ? 'text-green-800' : 'text-red-800'
                      }`}>
                        {lastResult.success ? 'Comunicación enviada correctamente' : 'Error al enviar comunicación'}
                      </p>
                      <div className="mt-2 text-sm text-gray-600">
                        <p><strong>Canal:</strong> {lastResult.channel}</p>
                        {lastResult.messageId && <p><strong>ID:</strong> {lastResult.messageId}</p>}
                        {lastResult.deliveryTime && <p><strong>Enviado:</strong> {new Date(lastResult.deliveryTime).toLocaleString()}</p>}
                        {lastResult.fallbackUsed && <p className="text-orange-600">⚠️ Se usó canal alternativo</p>}
                        {lastResult.error && <p className="text-red-600"><strong>Error:</strong> {lastResult.error}</p>}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center text-gray-500 py-8">
                  <p>No hay resultados de envío</p>
                  <p className="text-sm mt-2">Configura y envía una comunicación de prueba</p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'workflows' && (
          <div className="bg-white shadow rounded-lg">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-medium text-gray-900">Workflows de Comunicación</h2>
              <p className="mt-1 text-sm text-gray-600">
                Automatización de comunicaciones integrada con n8n
              </p>
            </div>

            <div className="divide-y divide-gray-200">
              {workflows.length === 0 ? (
                <div className="p-6 text-center text-gray-500">
                  No hay workflows configurados
                </div>
              ) : (
                workflows.map((workflow) => (
                  <div key={workflow.id} className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-medium text-gray-900">{workflow.name}</h3>
                        <p className="text-sm text-gray-500">{workflow.description}</p>
                        <div className="mt-2 flex items-center space-x-4 text-xs text-gray-500">
                          <span>Trigger: {workflow.trigger}</span>
                          <span>Canales: {workflow.channels.join(', ')}</span>
                          {workflow.schedule?.enabled && (
                            <span className="text-green-600">⏰ Programado</span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                          workflow.conditions?.urgency === 'critical' ? 'bg-red-100 text-red-800' :
                          workflow.conditions?.urgency === 'high' ? 'bg-orange-100 text-orange-800' :
                          workflow.conditions?.urgency === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-green-100 text-green-800'
                        }`}>
                          {workflow.conditions?.urgency || 'low'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === 'templates' && (
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-6">
              Plantillas de Comunicación
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                {
                  name: 'Documento Listo',
                  description: 'Notificación cuando un documento está preparado',
                  type: 'email',
                  preview: 'Su escritura está lista para recoger...'
                },
                {
                  name: 'Recordatorio de Cita',
                  description: 'Recordatorio automático de citas programadas',
                  type: 'telegram',
                  preview: '📅 Recordatorio: Tiene cita mañana a las 10:00...'
                },
                {
                  name: 'Pago Pendiente',
                  description: 'Notificación de pagos vencidos',
                  type: 'sms',
                  preview: 'Recordatorio: Tiene un pago pendiente de 150€...'
                },
                {
                  name: 'Incidencia Sistema',
                  description: 'Alerta técnica para el equipo',
                  type: 'telegram',
                  preview: '🚨 Incidencia crítica detectada...'
                }
              ].map((template, index) => (
                <div key={index} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-medium text-gray-900">{template.name}</h3>
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                      template.type === 'email' ? 'bg-blue-100 text-blue-800' :
                      template.type === 'telegram' ? 'bg-blue-100 text-blue-800' :
                      'bg-green-100 text-green-800'
                    }`}>
                      {template.type}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 mb-3">{template.description}</p>
                  <p className="text-xs text-gray-500 italic">{template.preview}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
