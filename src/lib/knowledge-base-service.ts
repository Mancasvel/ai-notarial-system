import { ObjectId } from 'mongodb'
import { connectToDatabase } from './mongodb'
import { vectorDB, type VectorDocument } from './vector-db'
import { documentProcessor, type ProcessedDocument } from './document-processor'
import { llmService } from './llm'

export interface KnowledgeBaseDocument {
  _id?: ObjectId
  title: string
  content: string
  chunks: Array<{
    id: string
    text: string
    embedding_id?: string
    position: number
  }>
  metadata: {
    category: 'proceso' | 'regulacion' | 'metodo' | 'faq'
    tags: string[]
    author: string
    department: string
    last_updated: Date
    version: number
    validated: boolean
    file_info?: {
      original_name: string
      size: number
      type: string
      uploaded_at: Date
    }
  }
  access_control: {
    roles: string[]
    departments: string[]
  }
  usage_stats: {
    views: number
    queries: number
    avg_relevance_score: number
  }
}

export class KnowledgeBaseService {
  private static instance: KnowledgeBaseService

  static getInstance(): KnowledgeBaseService {
    if (!KnowledgeBaseService.instance) {
      KnowledgeBaseService.instance = new KnowledgeBaseService()
    }
    return KnowledgeBaseService.instance
  }

  async ingestDocument(
    filePath: string,
    metadata: {
      title: string
      category: 'proceso' | 'regulacion' | 'metodo' | 'faq'
      tags: string[]
      author: string
      department: string
      roles: string[]
      departments: string[]
    }
  ): Promise<KnowledgeBaseDocument> {
    try {
      console.log(`Procesando documento: ${filePath}`)

      // Procesar el archivo
      const processedDoc = await documentProcessor.processFile(filePath)

      // Crear documento para MongoDB
      const document: KnowledgeBaseDocument = {
        title: metadata.title,
        content: processedDoc.content,
        chunks: processedDoc.chunks.map((chunk, index) => ({
          id: `${metadata.title}_${index}`,
          text: chunk.text,
          position: index
        })),
        metadata: {
          category: metadata.category,
          tags: metadata.tags,
          author: metadata.author,
          department: metadata.department,
          last_updated: new Date(),
          version: 1,
          validated: false,
          file_info: {
            original_name: filePath.split('/').pop() || filePath,
            size: processedDoc.metadata.size,
            type: processedDoc.metadata.type,
            uploaded_at: new Date()
          }
        },
        access_control: {
          roles: metadata.roles,
          departments: metadata.departments
        },
        usage_stats: {
          views: 0,
          queries: 0,
          avg_relevance_score: 0
        }
      }

      // Guardar en MongoDB
      const { db } = await connectToDatabase()
      const result = await db.collection('knowledge_base').insertOne(document)

      // Crear documentos vectoriales
      const vectorDocuments: VectorDocument[] = processedDoc.chunks.map((chunk, index) => ({
        id: `${result.insertedId}_${index}`,
        content: chunk.text,
        metadata: {
          document_id: result.insertedId.toString(),
          chunk_index: index,
          title: metadata.title,
          category: metadata.category,
          author: metadata.author,
          tags: metadata.tags,
          created_at: new Date()
        }
      }))

      // Añadir a vector database
      await vectorDB.initialize()
      await vectorDB.addDocuments(vectorDocuments)

      // Actualizar chunks con IDs de embeddings
      for (let i = 0; i < processedDoc.chunks.length; i++) {
        document.chunks[i].embedding_id = `${result.insertedId}_${i}`
      }

      // Actualizar documento en MongoDB con embedding IDs
      await db.collection('knowledge_base').updateOne(
        { _id: result.insertedId },
        { $set: { chunks: document.chunks } }
      )

      console.log(`Documento ingestado correctamente: ${metadata.title}`)
      return { ...document, _id: result.insertedId }

    } catch (error) {
      console.error('Error ingesting documento:', error)
      throw new Error(`Error al procesar documento: ${error instanceof Error ? error.message : 'Error desconocido'}`)
    }
  }

  async searchDocuments(
    query: string,
    options: {
      category?: string
      department?: string
      limit?: number
      includeContent?: boolean
    } = {}
  ): Promise<Array<{
    document: KnowledgeBaseDocument
    relevance_score: number
    matched_chunks: Array<{
      text: string
      score: number
      position: number
    }>
  }>> {
    try {
      await vectorDB.initialize()

      const limit = options.limit || 10
      const vectorResults = await vectorDB.search(query, limit * 2) // Buscar más para filtrar

      if (vectorResults.length === 0) {
        return []
      }

      // Agrupar por documento
      const documentGroups = new Map<string, {
        document_id: string
        chunks: Array<{ text: string; score: number; position: number }>
        max_score: number
      }>()

      for (const result of vectorResults) {
        const docId = result.metadata.document_id
        if (!documentGroups.has(docId)) {
          documentGroups.set(docId, {
            document_id: docId,
            chunks: [],
            max_score: 0
          })
        }

        const group = documentGroups.get(docId)!
        group.chunks.push({
          text: result.content,
          score: result.score,
          position: result.metadata.chunk_index
        })
        group.max_score = Math.max(group.max_score, result.score)
      }

      // Ordenar por score máximo y limitar
      const sortedGroups = Array.from(documentGroups.values())
        .sort((a, b) => b.max_score - a.max_score)
        .slice(0, limit)

      // Obtener documentos completos de MongoDB
      const { db } = await connectToDatabase()
      const documentIds = sortedGroups.map(g => new ObjectId(g.document_id))

      const documents = await db.collection('knowledge_base')
        .find({ _id: { $in: documentIds } })
        .toArray()

      // Combinar resultados
      const results = []
      for (const group of sortedGroups) {
        const document = documents.find(d => d._id.toString() === group.document_id)
        if (document) {
          // Actualizar estadísticas de uso
          await db.collection('knowledge_base').updateOne(
            { _id: document._id },
            {
              $inc: {
                'usage_stats.queries': 1,
                'usage_stats.views': 1
              },
              $set: {
                'usage_stats.avg_relevance_score': group.max_score
              }
            }
          )

          results.push({
            document: document as KnowledgeBaseDocument,
            relevance_score: group.max_score,
            matched_chunks: group.chunks.slice(0, 3) // Top 3 chunks
          })
        }
      }

      return results

    } catch (error) {
      console.error('Error searching documents:', error)
      throw new Error(`Error en búsqueda: ${error instanceof Error ? error.message : 'Error desconocido'}`)
    }
  }

  async getDocumentById(id: string): Promise<KnowledgeBaseDocument | null> {
    const { db } = await connectToDatabase()
    const document = await db.collection('knowledge_base').findOne({
      _id: new ObjectId(id)
    })

    if (document) {
      // Incrementar contador de vistas
      await db.collection('knowledge_base').updateOne(
        { _id: document._id },
        { $inc: { 'usage_stats.views': 1 } }
      )
    }

    return document as KnowledgeBaseDocument | null
  }

  async getDocumentsByCategory(category: string, limit: number = 50): Promise<KnowledgeBaseDocument[]> {
    const { db } = await connectToDatabase()
    const documents = await db.collection('knowledge_base')
      .find({ 'metadata.category': category })
      .limit(limit)
      .sort({ 'metadata.last_updated': -1 })
      .toArray()

    return documents as KnowledgeBaseDocument[]
  }

  async updateDocument(
    id: string,
    updates: Partial<KnowledgeBaseDocument>
  ): Promise<KnowledgeBaseDocument | null> {
    const { db } = await connectToDatabase()

    const result = await db.collection('knowledge_base').findOneAndUpdate(
      { _id: new ObjectId(id) },
      {
        $set: {
          ...updates,
          'metadata.last_updated': new Date(),
          $inc: { 'metadata.version': 1 }
        }
      },
      { returnDocument: 'after' }
    )

    return result ? result.value as KnowledgeBaseDocument : null
  }

  async deleteDocument(id: string): Promise<boolean> {
    try {
      const { db } = await connectToDatabase()

      // Eliminar de MongoDB
      const result = await db.collection('knowledge_base').deleteOne({
        _id: new ObjectId(id)
      })

      // Eliminar de vector database (esto recargará el índice)
      await vectorDB.deleteDocument(id)

      return result.deletedCount > 0
    } catch (error) {
      console.error('Error deleting document:', error)
      return false
    }
  }

  async getStats(): Promise<{
    total_documents: number
    documents_by_category: Record<string, number>
    total_chunks: number
    vector_db_stats: any
    recent_uploads: KnowledgeBaseDocument[]
  }> {
    const { db } = await connectToDatabase()

    const pipeline = [
      {
        $group: {
          _id: '$metadata.category',
          count: { $sum: 1 },
          total_chunks: { $sum: { $size: '$chunks' } }
        }
      }
    ]

    const categoryStats = await db.collection('knowledge_base').aggregate(pipeline).toArray()

    const totalDocuments = await db.collection('knowledge_base').countDocuments()

    const recentUploads = await db.collection('knowledge_base')
      .find({})
      .sort({ 'metadata.last_updated': -1 })
      .limit(5)
      .toArray()

    const vectorStats = await vectorDB.getStats()

    const documentsByCategory: Record<string, number> = {}
    let totalChunks = 0

    categoryStats.forEach(stat => {
      documentsByCategory[stat._id] = stat.count
      totalChunks += stat.total_chunks
    })

    return {
      total_documents: totalDocuments,
      documents_by_category: documentsByCategory,
      total_chunks: totalChunks,
      vector_db_stats: vectorStats,
      recent_uploads: recentUploads as KnowledgeBaseDocument[]
    }
  }

  // Método para validar documentos
  async validateDocument(id: string, validated: boolean): Promise<boolean> {
    const { db } = await connectToDatabase()

    const result = await db.collection('knowledge_base').updateOne(
      { _id: new ObjectId(id) },
      { $set: { 'metadata.validated': validated } }
    )

    return result.modifiedCount > 0
  }

  // Método para añadir contenido manual (no desde archivo)
  async addManualContent(
    title: string,
    content: string,
    metadata: {
      category: 'proceso' | 'regulacion' | 'metodo' | 'faq'
      tags: string[]
      author: string
      department: string
      roles: string[]
      departments: string[]
    }
  ): Promise<KnowledgeBaseDocument> {
    // Simular procesamiento de documento de texto
    const processedDoc: ProcessedDocument = {
      content,
      chunks: documentProcessor['chunkText'](content), // Acceso a método privado (simplificado)
      metadata: {
        title,
        type: 'txt',
        size: content.length,
        lastModified: new Date()
      }
    }

    // Usar la lógica de ingestDocument
    return await this.ingestDocumentFromProcessedDoc(processedDoc, metadata)
  }

  private async ingestDocumentFromProcessedDoc(
    processedDoc: ProcessedDocument,
    metadata: any
  ): Promise<KnowledgeBaseDocument> {
    const document: KnowledgeBaseDocument = {
      title: metadata.title || processedDoc.metadata.title,
      content: processedDoc.content,
      chunks: processedDoc.chunks.map((chunk, index) => ({
        id: `${metadata.title || processedDoc.metadata.title}_${index}`,
        text: chunk.text,
        position: index
      })),
      metadata: {
        category: metadata.category,
        tags: metadata.tags || [],
        author: metadata.author,
        department: metadata.department,
        last_updated: new Date(),
        version: 1,
        validated: false
      },
      access_control: {
        roles: metadata.roles || [],
        departments: metadata.departments || []
      },
      usage_stats: {
        views: 0,
        queries: 0,
        avg_relevance_score: 0
      }
    }

    const { db } = await connectToDatabase()
    const result = await db.collection('knowledge_base').insertOne(document)

    // Crear documentos vectoriales
    const vectorDocuments: VectorDocument[] = processedDoc.chunks.map((chunk, index) => ({
      id: `${result.insertedId}_${index}`,
      content: chunk.text,
      metadata: {
        document_id: result.insertedId.toString(),
        chunk_index: index,
        title: document.title,
        category: document.metadata.category,
        author: document.metadata.author,
        tags: document.metadata.tags,
        created_at: new Date()
      }
    }))

    await vectorDB.initialize()
    await vectorDB.addDocuments(vectorDocuments)

    return { ...document, _id: result.insertedId }
  }
}

export const knowledgeBaseService = KnowledgeBaseService.getInstance()
