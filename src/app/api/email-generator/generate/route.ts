import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { emailGeneratorService } from '@/lib/email-generator'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const { context } = await request.json()

    if (!context) {
      return NextResponse.json(
        { error: 'Contexto requerido' },
        { status: 400 }
      )
    }

    const email = await emailGeneratorService.generateEmail(context)

    return NextResponse.json({ email })

  } catch (error) {
    console.error('Error generating email:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Error interno del servidor' },
      { status: 500 }
    )
  }
}
