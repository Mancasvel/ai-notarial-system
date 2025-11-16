'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'

interface Document {
  _id: string
  title: string
  metadata: {
    category: string
    tags: string[]
    author: string
    department: string
    last_updated: string
    validated: boolean
  }
  usage_stats: {
    views: number
    queries: number
  }
}

interface KBStats {
  total_documents: number
  documents_by_category: Record<string, number>
  total_chunks: number
  vector_db_stats: {
    totalDocuments: number
    indexSize: number
    lastUpdated: string
  }
  recent_uploads: Document[]
}

export default function KnowledgeBasePage() {
  const { data: session } = useSession()
  const [stats, setStats] = useState<KBStats | null>(null)
  const [documents, setDocuments] = useState<Document[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'overview' | 'upload' | 'manage'>('overview')
  const [uploadForm, setUploadForm] = useState({
    title: '',
    category: 'proceso' as 'proceso' | 'regulacion' | 'metodo' | 'faq',
    tags: '',
    department: '',
    roles: 'admin,oficial',
    departments: 'all'
  })

  useEffect(() => {
    loadStats()
    loadDocuments()
  }, [])

  const loadStats = async () => {
    try {
      const response = await fetch('/api/knowledge-base/stats')
      if (response.ok) {
        const data = await response.json()
        setStats(data)
      }
    } catch (error) {
      console.error('Error loading stats:', error)
    }
  }

  const loadDocuments = async () => {
    try {
      const response = await fetch('/api/knowledge-base/documents?limit=20')
      if (response.ok) {
        const data = await response.json()
        setDocuments(data.documents || [])
      }
    } catch (error) {
      console.error('Error loading documents:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault()

    const formData = new FormData()
    formData.append('title', uploadForm.title)
    formData.append('category', uploadForm.category)
    formData.append('tags', uploadForm.tags)
    formData.append('department', uploadForm.department || session?.user?.department || 'General')
    formData.append('author', session?.user?.name || 'Unknown')
    formData.append('roles', uploadForm.roles)
    formData.append('departments', uploadForm.departments)

    // Para demo, añadimos contenido de ejemplo
    const sampleContent = `Este es un documento de ejemplo sobre ${uploadForm.title}.

Contenido relevante para la categoría ${uploadForm.category}.

Información importante que debe ser indexada y searchable en la base de conocimiento.

Este documento contiene información valiosa sobre procesos notariales.`

    formData.append('content', sampleContent)

    try {
      const response = await fetch('/api/knowledge-base/upload', {
        method: 'POST',
        body: formData
      })

      if (response.ok) {
        alert('Documento subido correctamente')
        setUploadForm({
          title: '',
          category: 'proceso',
          tags: '',
          department: '',
          roles: 'admin,oficial',
          departments: 'all'
        })
        loadStats()
        loadDocuments()
      } else {
        alert('Error al subir documento')
      }
    } catch (error) {
      console.error('Error uploading:', error)
      alert('Error al subir documento')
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
          <h1 className="text-3xl font-bold text-gray-900">Base de Conocimiento</h1>
          <p className="mt-2 text-gray-600">
            Gestiona la documentación organizacional y el conocimiento notarial
          </p>
        </div>

        {/* Tabs */}
        <div className="mb-8">
          <nav className="flex space-x-8">
            {[
              { id: 'overview', name: 'Resumen', current: activeTab === 'overview' },
              { id: 'upload', name: 'Subir Documento', current: activeTab === 'upload' },
              { id: 'manage', name: 'Gestionar', current: activeTab === 'manage' }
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
        {activeTab === 'overview' && (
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
                    <dt className="text-sm font-medium text-gray-500 truncate">Total Documentos</dt>
                    <dd className="text-lg font-medium text-gray-900">{stats?.total_documents || 0}</dd>
                  </dl>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <svg className="h-8 w-8 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Chunks Indexados</dt>
                    <dd className="text-lg font-medium text-gray-900">{stats?.total_chunks || 0}</dd>
                  </dl>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <svg className="h-8 w-8 text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                  </svg>
                </div>
                <div className="ml-5 w-0 flex-1">
                  <dl>
                    <dt className="text-sm font-medium text-gray-500 truncate">Tamaño Índice</dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {stats?.vector_db_stats ? `${(stats.vector_db_stats.indexSize / 1024).toFixed(1)} KB` : '0 KB'}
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
                    <dt className="text-sm font-medium text-gray-500 truncate">Categorías</dt>
                    <dd className="text-lg font-medium text-gray-900">
                      {stats?.documents_by_category ? Object.keys(stats.documents_by_category).length : 0}
                    </dd>
                  </dl>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'upload' && (
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-6">Subir Nuevo Documento</h2>

            <form onSubmit={handleUpload} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Título</label>
                  <input
                    type="text"
                    required
                    value={uploadForm.title}
                    onChange={(e) => setUploadForm({...uploadForm, title: e.target.value})}
                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Título del documento"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Categoría</label>
                  <select
                    value={uploadForm.category}
                    onChange={(e) => setUploadForm({...uploadForm, category: e.target.value as any})}
                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="proceso">Proceso</option>
                    <option value="regulacion">Regulación</option>
                    <option value="metodo">Método</option>
                    <option value="faq">Preguntas Frecuentes</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Etiquetas</label>
                  <input
                    type="text"
                    value={uploadForm.tags}
                    onChange={(e) => setUploadForm({...uploadForm, tags: e.target.value})}
                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                    placeholder="etiqueta1, etiqueta2, etiqueta3"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Departamento</label>
                  <input
                    type="text"
                    value={uploadForm.department}
                    onChange={(e) => setUploadForm({...uploadForm, department: e.target.value})}
                    className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Ej: Copias, Registros, etc."
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                >
                  Subir Documento
                </button>
              </div>
            </form>
          </div>
        )}

        {activeTab === 'manage' && (
          <div className="bg-white shadow rounded-lg">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-medium text-gray-900">Gestionar Documentos</h2>
            </div>

            <div className="divide-y divide-gray-200">
              {loading ? (
                <div className="p-6 text-center text-gray-500">Cargando documentos...</div>
              ) : documents.length === 0 ? (
                <div className="p-6 text-center text-gray-500">No hay documentos en la base de conocimiento</div>
              ) : (
                documents.map((doc) => (
                  <div key={doc._id} className="p-6 hover:bg-gray-50">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h3 className="text-sm font-medium text-gray-900">{doc.title}</h3>
                        <div className="mt-1 flex items-center space-x-4 text-sm text-gray-500">
                          <span>Categoría: {doc.metadata.category}</span>
                          <span>Autor: {doc.metadata.author}</span>
                          <span>Vistas: {doc.usage_stats.views}</span>
                          <span>Consultas: {doc.usage_stats.queries}</span>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1">
                          {doc.metadata.tags.map((tag, index) => (
                            <span key={index} className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        {doc.metadata.validated ? (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            Validado
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                            Pendiente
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
      </div>
    </div>
  )
}
