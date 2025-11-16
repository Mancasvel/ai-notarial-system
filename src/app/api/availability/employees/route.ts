import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { availabilityService } from '@/lib/availability-service'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const employees = await availabilityService.getEmployeeDirectory({
      includeAvailability: true
    })

    return NextResponse.json({
      employees,
      total: employees.length
    })

  } catch (error) {
    console.error('Error getting employees:', error)
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}
