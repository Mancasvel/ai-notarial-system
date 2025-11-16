import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { availabilityService } from '@/lib/availability-service'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const { text } = await request.json()

    if (!text || typeof text !== 'string') {
      return NextResponse.json(
        { error: 'Texto de disponibilidad requerido' },
        { status: 400 }
      )
    }

    // El user ID debería venir del session, pero por ahora usaremos un ID hardcodeado para demo
    const userId = 'emp_001' // En producción: session.user.id

    const result = await availabilityService.updateAvailabilityFromText(userId, text)

    return NextResponse.json({
      success: true,
      message: 'Disponibilidad actualizada',
      parsed_expression: {
        type: result.parsedExpression.type,
        confidence: result.parsedExpression.confidence,
        reason: result.parsedExpression.reason,
        startTime: result.parsedExpression.startTime,
        endTime: result.parsedExpression.endTime
      },
      updates_applied: result.updates.length
    })

  } catch (error) {
    console.error('Error updating availability:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Error interno del servidor' },
      { status: 500 }
    )
  }
}
