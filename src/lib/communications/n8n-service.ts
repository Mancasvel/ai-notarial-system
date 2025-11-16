// Servicio de integración con n8n workflows
import * as crypto from 'crypto'

export interface N8nConfig {
  webhookUrl: string
  apiKey?: string
}

export interface WorkflowTrigger {
  workflowId: string
  event: string
  data: Record<string, any>
}

export interface WorkflowResult {
  success: boolean
  executionId?: string
  output?: any
  error?: string
}

export interface CommunicationWorkflow {
  id: string
  name: string
  description: string
  trigger: 'document_ready' | 'appointment_due' | 'payment_overdue' | 'incident_created' | 'manual'
  channels: ('email' | 'sms' | 'telegram' | 'voice')[]
  conditions?: {
    urgency?: 'low' | 'medium' | 'high' | 'critical'
    department?: string
    clientType?: 'individual' | 'company' | 'lawyer'
  }
  template: {
    subject?: string
    message: string
    variables: string[] // Variables disponibles en el template
  }
  schedule?: {
    enabled: boolean
    cronExpression: string // Para ejecuciones programadas
  }
}

export class N8nService {
  private static instance: N8nService
  private config: N8nConfig | null = null
  private workflows: Map<string, CommunicationWorkflow> = new Map()

  static getInstance(): N8nService {
    if (!N8nService.instance) {
      N8nService.instance = new N8nService()
    }
    return N8nService.instance
  }

  configure(config: N8nConfig): void {
    this.config = config
    this.initializeDefaultWorkflows()
  }

  isConfigured(): boolean {
    return this.config !== null && !!this.config.webhookUrl
  }

  private initializeDefaultWorkflows(): void {
    // Workflow para notificación de documentos listos
    this.workflows.set('document_ready', {
      id: 'document_ready',
      name: 'Notificación Documento Listo',
      description: 'Envía notificaciones cuando un documento está preparado',
      trigger: 'document_ready',
      channels: ['telegram', 'email', 'sms'],
      conditions: {
        urgency: 'medium'
      },
      template: {
        subject: 'Documento listo - Protocolo {{protocol}}',
        message: `Estimado/a {{clientName}},

Su {{documentType}} con número de protocolo {{protocol}} está listo para recoger.

📅 Fecha de preparación: {{preparedDate}}
🏢 Horario de recogida: Lunes a viernes de 9:00 a 14:00

Por favor, traiga su DNI para recoger el documento.

Atentamente,
Notaría {{notaryName}}`,
        variables: ['clientName', 'documentType', 'protocol', 'preparedDate', 'notaryName']
      }
    })

    // Workflow para recordatorios de citas
    this.workflows.set('appointment_reminder', {
      id: 'appointment_reminder',
      name: 'Recordatorio de Citas',
      description: 'Envía recordatorios automáticos de citas programadas',
      trigger: 'appointment_due',
      channels: ['telegram', 'sms', 'email'],
      conditions: {
        urgency: 'high'
      },
      template: {
        subject: 'Recordatorio de cita - {{appointmentDate}}',
        message: `Hola {{clientName}},

Le recordamos su cita en la notaría:

📅 Fecha: {{appointmentDate}}
⏰ Hora: {{appointmentTime}}
📝 Motivo: {{purpose}}

Por favor, llegue 10 minutos antes.

¿Necesita reagendar?
Responda 'REAGENDAR' para cambiar la cita.

Atentamente,
Notaría {{notaryName}}`,
        variables: ['clientName', 'appointmentDate', 'appointmentTime', 'purpose', 'notaryName']
      },
      schedule: {
        enabled: true,
        cronExpression: '0 9 * * *' // Todos los días a las 9:00
      }
    })

    // Workflow para pagos vencidos
    this.workflows.set('payment_overdue', {
      id: 'payment_overdue',
      name: 'Recordatorio de Pagos Pendientes',
      description: 'Notifica clientes sobre pagos pendientes',
      trigger: 'payment_overdue',
      channels: ['email', 'sms'],
      conditions: {
        urgency: 'medium'
      },
      template: {
        subject: 'Recordatorio de pago pendiente',
        message: `Estimado/a {{clientName}},

Le recordamos que tiene un pago pendiente en nuestra notaría:

💰 Importe: {{amount}}€
📄 Concepto: {{concept}}
⏰ Fecha límite: {{dueDate}}

Por favor, regularice el pago lo antes posible.

Puede realizar el pago:
- En nuestras oficinas
- Por transferencia bancaria
- Tarjeta de crédito

Atentamente,
Notaría {{notaryName}}`,
        variables: ['clientName', 'amount', 'concept', 'dueDate', 'notaryName']
      },
      schedule: {
        enabled: true,
        cronExpression: '0 10 1 * *' // Primer día de cada mes a las 10:00
      }
    })

    // Workflow para incidencias del sistema
    this.workflows.set('incident_alert', {
      id: 'incident_alert',
      name: 'Alertas de Incidencias',
      description: 'Notifica al equipo técnico sobre incidencias del sistema',
      trigger: 'incident_created',
      channels: ['telegram', 'email'],
      conditions: {
        urgency: 'high'
      },
      template: {
        subject: '🚨 Incidencia del Sistema - {{severity}}',
        message: `🚨 *INCIDENCIA DETECTADA*

**Tipo:** {{incidentType}}
**Severidad:** {{severity}}
**Descripción:** {{description}}

**Detalles:**
- Usuario afectado: {{affectedUser}}
- Módulo: {{module}}
- Timestamp: {{timestamp}}

**Acciones requeridas:**
{{requiredActions}}

Por favor, revise inmediatamente.

Sistema de IA Notarial`,
        variables: ['incidentType', 'severity', 'description', 'affectedUser', 'module', 'timestamp', 'requiredActions']
      }
    })
  }

  async triggerWorkflow(trigger: WorkflowTrigger): Promise<WorkflowResult> {
    if (!this.isConfigured()) {
      return {
        success: false,
        error: 'n8n no está configurado'
      }
    }

    try {
      const workflow = this.workflows.get(trigger.workflowId)

      if (!workflow) {
        return {
          success: false,
          error: `Workflow ${trigger.workflowId} no encontrado`
        }
      }

      try {
        console.log(`Ejecutando workflow ${trigger.workflowId} con datos:`, trigger.data)

        // Real HTTP call to n8n webhook
        const response = await fetch(`${this.config!.webhookUrl}/webhook/${trigger.workflowId}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(this.config!.apiKey && { 'X-N8n-Api-Key': this.config!.apiKey })
          },
          body: JSON.stringify(trigger.data)
        })

        if (!response.ok) {
          throw new Error(`n8n webhook error: ${response.status} ${response.statusText}`)
        }

        const result = await response.json()
        const executionId = result.executionId || `exec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

        console.log(`Workflow ${trigger.workflowId} ejecutado exitosamente, ExecutionId: ${executionId}`)

        return {
          success: true,
          executionId,
          output: result
        }
      } catch (error) {
        console.error(`Error ejecutando workflow ${trigger.workflowId}:`, error)

        // Fallback: simular respuesta en caso de error
        const executionId = `exec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

        return {
          success: false,
          executionId,
          error: error instanceof Error ? error.message : 'Error desconocido en n8n',
          output: {
            workflowId: trigger.workflowId,
            status: 'failed',
            error: error instanceof Error ? error.message : 'Error desconocido'
          }
        }
      }

    } catch (error) {
      console.error('Error triggering n8n workflow:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Error desconocido'
      }
    }
  }

  async getWorkflows(): Promise<CommunicationWorkflow[]> {
    return Array.from(this.workflows.values())
  }

  async getWorkflow(workflowId: string): Promise<CommunicationWorkflow | null> {
    return this.workflows.get(workflowId) || null
  }

  async createWorkflow(workflow: Omit<CommunicationWorkflow, 'id'>): Promise<CommunicationWorkflow> {
    const id = `wf_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    const newWorkflow: CommunicationWorkflow = { ...workflow, id }

    this.workflows.set(id, newWorkflow)
    return newWorkflow
  }

  async updateWorkflow(id: string, updates: Partial<CommunicationWorkflow>): Promise<CommunicationWorkflow | null> {
    const existing = this.workflows.get(id)
    if (!existing) return null

    const updated = { ...existing, ...updates }
    this.workflows.set(id, updated)
    return updated
  }

  async deleteWorkflow(id: string): Promise<boolean> {
    return this.workflows.delete(id)
  }

  // Método para procesar eventos automáticos
  async processEvent(event: {
    type: 'document_ready' | 'appointment_due' | 'payment_overdue' | 'incident_created'
    data: Record<string, any>
  }): Promise<WorkflowResult[]> {
    const results: WorkflowResult[] = []

    // Encontrar workflows que coincidan con el tipo de evento
    for (const workflow of this.workflows.values()) {
      if (workflow.trigger === event.type) {
        // Verificar condiciones
        if (this.checkWorkflowConditions(workflow, event.data)) {
          const result = await this.triggerWorkflow({
            workflowId: workflow.id,
            event: event.type,
            data: event.data
          })
          results.push(result)
        }
      }
    }

    return results
  }

  private checkWorkflowConditions(workflow: CommunicationWorkflow, data: Record<string, any>): boolean {
    if (!workflow.conditions) return true

    const { conditions } = workflow

    if (conditions.urgency && data.urgency !== conditions.urgency) {
      return false
    }

    if (conditions.department && data.department !== conditions.department) {
      return false
    }

    if (conditions.clientType && data.clientType !== conditions.clientType) {
      return false
    }

    return true
  }

  // Método para renderizar templates con variables
  renderTemplate(template: string, variables: Record<string, any>): string {
    let rendered = template

    for (const [key, value] of Object.entries(variables)) {
      const regex = new RegExp(`{{${key}}}`, 'g')
      rendered = rendered.replace(regex, String(value))
    }

    return rendered
  }

  // Método para ejecutar workflows programados (sería llamado por un scheduler)
  async executeScheduledWorkflows(): Promise<WorkflowResult[]> {
    const results: WorkflowResult[] = []

    for (const workflow of this.workflows.values()) {
      if (workflow.schedule?.enabled) {
        // En producción, verificar si el cron expression coincide con la hora actual
        // Por ahora, simulamos ejecución aleatoria
        if (Math.random() < 0.1) { // 10% de probabilidad de ejecución
          const result = await this.triggerWorkflow({
            workflowId: workflow.id,
            event: 'scheduled',
            data: { scheduledExecution: true, timestamp: new Date().toISOString() }
          })
          results.push(result)
        }
      }
    }

    return results
  }

  private generateSignature(data: any): string {
    if (!this.config!.apiKey) return ''

    const payload = JSON.stringify(data)
    return crypto.createHmac('sha256', this.config!.apiKey).update(payload).digest('hex')
  }
}

export const n8nService = N8nService.getInstance()
