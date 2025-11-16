import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { knowledgeBaseService } from '@/lib/knowledge-base-service'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const formData = await request.formData()
    const title = formData.get('title') as string
    const category = formData.get('category') as 'proceso' | 'regulacion' | 'metodo' | 'faq'
    const tags = (formData.get('tags') as string)?.split(',').map(t => t.trim()) || []
    const department = formData.get('department') as string
    const author = formData.get('author') as string
    const roles = (formData.get('roles') as string)?.split(',').map(r => r.trim()) || []
    const departments = (formData.get('departments') as string)?.split(',').map(d => d.trim()) || []
    const content = formData.get('content') as string

    if (!title || !category || !content) {
      return NextResponse.json(
        { error: 'Título, categoría y contenido son requeridos' },
        { status: 400 }
      )
    }

    // Crear archivo temporal para procesar
    const tempDir = path.join(process.cwd(), 'temp')
    await mkdir(tempDir, { recursive: true })

    const tempFilePath = path.join(tempDir, `${Date.now()}_temp.txt`)
    await writeFile(tempFilePath, content, 'utf-8')

    // Ingestar documento
    const document = await knowledgeBaseService.ingestDocument(tempFilePath, {
      title,
      category,
      tags,
      author,
      department,
      roles,
      departments
    })

    // Limpiar archivo temporal
    try {
      const fs = require('fs')
      fs.unlinkSync(tempFilePath)
    } catch (error) {
      console.warn('No se pudo eliminar archivo temporal:', error)
    }

    return NextResponse.json({
      success: true,
      document: {
        id: document._id?.toString(),
        title: document.title,
        category: document.metadata.category,
        chunks_count: document.chunks.length
      }
    })

  } catch (error) {
    console.error('Error uploading document:', error)
    return NextResponse.json(
      { error: `Error al subir documento: ${error instanceof Error ? error.message : 'Error desconocido'}` },
      { status: 500 }
    )
  }
}
