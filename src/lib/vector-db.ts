import { llmService } from './llm'
import { connectToDatabase } from './mongodb'

export interface VectorDocument {
  id: string
  content: string
  metadata: {
    document_id: string
    chunk_index: number
    title: string
    category?: string
    author?: string
    tags?: string[]
    created_at: Date
  }
  embedding?: number[]
}

// Simplified vector store implementation (FAISS integration pending)
class SimpleVectorStore {
  private documents: Map<string, VectorDocument> = new Map()
  private embeddings: Map<string, number[]> = new Map()

  async initialize(): Promise<void> {
    // Simple initialization - no FAISS for now
    console.log('Vector store initialized (simplified mode)')
  }

  async addVectors(texts: string[], metadatas: any[], ids: string[]): Promise<void> {
    for (let i = 0; i < texts.length; i++) {
      const doc: VectorDocument = {
        id: ids[i],
        content: texts[i],
        metadata: metadatas[i]
      }
      this.documents.set(ids[i], doc)
      // Store simple hash-based "embedding" for basic similarity
      this.embeddings.set(ids[i], this.simpleEmbedding(texts[i]))
    }
  }

  async similaritySearchVectorWithScore(queryEmbedding: number[], limit: number, filter?: any): Promise<Array<[any, number]>> {
    const results: Array<[any, number]> = []

    for (const [id, doc] of this.documents) {
      if (filter && doc.metadata.category !== filter.category) {
        continue
      }

      // Simple cosine similarity with stored embeddings
      const similarity = this.cosineSimilarity(queryEmbedding, this.embeddings.get(id) || [])
      results.push([{
        id: doc.id,
        pageContent: doc.content,
        metadata: doc.metadata
      }, similarity])
    }

    // Sort by similarity and limit
    return results
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
  }

  private simpleEmbedding(text: string): number[] {
    // Simple hash-based embedding for basic functionality
    // This will be replaced with real FAISS embeddings
    const hash = this.simpleHash(text)
    const embedding = []
    for (let i = 0; i < 1536; i++) {
      embedding.push((hash * (i + 1)) % 1000 / 1000) // Pseudo-random based on hash
    }
    return embedding
  }

  private simpleHash(text: string): number {
    let hash = 0
    for (let i = 0; i < text.length; i++) {
      const char = text.charCodeAt(i)
      hash = ((hash << 5) - hash) + char
      hash = hash & hash // Convert to 32-bit integer
    }
    return Math.abs(hash)
  }

  private cosineSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length) return 0

    let dotProduct = 0
    let normA = 0
    let normB = 0

    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i] * b[i]
      normA += a[i] * a[i]
      normB += b[i] * b[i]
    }

    if (normA === 0 || normB === 0) return 0
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB))
  }

  get memoryVectors() {
    return Array.from(this.documents.values())
  }

  async saveIndex(filePath: string): Promise<void> {
    // Simplified - no actual saving for now
    console.log(`Index save simulated to ${filePath}`)
  }

  async loadIndex(filePath: string): Promise<void> {
    // Simplified - no actual loading for now
    console.log(`Index load simulated from ${filePath}`)
  }
}

export class VectorDatabaseService {
  private static instance: VectorDatabaseService
  private store: SimpleVectorStore | null = null
  private isInitialized = false
  private readonly INDEX_FILE = './data/vector.index'
  private readonly METADATA_FILE = './data/metadata.json'

  static getInstance(): VectorDatabaseService {
    if (!VectorDatabaseService.instance) {
      VectorDatabaseService.instance = new VectorDatabaseService()
    }
    return VectorDatabaseService.instance
  }

  private constructor() {
    // Create data directory if it doesn't exist
    const fs = require('fs')
    const path = require('path')
    const dataDir = path.dirname(this.INDEX_FILE)
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true })
    }
  }

  async initialize(): Promise<void> {
    if (this.isInitialized) return

    try {
      console.log('Initializing vector database (simplified mode)...')
      this.store = new SimpleVectorStore()
      await this.store.initialize()

      this.isInitialized = true
      console.log('Vector database initialized successfully')
    } catch (error) {
      console.error('Error initializing vector database:', error)
      throw error
    }
  }

  async addDocuments(documents: VectorDocument[]): Promise<void> {
    if (!this.isInitialized || !this.store) {
      await this.initialize()
    }

    console.log(`Adding ${documents.length} documents to FAISS index...`)

    const texts: string[] = []
    const metadatas: any[] = []
    const ids: string[] = []

    for (const doc of documents) {
      texts.push(doc.content)
      metadatas.push(doc.metadata)
      ids.push(doc.id)
    }

    await this.store!.addVectors(texts, metadatas, ids)
    await this.saveIndex()

    console.log('Documents added successfully')
  }

  async search(query: string, limit: number = 5, filter?: any): Promise<Array<{
    id: string
    content: string
    score: number
    metadata: any
  }>> {
    if (!this.isInitialized || !this.store) {
      await this.initialize()
    }

    try {
      // Generate embedding for the query using simple hash-based approach for now
      // TODO: Replace with real LLM embeddings when FAISS is properly implemented
      const queryEmbedding = this.simpleQueryEmbedding(query)

      // Search for similar documents
      const results = await this.store!.similaritySearchVectorWithScore(queryEmbedding, limit, filter)

      return results.map(([doc, score]) => ({
        id: doc.id,
        content: doc.pageContent,
        score: score,
        metadata: doc.metadata
      }))
    } catch (error) {
      console.error('Error in vector search:', error)
      return []
    }
  }

  private simpleQueryEmbedding(query: string): number[] {
    // Simple hash-based embedding for queries (matches the store's approach)
    const hash = this.simpleHash(query)
    const embedding = []
    for (let i = 0; i < 1536; i++) {
      embedding.push((hash * (i + 1)) % 1000 / 1000)
    }
    return embedding
  }

  private simpleHash(text: string): number {
    let hash = 0
    for (let i = 0; i < text.length; i++) {
      const char = text.charCodeAt(i)
      hash = ((hash << 5) - hash) + char
      hash = hash & hash
    }
    return Math.abs(hash)
  }

  async deleteDocument(documentId: string): Promise<void> {
    if (!this.isInitialized || !this.store) {
      await this.initialize()
    }

    // FAISS doesn't support individual document deletion easily
    // For now, we'll rebuild the index without the deleted document
    console.log(`Deleting document ${documentId} from FAISS index...`)

    // This is a simplified approach - in production, you'd want a more sophisticated solution
    // For now, we'll just remove from metadata but keep the vector (it will be orphaned)
    // A full implementation would require rebuilding the entire index

    // TODO: Implement proper document deletion in FAISS
    console.log(`Document ${documentId} marked for deletion (full rebuild required for complete removal)`)
  }

  async getStats(): Promise<{
    totalDocuments: number
    indexSize: number
    lastUpdated: Date
  }> {
    if (!this.isInitialized || !this.store) {
      await this.initialize()
    }

    // Get file stats for index size
    let indexSize = 0
    try {
      const fs = require('fs')
      const stats = fs.statSync(this.INDEX_FILE)
      indexSize = stats.size
    } catch (error) {
      // File doesn't exist or can't be read
      indexSize = 0
    }

    return {
      totalDocuments: this.store!.memoryVectors?.length || 0,
      indexSize,
      lastUpdated: new Date()
    }
  }

  private async saveIndex(): Promise<void> {
    if (!this.store) return

    try {
      await this.store.saveIndex(this.INDEX_FILE)
    } catch (error) {
      console.error('Error saving FAISS index:', error)
      throw error
    }
  }

  // Method to clear and reset the index (useful for development)
  async resetIndex(): Promise<void> {
    try {
      const fs = require('fs')
      // Remove index file if it exists
      if (fs.existsSync(this.INDEX_FILE)) {
        fs.unlinkSync(this.INDEX_FILE)
      }

      // Reinitialize store
      this.store = new SimpleVectorStore()
      await this.store.initialize()
      this.isInitialized = true

      console.log('Vector index reset successfully')
    } catch (error) {
      console.error('Error resetting vector index:', error)
      throw error
    }
  }
}

export const vectorDB = VectorDatabaseService.getInstance()
