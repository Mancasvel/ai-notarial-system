import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { emailGeneratorService } from '@/lib/email-generator'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const templates = await emailGeneratorService.getTemplates()

    return NextResponse.json({
      templates,
      total: templates.length
    })

  } catch (error) {
    console.error('Error getting templates:', error)
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}
