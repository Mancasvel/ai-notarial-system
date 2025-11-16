import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { initializeDatabase } from '@/lib/init-db'

export async function POST() {
  try {
    const session = await getServerSession(authOptions)
    if (!session || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    console.log('Inicializando base de datos desde API...')
    await initializeDatabase()

    return NextResponse.json({
      success: true,
      message: 'Base de datos inicializada correctamente'
    })

  } catch (error) {
    console.error('Error inicializando base de datos:', error)
    return NextResponse.json(
      { error: `Error al inicializar: ${error instanceof Error ? error.message : 'Error desconocido'}` },
      { status: 500 }
    )
  }
}
