import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { knowledgeBaseService } from '@/lib/knowledge-base-service'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '20')
    const category = searchParams.get('category')
    const query = searchParams.get('q')

    let documents

    if (query) {
      // Búsqueda por query
      const searchResults = await knowledgeBaseService.searchDocuments(query, {
        category: category || undefined,
        limit,
        includeContent: false
      })

      documents = searchResults.map(result => result.document)
    } else if (category) {
      // Documentos por categoría
      documents = await knowledgeBaseService.getDocumentsByCategory(category, limit)
    } else {
      // Todos los documentos (últimos) - búsqueda sin filtro específico
      const searchResults = await knowledgeBaseService.searchDocuments('', {
        limit,
        includeContent: false
      })
      documents = searchResults.map(result => result.document)
    }

    return NextResponse.json({
      documents,
      total: documents.length
    })

  } catch (error) {
    console.error('Error getting documents:', error)
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}
