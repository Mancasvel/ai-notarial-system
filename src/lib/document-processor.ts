import fs from 'fs'
import path from 'path'
// import pdfParse from 'pdf-parse' // Temporalmente deshabilitado
// import mammoth from 'mammoth' // Temporalmente deshabilitado
import MarkdownIt from 'markdown-it'

export interface ProcessedDocument {
  content: string
  chunks: Array<{
    text: string
    startIndex: number
    endIndex: number
    metadata: {
      page?: number
      section?: string
    }
  }>
  metadata: {
    title: string
    type: 'pdf' | 'docx' | 'md' | 'txt'
    size: number
    lastModified: Date
    author?: string
    pages?: number
  }
}

export class DocumentProcessor {
  private static instance: DocumentProcessor
  private md: MarkdownIt

  static getInstance(): DocumentProcessor {
    if (!DocumentProcessor.instance) {
      DocumentProcessor.instance = new DocumentProcessor()
    }
    return DocumentProcessor.instance
  }

  private constructor() {
    this.md = new MarkdownIt()
  }

  async processFile(filePath: string): Promise<ProcessedDocument> {
    const fileExtension = path.extname(filePath).toLowerCase()
    const fileStats = fs.statSync(filePath)

    const baseMetadata = {
      title: path.basename(filePath, fileExtension),
      type: this.getFileType(fileExtension),
      size: fileStats.size,
      lastModified: fileStats.mtime
    }

    let content: string
    let chunks: ProcessedDocument['chunks'] = []

    switch (fileExtension) {
      case '.pdf':
        // Procesamiento PDF simplificado - solo extraer texto básico
        content = 'Contenido PDF no procesado (funcionalidad pendiente)'
        chunks = this.chunkText(content)
        break

      case '.docx':
        // Procesamiento DOCX simplificado
        content = 'Contenido DOCX no procesado (funcionalidad pendiente)'
        chunks = this.chunkText(content)
        break

      case '.md':
        const mdResult = await this.processMarkdown(filePath)
        content = mdResult.content
        chunks = mdResult.chunks
        break

      case '.txt':
        content = fs.readFileSync(filePath, 'utf-8')
        chunks = this.chunkText(content)
        break

      default:
        throw new Error(`Tipo de archivo no soportado: ${fileExtension}`)
    }

    return {
      content,
      chunks,
      metadata: {
        ...baseMetadata,
        pages: chunks.length > 0 ? Math.max(...chunks.map(c => c.metadata.page || 1)) : 1
      }
    }
  }

  // Métodos de procesamiento avanzado pendientes de implementación
  // private async processPDF(filePath: string): Promise<{ content: string; chunks: ProcessedDocument['chunks'] }> {
  //   // Implementación pendiente con pdf-parse
  // }

  // private async processDOCX(filePath: string): Promise<{ content: string; chunks: ProcessedDocument['chunks'] }> {
  //   // Implementación pendiente con mammoth
  // }

  private async processMarkdown(filePath: string): Promise<{ content: string; chunks: ProcessedDocument['chunks'] }> {
    const rawContent = fs.readFileSync(filePath, 'utf-8')
    const content = this.md.render(rawContent) // Convertir a HTML para mejor procesamiento

    const chunks = this.chunkText(content)

    return { content, chunks }
  }

  private chunkText(
    text: string,
    chunkSize: number = 1500,
    overlap: number = 300
  ): ProcessedDocument['chunks'] {
    const chunks: ProcessedDocument['chunks'] = []
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0)

    let currentChunk = ''
    let startIndex = 0

    for (let i = 0; i < sentences.length; i++) {
      const sentence = sentences[i].trim()
      const potentialChunk = currentChunk + (currentChunk ? ' ' : '') + sentence

      if (potentialChunk.length >= chunkSize || i === sentences.length - 1) {
        if (potentialChunk.trim()) {
          const endIndex = startIndex + potentialChunk.length
          chunks.push({
            text: potentialChunk.trim(),
            startIndex,
            endIndex,
            metadata: {}
          })

          // Crear overlap con el siguiente chunk
          const words = potentialChunk.split(' ')
          currentChunk = words.slice(-Math.floor(overlap / 6)).join(' ') // Aproximadamente overlap caracteres
          startIndex = endIndex - currentChunk.length
        } else {
          currentChunk = sentence
        }
      } else {
        currentChunk = potentialChunk
      }
    }

    return chunks
  }

  private getFileType(extension: string): 'pdf' | 'docx' | 'md' | 'txt' {
    switch (extension) {
      case '.pdf': return 'pdf'
      case '.docx': return 'docx'
      case '.md': return 'md'
      case '.txt': return 'txt'
      default: return 'txt'
    }
  }

  // Método para validar si un archivo es procesable
  isSupportedFile(filePath: string): boolean {
    const extension = path.extname(filePath).toLowerCase()
    return ['.pdf', '.docx', '.md', '.txt'].includes(extension)
  }

  // Método para extraer metadatos básicos sin procesar todo el contenido
  getFileMetadata(filePath: string): { size: number; lastModified: Date; type: string } {
    const stats = fs.statSync(filePath)
    return {
      size: stats.size,
      lastModified: stats.mtime,
      type: this.getFileType(path.extname(filePath))
    }
  }
}

export const documentProcessor = DocumentProcessor.getInstance()
