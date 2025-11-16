import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { incidentManager } from '@/lib/incident-manager'

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ incidentId: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const resolvedParams = await params
    const { status, notes } = await request.json()

    if (!status) {
      return NextResponse.json(
        { error: 'Estado es requerido' },
        { status: 400 }
      )
    }

    const updatedIncident = await incidentManager.updateIncidentStatus(
      resolvedParams.incidentId,
      status,
      notes,
      session.user?.email
    )

    if (!updatedIncident) {
      return NextResponse.json(
        { error: 'Incidencia no encontrada' },
        { status: 404 }
      )
    }

    return NextResponse.json(updatedIncident)

  } catch (error) {
    console.error('Error updating incident status:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Error interno del servidor' },
      { status: 500 }
    )
  }
}
