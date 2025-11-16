'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'

interface EmailContext {
  type: 'client_response' | 'legal_notice' | 'meeting_request' | 'document_request' | 'payment_reminder' | 'general'
  recipient: {
    name: string
    company?: string
    relationship: 'client' | 'colleague' | 'supplier' | 'authority' | 'other'
    language: 'es' | 'en' | 'ca'
  }
  sender: {
    name: string
    role: string
    department: string
  }
  subject?: {
    protocol?: string
    documentType?: string
    deadline?: string
    amount?: number
  }
  tone: 'formal' | 'professional' | 'friendly' | 'urgent'
  keyPoints: string[]
  attachments?: Array<{
    name: string
    type: string
    size: number
    description?: string
  }>
}

interface GeneratedEmail {
  subject: string
  greeting: string
  body: string
  closing: string
  fullText: string
  html: string
  suggestions: string[]
  attachments: Array<{
    name: string
    analysis: string
    recommended: boolean
  }>
}

interface EmailTemplate {
  id: string
  name: string
  category: string
  description: string
}

export default function EmailGeneratorPage() {
  const { data: session } = useSession()
  const [activeTab, setActiveTab] = useState<'generate' | 'templates'>('generate')
  const [context, setContext] = useState<EmailContext>({
    type: 'client_response',
    recipient: {
      name: '',
      relationship: 'client',
      language: 'es'
    },
    sender: {
      name: session?.user?.name || '',
      role: session?.user?.role || '',
      department: session?.user?.department || ''
    },
    tone: 'professional',
    keyPoints: ['']
  })
  const [generatedEmail, setGeneratedEmail] = useState<GeneratedEmail | null>(null)
  const [generating, setGenerating] = useState(false)
  const [templates, setTemplates] = useState<EmailTemplate[]>([])
  const [selectedTemplate, setSelectedTemplate] = useState<string>('')

  useEffect(() => {
    loadTemplates()
  }, [])

  const loadTemplates = async () => {
    try {
      const response = await fetch('/api/email-generator/templates')
      if (response.ok) {
        const data = await response.json()
        setTemplates(data.templates || [])
      }
    } catch (error) {
      console.error('Error loading templates:', error)
    }
  }

  const generateEmail = async () => {
    if (!context.recipient.name.trim()) {
      alert('Por favor, introduce el nombre del destinatario')
      return
    }

    setGenerating(true)
    setGeneratedEmail(null)

    try {
      const response = await fetch('/api/email-generator/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ context }),
      })

      if (response.ok) {
        const result = await response.json()
        setGeneratedEmail(result.email)
      } else {
        alert('Error al generar el email')
      }
    } catch (error) {
      console.error('Error generating email:', error)
      alert('Error al generar el email')
    } finally {
      setGenerating(false)
    }
  }

  const generateFromTemplate = async () => {
    if (!selectedTemplate) {
      alert('Por favor, selecciona una plantilla')
      return
    }

    setGenerating(true)
    setGeneratedEmail(null)

    try {
      const response = await fetch('/api/email-generator/generate-from-template', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          templateId: selectedTemplate,
          variables: {
            recipientName: context.recipient.name,
            senderName: context.sender.name,
            senderRole: context.sender.role,
            senderDepartment: context.sender.department,
            phone: '+34 91 123 45 67',
            email: 'notaria@ejemplo.com',
            ...context.subject
          }
        }),
      })

      if (response.ok) {
        const result = await response.json()
        setGeneratedEmail(result.email)
      } else {
        alert('Error al generar el email desde plantilla')
      }
    } catch (error) {
      console.error('Error generating email from template:', error)
      alert('Error al generar el email desde plantilla')
    } finally {
      setGenerating(false)
    }
  }

  const updateRecipient = (field: string, value: string) => {
    setContext({
      ...context,
      recipient: {
        ...context.recipient,
        [field]: value
      }
    })
  }

  const updateSender = (field: string, value: string) => {
    setContext({
      ...context,
      sender: {
        ...context.sender,
        [field]: value
      }
    })
  }

  const updateSubject = (field: string, value: string | number) => {
    setContext({
      ...context,
      subject: {
        ...context.subject,
        [field]: value
      }
    })
  }

  const updateKeyPoint = (index: number, value: string) => {
    const newKeyPoints = [...context.keyPoints]
    newKeyPoints[index] = value
    setContext({
      ...context,
      keyPoints: newKeyPoints
    })
  }

  const addKeyPoint = () => {
    setContext({
      ...context,
      keyPoints: [...context.keyPoints, '']
    })
  }

  const removeKeyPoint = (index: number) => {
    if (context.keyPoints.length > 1) {
      setContext({
        ...context,
        keyPoints: context.keyPoints.filter((_, i) => i !== index)
      })
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    alert('Copiado al portapapeles')
  }

  if (!session) {
    return <div className="p-8">Debes iniciar sesión para acceder a esta página.</div>
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Generador de Emails</h1>
          <p className="mt-2 text-gray-600">
            Crea emails profesionales asistidos por IA para comunicaciones notariales
          </p>
        </div>

        {/* Tabs */}
        <div className="mb-8">
          <nav className="flex space-x-8">
            {[
              { id: 'generate', name: 'Generar Email', current: activeTab === 'generate' },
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

        {activeTab === 'generate' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Formulario */}
            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-6">
                Configuración del Email
              </h2>

              <div className="space-y-6">
                {/* Tipo de email */}
                <div>
                  <label className="block text-sm font-medium text-gray-700">Tipo de Email</label>
                  <select
                    value={context.type}
                    onChange={(e) => setContext({...context, type: e.target.value as any})}
                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="client_response">Respuesta a Cliente</option>
                    <option value="legal_notice">Notificación Legal</option>
                    <option value="meeting_request">Solicitud de Cita</option>
                    <option value="document_request">Solicitud de Documentos</option>
                    <option value="payment_reminder">Recordatorio de Pago</option>
                    <option value="general">General</option>
                  </select>
                </div>

                {/* Destinatario */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Nombre del Destinatario</label>
                    <input
                      type="text"
                      value={context.recipient.name}
                      onChange={(e) => updateRecipient('name', e.target.value)}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Ej: María González"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Relación</label>
                    <select
                      value={context.recipient.relationship}
                      onChange={(e) => updateRecipient('relationship', e.target.value as any)}
                      className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="client">Cliente</option>
                      <option value="colleague">Colega</option>
                      <option value="supplier">Proveedor</option>
                      <option value="authority">Autoridad</option>
                      <option value="other">Otro</option>
                    </select>
                  </div>
                </div>

                {/* Tono */}
                <div>
                  <label className="block text-sm font-medium text-gray-700">Tono</label>
                  <select
                    value={context.tone}
                    onChange={(e) => setContext({...context, tone: e.target.value as any})}
                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="formal">Formal</option>
                    <option value="professional">Profesional</option>
                    <option value="friendly">Amigable</option>
                    <option value="urgent">Urgente</option>
                  </select>
                </div>

                {/* Puntos clave */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Puntos Clave a Incluir
                  </label>
                  {context.keyPoints.map((point, index) => (
                    <div key={index} className="flex gap-2 mb-2">
                      <input
                        type="text"
                        value={point}
                        onChange={(e) => updateKeyPoint(index, e.target.value)}
                        className="flex-1 border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                        placeholder={`Punto clave ${index + 1}`}
                      />
                      {context.keyPoints.length > 1 && (
                        <button
                          onClick={() => removeKeyPoint(index)}
                          className="text-red-600 hover:text-red-800"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    onClick={addKeyPoint}
                    className="text-blue-600 hover:text-blue-800 text-sm"
                  >
                    + Añadir punto clave
                  </button>
                </div>

                {/* Información específica del asunto */}
                {(context.type === 'document_request' || context.type === 'payment_reminder') && (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Protocolo</label>
                      <input
                        type="text"
                        value={context.subject?.protocol || ''}
                        onChange={(e) => updateSubject('protocol', e.target.value)}
                        className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                        placeholder="Ej: 2025/001"
                      />
                    </div>
                    {context.type === 'payment_reminder' && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700">Importe (€)</label>
                        <input
                          type="number"
                          value={context.subject?.amount || ''}
                          onChange={(e) => updateSubject('amount', parseFloat(e.target.value))}
                          className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                          placeholder="150.00"
                        />
                      </div>
                    )}
                  </div>
                )}

                <button
                  onClick={generateEmail}
                  disabled={generating}
                  className="w-full bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {generating ? 'Generando Email...' : 'Generar Email con IA'}
                </button>
              </div>
            </div>

            {/* Resultado */}
            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-6">
                Email Generado
              </h2>

              {generatedEmail ? (
                <div className="space-y-4">
                  {/* Asunto */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Asunto</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={generatedEmail.subject}
                        readOnly
                        className="flex-1 border-gray-300 rounded-md shadow-sm bg-gray-50"
                      />
                      <button
                        onClick={() => copyToClipboard(generatedEmail.subject)}
                        className="text-blue-600 hover:text-blue-800"
                      >
                        📋
                      </button>
                    </div>
                  </div>

                  {/* Contenido */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Contenido</label>
                    <div className="relative">
                      <textarea
                        value={generatedEmail.fullText}
                        readOnly
                        rows={15}
                        className="w-full border-gray-300 rounded-md shadow-sm bg-gray-50 font-mono text-sm"
                      />
                      <button
                        onClick={() => copyToClipboard(generatedEmail.fullText)}
                        className="absolute top-2 right-2 text-blue-600 hover:text-blue-800"
                      >
                        📋 Copiar
                      </button>
                    </div>
                  </div>

                  {/* Sugerencias */}
                  {generatedEmail.suggestions.length > 0 && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Sugerencias de IA</label>
                      <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
                        {generatedEmail.suggestions.map((suggestion, index) => (
                          <li key={index}>{suggestion}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Adjuntos */}
                  {generatedEmail.attachments.length > 0 && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Análisis de Adjuntos</label>
                      <div className="space-y-2">
                        {generatedEmail.attachments.map((attachment, index) => (
                          <div key={index} className={`p-3 rounded-md ${
                            attachment.recommended
                              ? 'bg-green-50 border border-green-200'
                              : 'bg-yellow-50 border border-yellow-200'
                          }`}>
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-medium">{attachment.name}</span>
                              <span className={`text-xs ${
                                attachment.recommended ? 'text-green-600' : 'text-yellow-600'
                              }`}>
                                {attachment.recommended ? '✓ Recomendado' : '⚠ Revisar'}
                              </span>
                            </div>
                            <p className="text-xs text-gray-600 mt-1">{attachment.analysis}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center text-gray-500 py-12">
                  <p>Configura los parámetros y genera un email profesional</p>
                  <p className="text-sm mt-2">La IA te ayudará a crear comunicaciones efectivas</p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'templates' && (
          <div className="bg-white shadow rounded-lg">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-medium text-gray-900">Plantillas de Email</h2>
              <p className="mt-1 text-sm text-gray-600">
                Plantillas predefinidas para situaciones comunes en notaría
              </p>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
                {templates.map((template) => (
                  <div
                    key={template.id}
                    className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                      selectedTemplate === template.id
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                    onClick={() => setSelectedTemplate(template.id)}
                  >
                    <h3 className="font-medium text-gray-900">{template.name}</h3>
                    <p className="text-sm text-gray-600 mt-1">{template.description}</p>
                    <span className="inline-block mt-2 px-2 py-1 text-xs bg-gray-100 text-gray-800 rounded">
                      {template.category}
                    </span>
                  </div>
                ))}
              </div>

              {selectedTemplate && (
                <div className="border-t border-gray-200 pt-6">
                  <div className="flex gap-4">
                    <input
                      type="text"
                      value={context.recipient.name}
                      onChange={(e) => updateRecipient('name', e.target.value)}
                      placeholder="Nombre del destinatario"
                      className="flex-1 border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                    />
                    <button
                      onClick={generateFromTemplate}
                      disabled={generating || !context.recipient.name.trim()}
                      className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {generating ? 'Generando...' : 'Generar desde Plantilla'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
