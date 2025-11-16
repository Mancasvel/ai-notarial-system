import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { incidentManager } from '@/lib/incident-manager'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const filters = {
      status: searchParams.get('status') || undefined,
      severity: searchParams.get('severity') || undefined,
      category: searchParams.get('category') || undefined,
      assigned_to: searchParams.get('assigned_to') || undefined,
      limit: parseInt(searchParams.get('limit') || '50'),
      offset: parseInt(searchParams.get('offset') || '0')
    }

    const result = await incidentManager.getIncidents(filters)

    return NextResponse.json(result)

  } catch (error) {
    console.error('Error getting incidents:', error)
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const incidentData = await request.json()

    if (!incidentData.title || !incidentData.description) {
      return NextResponse.json(
        { error: 'Título y descripción son requeridos' },
        { status: 400 }
      )
    }

    const incident = await incidentManager.createManualIncident({
      ...incidentData,
      reported_by: session.user?.email || 'unknown'
    })

    return NextResponse.json(incident)

  } catch (error) {
    console.error('Error creating incident:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Error interno del servidor' },
      { status: 500 }
    )
  }
}
