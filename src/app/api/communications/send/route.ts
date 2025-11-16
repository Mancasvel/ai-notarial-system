import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { communicationOrchestrator } from '@/lib/communications/orchestrator'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const body = await request.json()
    const {
      recipientId,
      recipientInfo,
      message,
      options
    } = body

    if (!recipientId || !recipientInfo || !message || !options) {
      return NextResponse.json(
        { error: 'Faltan campos requeridos: recipientId, recipientInfo, message, options' },
        { status: 400 }
      )
    }

    const result = await communicationOrchestrator.sendCommunication({
      recipientId,
      recipientInfo,
      message,
      options
    })

    return NextResponse.json(result)

  } catch (error) {
    console.error('Error sending communication:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Error interno del servidor' },
      { status: 500 }
    )
  }
}
