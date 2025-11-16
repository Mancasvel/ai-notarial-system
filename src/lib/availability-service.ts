import { connectToDatabase } from './mongodb'
import { nlpTimeParser, type ParsedTimeExpression, type AvailabilityUpdate } from './nlp-parser'

export interface EmployeeAvailability {
  _id?: string
  user_id: string
  schedule: Array<{
    date: Date
    time_blocks: Array<{
      start: string
      end: string
      status: 'available' | 'busy' | 'out' | 'medical' | 'meeting'
      location: 'office' | 'remote' | 'external'
      notes: string
      created_at: Date
      updated_by?: string
    }>
  }>
  preferences: {
    preferred_contact: 'phone' | 'email' | 'telegram'
    do_not_disturb: {
      enabled: boolean
      time_ranges: Array<{ start: string; end: string }>
      weekdays_only: boolean
    }
    working_hours: {
      start: string
      end: string
      timezone: string
    }
  }
  current_status: {
    is_available: boolean
    last_seen: Date
    location: string
    auto_reply: string
    current_activity?: string
  }
  statistics: {
    total_busy_hours: number
    total_available_hours: number
    average_response_time: number
    last_updated: Date
  }
}

export interface AvailabilityQuery {
  user_id?: string
  date?: Date
  time_range?: {
    start: string
    end: string
  }
  status?: string
  include_preferences?: boolean
}

export class AvailabilityService {
  private static instance: AvailabilityService

  static getInstance(): AvailabilityService {
    if (!AvailabilityService.instance) {
      AvailabilityService.instance = new AvailabilityService()
    }
    return AvailabilityService.instance
  }

  async getAvailability(query: AvailabilityQuery): Promise<EmployeeAvailability | null> {
    const { db } = await connectToDatabase()

    const availability = await db.collection('availability').findOne({
      user_id: query.user_id
    })

    if (!availability) {
      return null
    }

    // Filtrar por fecha si se especifica
    if (query.date) {
      availability.schedule = availability.schedule.filter((schedule: any) =>
        schedule.date.toDateString() === query.date!.toDateString()
      )
    }

    // Filtrar por rango de tiempo si se especifica
    if (query.time_range) {
      availability.schedule = availability.schedule.map((schedule: any) => ({
        ...schedule,
        time_blocks: schedule.time_blocks.filter((block: any) =>
          block.start >= query.time_range!.start && block.end <= query.time_range!.end
        )
      })).filter((schedule: any) => schedule.time_blocks.length > 0)
    }

    // Filtrar por status si se especifica
    if (query.status) {
      availability.schedule = availability.schedule.map((schedule: any) => ({
        ...schedule,
        time_blocks: schedule.time_blocks.filter((block: any) => block.status === query.status)
      })).filter((schedule: any) => schedule.time_blocks.length > 0)
    }

    return availability as unknown as EmployeeAvailability
  }

  async updateAvailabilityFromText(
    userId: string,
    text: string,
    updatedBy?: string
  ): Promise<AvailabilityUpdate> {
    // Parsear la expresión temporal
    const parsedExpression = await nlpTimeParser.parseTimeExpression(text)

    if (parsedExpression.confidence < 0.3) {
      throw new Error('No se pudo interpretar la expresión temporal. Por favor, sé más específico.')
    }

    // Generar las actualizaciones de disponibilidad
    const updates = this.generateAvailabilityUpdates(parsedExpression, updatedBy)

    // Aplicar las actualizaciones
    await this.applyAvailabilityUpdates(userId, updates)

    return {
      userId,
      updates,
      parsedExpression
    }
  }

  private generateAvailabilityUpdates(
    expression: ParsedTimeExpression,
    updatedBy?: string
  ): Array<{
    date: Date
    timeBlocks: Array<{
      start: string
      end: string
      status: 'available' | 'busy' | 'out' | 'medical' | 'meeting'
      location: 'office' | 'remote' | 'external'
      notes: string
    }>
  }> {
    const updates: Array<{
      date: Date
      timeBlocks: Array<{
        start: string
        end: string
        status: 'available' | 'busy' | 'out' | 'medical' | 'meeting'
        location: 'office' | 'remote' | 'external'
        notes: string
      }>
    }> = []

    // Determinar el status basado en la razón
    const status = this.inferStatusFromReason(expression.reason || '')
    const location = this.inferLocationFromReason(expression.reason || '')

    if (expression.type === 'recurring' && expression.recurrence) {
      // Para expresiones recurrentes, generar para las próximas 4 semanas
      const startDate = new Date()
      const endDate = new Date(startDate.getTime() + 28 * 24 * 60 * 60 * 1000) // 4 semanas

      for (let date = new Date(startDate); date <= endDate; date.setDate(date.getDate() + 1)) {
        if (this.shouldApplyRecurrence(date, expression.recurrence)) {
          updates.push({
            date: new Date(date),
            timeBlocks: [{
              start: expression.startTime || '09:00',
              end: expression.endTime || '18:00',
              status,
              location,
              notes: expression.reason || 'Actividad recurrente'
            }]
          })
        }
      }
    } else {
      // Para expresiones únicas
      const targetDate = expression.startDate || new Date()

      updates.push({
        date: targetDate,
          timeBlocks: [{
            start: expression.startTime || '09:00',
            end: expression.endTime || (expression.startTime ?
              this.addMinutesToTime(expression.startTime, expression.duration || 60) :
              '18:00'),
            status,
            location,
            notes: expression.reason || 'No disponible'
          }]
      })
    }

    return updates
  }

  private inferStatusFromReason(reason: string): 'available' | 'busy' | 'out' | 'medical' | 'meeting' {
    const lowerReason = reason.toLowerCase()

    if (lowerReason.includes('médico') || lowerReason.includes('enfermo') || lowerReason.includes('consulta')) {
      return 'medical'
    } else if (lowerReason.includes('reunión') || lowerReason.includes('junta') || lowerReason.includes('cita')) {
      return 'meeting'
    } else if (lowerReason.includes('vacaciones') || lowerReason.includes('viaje') || lowerReason.includes('fuera')) {
      return 'out'
    } else {
      return 'busy'
    }
  }

  private inferLocationFromReason(reason: string): 'office' | 'remote' | 'external' {
    const lowerReason = reason.toLowerCase()

    if (lowerReason.includes('casa') || lowerReason.includes('remoto') || lowerReason.includes('home')) {
      return 'remote'
    } else if (lowerReason.includes('oficina') || lowerReason.includes('despacho')) {
      return 'office'
    } else {
      return 'external'
    }
  }

  private shouldApplyRecurrence(date: Date, recurrence: string): boolean {
    switch (recurrence) {
      case 'daily':
        return true
      case 'weekly':
        return date.getDay() === 1 // Lunes (puedes personalizar)
      case 'monthly':
        return date.getDate() === 1 // Primer día del mes
      default:
        return false
    }
  }

  private addMinutesToTime(time: string, minutes: number): string {
    const [hours, mins] = time.split(':').map(Number)
    const totalMinutes = hours * 60 + mins + minutes
    const newHours = Math.floor(totalMinutes / 60) % 24
    const newMinutes = totalMinutes % 60

    return `${newHours.toString().padStart(2, '0')}:${newMinutes.toString().padStart(2, '0')}`
  }

  private async applyAvailabilityUpdates(
    userId: string,
    updates: Array<{
      date: Date
      timeBlocks: Array<{
        start: string
        end: string
        status: 'available' | 'busy' | 'out' | 'medical' | 'meeting'
        location: 'office' | 'remote' | 'external'
        notes: string
      }>
    }>
  ): Promise<void> {
    const { db } = await connectToDatabase()

    for (const update of updates) {
      // Añadir metadata a los time blocks
      const timeBlocksWithMetadata = update.timeBlocks.map(block => ({
        ...block,
        created_at: new Date(),
        updated_by: 'system' // Se puede cambiar por user ID real
      }))

      // Actualizar o insertar disponibilidad para esta fecha
      await db.collection('availability').updateOne(
        {
          user_id: userId,
          'schedule.date': update.date
        },
        {
          $set: {
            'schedule.$.time_blocks': timeBlocksWithMetadata,
            'statistics.last_updated': new Date()
          }
        },
        { upsert: false }
      )

      // Si no existe la fecha, añadirla usando una estrategia diferente
      const existing = await db.collection('availability').findOne({
        user_id: userId
      })

      if (!existing) {
        // Crear documento nuevo
        await db.collection('availability').insertOne({
          user_id: userId,
          schedule: [{ date: update.date, time_blocks: timeBlocksWithMetadata }],
          preferences: {
            preferred_contact: 'email',
            do_not_disturb: { enabled: false, time_ranges: [], weekdays_only: true },
            working_hours: { start: '09:00', end: '18:00', timezone: 'Europe/Madrid' }
          },
          current_status: {
            is_available: true,
            last_seen: new Date(),
            location: 'office',
            auto_reply: 'Disponible'
          },
          statistics: {
            total_busy_hours: 0,
            total_available_hours: 8,
            average_response_time: 5,
            last_updated: new Date()
          }
        })
      } else {
        // Añadir al schedule existente - estrategia simplificada
        const currentSchedule = existing.schedule || []
        const newSchedule = [...currentSchedule, { date: update.date, time_blocks: timeBlocksWithMetadata }]

        await db.collection('availability').updateOne(
          { user_id: userId },
          {
            $set: {
              schedule: newSchedule,
              'statistics.last_updated': new Date()
            }
          }
        )
      }
    }
  }

  async getCurrentAvailability(userId: string): Promise<{
    is_available: boolean
    current_status: string
    location: string
    next_available?: string
    reason?: string
  }> {
    const availability = await this.getAvailability({ user_id: userId })

    if (!availability) {
      return {
        is_available: false,
        current_status: 'unknown',
        location: 'unknown'
      }
    }

    const now = new Date()
    const currentTime = now.toTimeString().substring(0, 5)
    const today = now.toDateString()

    // Buscar bloque de tiempo actual
    const todaySchedule = availability.schedule.find((s: any) =>
      s.date.toDateString() === today
    )

    if (!todaySchedule) {
      return {
        is_available: true, // Asumir disponible si no hay horario específico
        current_status: 'available',
        location: 'office'
      }
    }

    const currentBlock = todaySchedule.time_blocks.find((block: any) =>
      block.start <= currentTime && currentTime <= block.end
    )

    if (!currentBlock) {
      // Fuera del horario laboral, verificar preferencias de "no molestar"
      if (availability.preferences.do_not_disturb.enabled) {
        const inDontDisturbRange = availability.preferences.do_not_disturb.time_ranges.some(range =>
          currentTime >= range.start && currentTime <= range.end
        )

        if (inDontDisturbRange) {
          return {
            is_available: false,
            current_status: 'do_not_disturb',
            location: availability.current_status.location,
            reason: 'No molestar activado'
          }
        }
      }

      return {
        is_available: false,
        current_status: 'outside_hours',
        location: 'unknown'
      }
    }

    const isAvailable = currentBlock.status === 'available'

    return {
      is_available: isAvailable,
      current_status: currentBlock.status,
      location: currentBlock.location,
      reason: currentBlock.notes,
      next_available: isAvailable ? undefined : this.findNextAvailableTime(todaySchedule.time_blocks, currentTime)
    }
  }

  private findNextAvailableTime(timeBlocks: any[], currentTime: string): string | undefined {
    const futureBlocks = timeBlocks
      .filter(block => block.start > currentTime && block.status === 'available')
      .sort((a, b) => a.start.localeCompare(b.start))

    return futureBlocks.length > 0 ? futureBlocks[0].start : undefined
  }

  async getEmployeeDirectory(options: {
    department?: string
    role?: string
    includeAvailability?: boolean
  } = {}): Promise<Array<{
    id: string
    name: string
    email: string
    role: string
    department: string
    phone?: string
    availability?: any
  }>> {
    const { db } = await connectToDatabase()

    // Obtener directorio de empleados
    const employeeDoc = await db.collection('employee_directory').findOne({})

    if (!employeeDoc?.employees) {
      return []
    }

    let employees = employeeDoc.employees

    // Filtrar por departamento
    if (options.department) {
      employees = employees.filter((emp: any) => emp.department === options.department)
    }

    // Filtrar por rol
    if (options.role) {
      employees = employees.filter((emp: any) => emp.role === options.role)
    }

    // Añadir información de disponibilidad si se solicita
    if (options.includeAvailability) {
      for (const employee of employees) {
        const availability = await this.getCurrentAvailability(employee.id)
        employee.availability = availability
      }
    }

    return employees
  }

  async searchAvailableEmployees(
    criteria: {
      required_skills?: string[]
      preferred_time?: string
      department?: string
      urgency?: 'low' | 'medium' | 'high'
    }
  ): Promise<Array<{
    employee: any
    availability_score: number
    estimated_response_time: string
  }>> {
    const employees = await this.getEmployeeDirectory({
      department: criteria.department,
      includeAvailability: true
    })

    const scoredEmployees = employees
      .filter(emp => emp.availability?.is_available)
      .map(employee => {
        let score = 1.0

        // Penalizar por preferencia de tiempo
        if (criteria.preferred_time && employee.availability) {
          // Lógica simplificada - en producción sería más compleja
          score *= 0.9
        }

        // Penalizar por urgencia
        if (criteria.urgency === 'high') {
          score *= 0.8
        }

        // Estimar tiempo de respuesta basado en canal preferido
        let responseTime = '5 min'
        const emp = employee as any // Cast para acceder a propiedades opcionales
        if (emp.contact?.preferred_channel === 'email') {
          responseTime = '15 min'
        } else if (emp.contact?.preferred_channel === 'telegram') {
          responseTime = '2 min'
        }

        return {
          employee,
          availability_score: score,
          estimated_response_time: responseTime
        }
      })
      .sort((a, b) => b.availability_score - a.availability_score)

    return scoredEmployees
  }
}

export const availabilityService = AvailabilityService.getInstance()
