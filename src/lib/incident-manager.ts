import { connectToDatabase } from './mongodb'
import { llmService } from './llm'
import { availabilityService } from './availability-service'
import { communicationOrchestrator } from './communications/orchestrator'

export interface Incident {
  _id?: string
  incident_id: string
  title: string
  description: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  status: 'open' | 'investigating' | 'resolved' | 'closed'
  category: 'system' | 'user' | 'process' | 'security' | 'performance' | 'communication'
  source: 'automatic' | 'manual' | 'user_report' | 'system_monitor'
  affected_users: string[]
  affected_services: string[]
  assigned_to?: string
  assigned_team?: string
  priority_score: number // 0-100
  sla_breached: boolean
  sla_deadline?: Date
  created_at: Date
  updated_at: Date
  resolved_at?: Date
  resolution_notes?: string
  tags: string[]
  metadata: {
    error_code?: string
    user_agent?: string
    ip_address?: string
    request_path?: string
    stack_trace?: string
    related_incidents?: string[]
  }
}

export interface IncidentRule {
  id: string
  name: string
  condition: {
    type: 'error_code' | 'response_time' | 'error_rate' | 'user_complaint' | 'system_metric'
    threshold: number
    pattern?: string
    service?: string
  }
  actions: {
    create_incident: boolean
    severity: 'low' | 'medium' | 'high' | 'critical'
    assign_to?: string
    notify_channels: ('email' | 'telegram' | 'sms')[]
    escalate_after_minutes?: number
  }
  enabled: boolean
}

export class IncidentManager {
  private static instance: IncidentManager
  private rules: Map<string, IncidentRule> = new Map()

  static getInstance(): IncidentManager {
    if (!IncidentManager.instance) {
      IncidentManager.instance = new IncidentManager()
    }
    return IncidentManager.instance
  }

  private constructor() {
    this.initializeDefaultRules()
  }

  private initializeDefaultRules(): void {
    const defaultRules: IncidentRule[] = [
      {
        id: 'high_response_time',
        name: 'Tiempo de respuesta alto',
        condition: {
          type: 'response_time',
          threshold: 5000, // 5 segundos
          service: 'api'
        },
        actions: {
          create_incident: true,
          severity: 'medium',
          assign_to: 'admin',
          notify_channels: ['telegram'],
          escalate_after_minutes: 30
        },
        enabled: true
      },
      {
        id: 'api_error_5xx',
        name: 'Errores del servidor (5xx)',
        condition: {
          type: 'error_code',
          threshold: 500,
          pattern: '5[0-9][0-9]',
          service: 'api'
        },
        actions: {
          create_incident: true,
          severity: 'high',
          assign_to: 'admin',
          notify_channels: ['telegram', 'email'],
          escalate_after_minutes: 15
        },
        enabled: true
      },
      {
        id: 'database_connection_error',
        name: 'Error de conexión a base de datos',
        condition: {
          type: 'error_code',
          threshold: 0,
          pattern: 'ECONNREFUSED|ETIMEDOUT',
          service: 'database'
        },
        actions: {
          create_incident: true,
          severity: 'critical',
          assign_to: 'admin',
          notify_channels: ['telegram', 'sms'],
          escalate_after_minutes: 5
        },
        enabled: true
      },
      {
        id: 'user_authentication_failure',
        name: 'Fallos de autenticación masivos',
        condition: {
          type: 'error_rate',
          threshold: 10, // 10% de fallos
          service: 'auth'
        },
        actions: {
          create_incident: true,
          severity: 'high',
          assign_to: 'admin',
          notify_channels: ['telegram'],
          escalate_after_minutes: 10
        },
        enabled: true
      },
      {
        id: 'sla_at_risk',
        name: 'SLA en riesgo',
        condition: {
          type: 'system_metric',
          threshold: 80, // 80% del tiempo límite
          service: 'document_processing'
        },
        actions: {
          create_incident: true,
          severity: 'medium',
          assign_to: 'oficial',
          notify_channels: ['telegram'],
          escalate_after_minutes: 60
        },
        enabled: true
      }
    ]

    defaultRules.forEach(rule => {
      this.rules.set(rule.id, rule)
    })
  }

  async detectIncident(event: {
    type: string
    source: string
    data: Record<string, any>
    timestamp: Date
  }): Promise<Incident | null> {
    // Verificar si el evento cumple alguna regla
    for (const rule of this.rules.values()) {
      if (!rule.enabled) continue

      if (this.matchesRule(event, rule)) {
        return await this.createIncidentFromRule(event, rule)
      }
    }

    return null
  }

  private matchesRule(event: any, rule: IncidentRule): boolean {
    const { condition } = rule

    switch (condition.type) {
      case 'error_code':
        if (event.data.error_code) {
          if (condition.pattern) {
            return new RegExp(condition.pattern).test(event.data.error_code.toString())
          }
          return event.data.error_code >= condition.threshold
        }
        break

      case 'response_time':
        if (event.data.response_time) {
          return event.data.response_time > condition.threshold
        }
        break

      case 'error_rate':
        if (event.data.error_rate) {
          return event.data.error_rate > condition.threshold
        }
        break

      case 'system_metric':
        if (event.data.metric_value && event.data.metric_name) {
          return event.data.metric_value > condition.threshold
        }
        break

      case 'user_complaint':
        return event.type === 'user_complaint'
    }

    return false
  }

  private async createIncidentFromRule(event: any, rule: IncidentRule): Promise<Incident> {
    const incidentId = `INC-${Date.now()}-${Math.random().toString(36).substr(2, 5).toUpperCase()}`

    const title = this.generateIncidentTitle(event, rule)
    const description = this.generateIncidentDescription(event, rule)

    // Calcular prioridad basada en severidad y urgencia
    const priorityScore = this.calculatePriorityScore(rule.actions.severity, event.data)

    // Calcular SLA deadline
    const slaDeadline = rule.actions.escalate_after_minutes
      ? new Date(Date.now() + rule.actions.escalate_after_minutes * 60 * 1000)
      : undefined

    const incident: Incident = {
      incident_id: incidentId,
      title,
      description,
      severity: rule.actions.severity,
      status: 'open',
      category: this.mapEventTypeToCategory(event.type),
      source: 'automatic',
      affected_users: event.data.affected_users || [],
      affected_services: [rule.condition.service || 'unknown'],
      assigned_to: rule.actions.assign_to,
      priority_score: priorityScore,
      sla_breached: false,
      sla_deadline: slaDeadline,
      created_at: event.timestamp,
      updated_at: event.timestamp,
      tags: this.generateTags(event, rule),
      metadata: {
        error_code: event.data.error_code,
        user_agent: event.data.user_agent,
        ip_address: event.data.ip_address,
        request_path: event.data.request_path,
        stack_trace: event.data.stack_trace
      }
    }

    // Guardar en base de datos
    await this.saveIncident(incident)

    // Notificar automáticamente
    await this.notifyIncident(incident, rule.actions.notify_channels)

    // Asignar automáticamente si es posible
    if (rule.actions.assign_to) {
      await this.autoAssignIncident(incident)
    }

    return incident
  }

  async createManualIncident(incidentData: {
    title: string
    description: string
    severity: 'low' | 'medium' | 'high' | 'critical'
    category: string
    reported_by: string
    affected_users?: string[]
    affected_services?: string[]
    tags?: string[]
  }): Promise<Incident> {
    const incidentId = `INC-${Date.now()}-${Math.random().toString(36).substr(2, 5).toUpperCase()}`

    const priorityScore = this.calculatePriorityScore(incidentData.severity, {})

    const incident: Incident = {
      incident_id: incidentId,
      title: incidentData.title,
      description: incidentData.description,
      severity: incidentData.severity,
      status: 'open',
      category: incidentData.category as any,
      source: 'manual',
      affected_users: incidentData.affected_users || [],
      affected_services: incidentData.affected_services || [],
      priority_score: priorityScore,
      sla_breached: false,
      created_at: new Date(),
      updated_at: new Date(),
      tags: incidentData.tags || [],
      metadata: {}
    }

    await this.saveIncident(incident)

    // Notificar sobre incidente manual
    await this.notifyIncident(incident, ['telegram'])

    return incident
  }

  async updateIncidentStatus(
    incidentId: string,
    status: 'investigating' | 'resolved' | 'closed',
    notes?: string,
    updatedBy?: string
  ): Promise<Incident | null> {
    const { db } = await connectToDatabase()

    const updateData: any = {
      status,
      updated_at: new Date()
    }

    if (status === 'resolved' || status === 'closed') {
      updateData.resolved_at = new Date()
    }

    if (notes) {
      updateData.resolution_notes = notes
    }

    const result = await db.collection('incidents').findOneAndUpdate(
      { incident_id: incidentId },
      { $set: updateData },
      { returnDocument: 'after' }
    )

    if (result && result.value) {
      // Notificar cambio de status
      await this.notifyStatusChange(result.value as Incident)
    }

    return result ? result.value as Incident : null
  }

  async getIncidents(filters: {
    status?: string
    severity?: string
    category?: string
    assigned_to?: string
    limit?: number
    offset?: number
  } = {}): Promise<{ incidents: Incident[]; total: number }> {
    const { db } = await connectToDatabase()

    const query: any = {}

    if (filters.status) query.status = filters.status
    if (filters.severity) query.severity = filters.severity
    if (filters.category) query.category = filters.category
    if (filters.assigned_to) query.assigned_to = filters.assigned_to

    const total = await db.collection('incidents').countDocuments(query)

    const incidents = await db.collection('incidents')
      .find(query)
      .sort({ created_at: -1 })
      .limit(filters.limit || 50)
      .skip(filters.offset || 0)
      .toArray()

    return {
      incidents: incidents as unknown as Incident[],
      total
    }
  }

  async getIncidentStats(): Promise<{
    total_incidents: number
    open_incidents: number
    incidents_by_severity: Record<string, number>
    incidents_by_category: Record<string, number>
    avg_resolution_time: number
    sla_breach_rate: number
  }> {
    const { db } = await connectToDatabase()

    const pipeline = [
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          open: {
            $sum: { $cond: [{ $eq: ['$status', 'open'] }, 1, 0] }
          },
          by_severity: {
            $push: '$severity'
          },
          by_category: {
            $push: '$category'
          },
          resolved_incidents: {
            $push: {
              resolved_at: '$resolved_at',
              created_at: '$created_at',
              sla_breached: '$sla_breached'
            }
          }
        }
      }
    ]

    const stats = await db.collection('incidents').aggregate(pipeline).toArray()

    if (stats.length === 0) {
      return {
        total_incidents: 0,
        open_incidents: 0,
        incidents_by_severity: {},
        incidents_by_category: {},
        avg_resolution_time: 0,
        sla_breach_rate: 0
      }
    }

    const data = stats[0]

    // Contar por severidad
    const bySeverity: Record<string, number> = {}
    data.by_severity.forEach((severity: string) => {
      bySeverity[severity] = (bySeverity[severity] || 0) + 1
    })

    // Contar por categoría
    const byCategory: Record<string, number> = {}
    data.by_category.forEach((category: string) => {
      byCategory[category] = (byCategory[category] || 0) + 1
    })

    // Calcular métricas de resolución
    const resolvedIncidents = data.resolved_incidents.filter((inc: any) => inc.resolved_at)
    const avgResolutionTime = resolvedIncidents.length > 0
      ? resolvedIncidents.reduce((sum: number, inc: any) => {
          const resolutionTime = new Date(inc.resolved_at).getTime() - new Date(inc.created_at).getTime()
          return sum + resolutionTime
        }, 0) / resolvedIncidents.length / (1000 * 60 * 60) // en horas
      : 0

    const slaBreaches = resolvedIncidents.filter((inc: any) => inc.sla_breached).length
    const slaBreachRate = resolvedIncidents.length > 0 ? (slaBreaches / resolvedIncidents.length) * 100 : 0

    return {
      total_incidents: data.total,
      open_incidents: data.open,
      incidents_by_severity: bySeverity,
      incidents_by_category: byCategory,
      avg_resolution_time: avgResolutionTime,
      sla_breach_rate: slaBreachRate
    }
  }

  private async saveIncident(incident: Incident): Promise<void> {
    const { db } = await connectToDatabase()
    const { _id, ...incidentData } = incident
    await db.collection('incidents').insertOne(incidentData)
  }

  private async autoAssignIncident(incident: Incident): Promise<void> {
    if (!incident.assigned_to) return

    // Buscar empleado disponible para asignar
    const availableEmployees = await availabilityService.searchAvailableEmployees({
      department: this.mapIncidentToDepartment(incident),
      urgency: this.mapSeverityToUrgency(incident.severity)
    })

    if (availableEmployees.length > 0) {
      const bestAssignee = availableEmployees[0]

      const { db } = await connectToDatabase()
      await db.collection('incidents').updateOne(
        { incident_id: incident.incident_id },
        {
          $set: {
            assigned_to: bestAssignee.employee.id,
            updated_at: new Date()
          }
        }
      )
    }
  }

  private async notifyIncident(incident: Incident, channels: ('email' | 'telegram' | 'sms')[]): Promise<void> {
    const message = `🚨 *INCIDENCIA ${incident.severity.toUpperCase()}*

*${incident.title}*

${incident.description}

*ID:* ${incident.incident_id}
*Estado:* ${incident.status}
*Severidad:* ${incident.severity}
*Categoría:* ${incident.category}

*Asignado a:* ${incident.assigned_to || 'Pendiente de asignación'}

${incident.sla_deadline ? `*SLA:* ${incident.sla_deadline.toLocaleString()}` : ''}`

    // Enviar notificaciones por los canales especificados
    for (const channel of channels) {
      try {
        if (channel === 'telegram' && incident.assigned_to) {
          // Buscar info de contacto del empleado asignado
          const employees = await availabilityService.getEmployeeDirectory()
          const assignedEmployee = employees.find(emp => emp.id === incident.assigned_to)

          if (assignedEmployee && (assignedEmployee as any)?.contact?.telegram_chat_id) {
            await communicationOrchestrator.sendCommunication({
              recipientId: incident.assigned_to,
              recipientInfo: {
                name: assignedEmployee.name,
                telegramChatId: (assignedEmployee as any).contact.telegram_chat_id,
                preferredChannel: 'telegram'
              },
              message: {
                content: message,
                type: 'urgent'
              },
              options: {
                urgency: 'high',
                channels: ['telegram'],
                fallback: false,
                tracking: true
              }
            })
          }
        }
      } catch (error) {
        console.error(`Error notificando por ${channel}:`, error)
      }
    }
  }

  private async notifyStatusChange(incident: Incident): Promise<void> {
    // Notificar cambios importantes de status
    if (incident.status === 'resolved' || incident.status === 'closed') {
      const message = `✅ *Incidencia Resuelta*

*${incident.title}*

Estado: ${incident.status}
Resuelta por: ${incident.assigned_to || 'Sistema'}

${incident.resolution_notes ? `*Notas:* ${incident.resolution_notes}` : ''}`

      // Notificar al equipo de resolución
      await communicationOrchestrator.sendCommunication({
        recipientId: 'admin',
        recipientInfo: {
          name: 'Equipo Administrativo',
          email: 'admin@notaria.com',
          preferredChannel: 'telegram'
        },
        message: {
          content: message,
          type: 'information'
        },
        options: {
          urgency: 'low',
          channels: ['telegram'],
          fallback: false,
          tracking: false
        }
      })
    }
  }

  private generateIncidentTitle(event: any, rule: IncidentRule): string {
    switch (rule.condition.type) {
      case 'error_code':
        return `Error ${event.data.error_code} en ${rule.condition.service}`
      case 'response_time':
        return `Tiempo de respuesta alto en ${rule.condition.service}`
      case 'error_rate':
        return `Tasa de error elevada en ${rule.condition.service}`
      case 'system_metric':
        return `Métrica del sistema fuera de rango`
      default:
        return `Incidencia automática: ${rule.name}`
    }
  }

  private generateIncidentDescription(event: any, rule: IncidentRule): string {
    let description = `Incidencia detectada automáticamente por la regla "${rule.name}".\n\n`

    if (event.data.request_path) {
      description += `Ruta afectada: ${event.data.request_path}\n`
    }

    if (event.data.error_code) {
      description += `Código de error: ${event.data.error_code}\n`
    }

    if (event.data.response_time) {
      description += `Tiempo de respuesta: ${event.data.response_time}ms\n`
    }

    if (event.data.ip_address) {
      description += `IP: ${event.data.ip_address}\n`
    }

    return description
  }

  private calculatePriorityScore(severity: string, data: any): number {
    let score = 0

    switch (severity) {
      case 'low': score = 25; break
      case 'medium': score = 50; break
      case 'high': score = 75; break
      case 'critical': score = 100; break
    }

    // Ajustar por otros factores
    if (data.affected_users && data.affected_users.length > 10) {
      score += 10
    }

    if (data.sla_breached) {
      score += 15
    }

    return Math.min(100, score)
  }

  private mapEventTypeToCategory(eventType: string): Incident['category'] {
    if (eventType.includes('auth')) return 'security'
    if (eventType.includes('db') || eventType.includes('database')) return 'system'
    if (eventType.includes('api')) return 'system'
    if (eventType.includes('performance')) return 'performance'
    if (eventType.includes('user')) return 'user'
    return 'system'
  }

  private mapIncidentToDepartment(incident: Incident): string | undefined {
    switch (incident.category) {
      case 'system': return 'Tecnología'
      case 'security': return 'Tecnología'
      case 'performance': return 'Tecnología'
      case 'communication': return 'Administración'
      case 'process': return 'Copias'
      case 'user': return 'Recepción'
      default: return undefined
    }
  }

  private mapSeverityToUrgency(severity: string): 'low' | 'medium' | 'high' {
    switch (severity) {
      case 'low': return 'low'
      case 'medium': return 'medium'
      case 'high': return 'high'
      case 'critical': return 'high'
      default: return 'medium'
    }
  }

  private generateTags(event: any, rule: IncidentRule): string[] {
    const tags = [rule.id, rule.condition.type]

    if (rule.condition.service) {
      tags.push(rule.condition.service)
    }

    if (event.data.error_code) {
      tags.push(`error_${event.data.error_code}`)
    }

    return tags
  }
}

export const incidentManager = IncidentManager.getInstance()
