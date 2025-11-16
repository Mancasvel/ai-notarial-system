import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { n8nService } from '@/lib/communications/n8n-service'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const workflows = await n8nService.getWorkflows()

    return NextResponse.json({
      workflows,
      total: workflows.length
    })

  } catch (error) {
    console.error('Error getting workflows:', error)
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const workflow = await request.json()

    if (!workflow.name || !workflow.trigger || !workflow.template) {
      return NextResponse.json(
        { error: 'Faltan campos requeridos: name, trigger, template' },
        { status: 400 }
      )
    }

    const createdWorkflow = await n8nService.createWorkflow(workflow)

    return NextResponse.json(createdWorkflow)

  } catch (error) {
    console.error('Error creating workflow:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Error interno del servidor' },
      { status: 500 }
    )
  }
}
