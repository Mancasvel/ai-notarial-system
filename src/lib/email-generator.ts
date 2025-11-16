import { llmService } from './llm'
import { knowledgeBaseService } from './knowledge-base-service'

export interface EmailContext {
  type: 'client_response' | 'legal_notice' | 'meeting_request' | 'document_request' | 'payment_reminder' | 'general'
  recipient: {
    name: string
    company?: string
    relationship: 'client' | 'colleague' | 'supplier' | 'authority' | 'other'
    language: 'es' | 'en' | 'ca'
  }
  sender: {
    name: string
    role: string
    department: string
  }
  subject?: {
    protocol?: string
    documentType?: string
    deadline?: Date
    amount?: number
  }
  tone: 'formal' | 'professional' | 'friendly' | 'urgent'
  keyPoints: string[]
  attachments?: Array<{
    name: string
    type: string
    size: number
    description?: string
  }>
}

export interface GeneratedEmail {
  subject: string
  greeting: string
  body: string
  closing: string
  fullText: string
  html: string
  suggestions: string[]
  attachments: Array<{
    name: string
    analysis: string
    recommended: boolean
  }>
}

export interface EmailTemplate {
  id: string
  name: string
  category: string
  description: string
  context: Partial<EmailContext>
  template: string
  variables: string[]
}

export class EmailGeneratorService {
  private static instance: EmailGeneratorService
  private templates: Map<string, EmailTemplate> = new Map()

  static getInstance(): EmailGeneratorService {
    if (!EmailGeneratorService.instance) {
      EmailGeneratorService.instance = new EmailGeneratorService()
    }
    return EmailGeneratorService.instance
  }

  private constructor() {
    this.initializeTemplates()
  }

  private initializeTemplates(): void {
    // Plantillas predefinidas para notaría
    const templates: EmailTemplate[] = [
      {
        id: 'document_ready',
        name: 'Documento Listo',
        category: 'client_communication',
        description: 'Notificación de documento preparado para recoger',
        context: {
          type: 'client_response',
          tone: 'professional',
          recipient: { name: '', relationship: 'client', language: 'es' },
          sender: { name: '', role: '', department: '' },
          keyPoints: []
        },
        template: `Asunto: Documento listo - Protocolo {{protocol}}

Estimado/a {{recipientName}},

Le informamos que el documento solicitado está preparado y disponible para su recogida.

📄 Tipo de documento: {{documentType}}
🔢 Número de protocolo: {{protocol}}
📅 Fecha de preparación: {{preparedDate}}
🏢 Horario de recogida: De lunes a viernes, de 9:00 a 14:00 horas

Para recoger el documento, deberá presentar:
- Este email de confirmación
- DNI/NIE/Pasaporte del titular
- En caso de representación, poder notarial correspondiente

Si necesita reprogramar la recogida o tiene alguna consulta, no dude en contactar con nosotros.

Atentamente,
{{senderName}}
{{senderRole}}
{{senderDepartment}}
Notaría [Nombre]
Tel: {{phone}}
Email: {{email}}`,
        variables: ['recipientName', 'protocol', 'documentType', 'preparedDate', 'senderName', 'senderRole', 'senderDepartment', 'phone', 'email']
      },
      {
        id: 'appointment_confirmation',
        name: 'Confirmación de Cita',
        category: 'client_communication',
        description: 'Confirmación de cita programada',
        context: {
          type: 'meeting_request',
          tone: 'professional',
          recipient: { name: '', relationship: 'client', language: 'es' },
          sender: { name: '', role: '', department: '' },
          keyPoints: []
        },
        template: `Asunto: Confirmación de cita - {{appointmentDate}}

Estimado/a {{recipientName}},

Le confirmamos que tiene una cita programada en nuestra notaría:

📅 Fecha: {{appointmentDate}}
⏰ Hora: {{appointmentTime}}
📝 Motivo: {{purpose}}
👤 Notario: {{notaryName}}

📍 Dirección: {{officeAddress}}
🚗 Aparcamiento: Disponible en {{parkingInfo}}

Le rogamos que llegue 10 minutos antes de la hora programada.

Documentación necesaria:
{{requiredDocuments}}

En caso de no poder acudir, le agradeceríamos nos lo comunicara con al menos 24 horas de antelación.

Atentamente,
{{senderName}}
{{senderRole}}
Notaría [Nombre]
Tel: {{phone}}
Email: {{email}}`,
        variables: ['recipientName', 'appointmentDate', 'appointmentTime', 'purpose', 'notaryName', 'officeAddress', 'parkingInfo', 'requiredDocuments', 'senderName', 'senderRole', 'phone', 'email']
      },
      {
        id: 'payment_reminder',
        name: 'Recordatorio de Pago',
        category: 'billing',
        description: 'Recordatorio de pago pendiente',
        context: {
          type: 'payment_reminder',
          tone: 'formal',
          recipient: { name: '', relationship: 'client', language: 'es' },
          sender: { name: '', role: '', department: '' },
          keyPoints: []
        },
        template: `Asunto: Recordatorio de pago pendiente - Protocolo {{protocol}}

Estimado/a {{recipientName}},

Le recordamos que tiene pendiente el pago correspondiente a los servicios notariales prestados.

💰 Importe pendiente: {{amount}}€
📄 Concepto: {{concept}}
🔢 Protocolo: {{protocol}}
📅 Fecha límite: {{dueDate}}

Formas de pago aceptadas:
- Transferencia bancaria a la cuenta {{bankAccount}}
- Tarjeta de crédito/débito en nuestras oficinas
- Efectivo en nuestras oficinas

Una vez realizado el pago, le agradeceríamos nos remitiera el justificante correspondiente.

Para cualquier consulta sobre este pago, puede contactar con nosotros.

Atentamente,
{{senderName}}
{{senderDepartment}}
Notaría [Nombre]
Tel: {{phone}}
Email: {{email}}`,
        variables: ['recipientName', 'amount', 'concept', 'protocol', 'dueDate', 'bankAccount', 'senderName', 'senderDepartment', 'phone', 'email']
      },
      {
        id: 'legal_notice',
        name: 'Notificación Legal',
        category: 'legal',
        description: 'Notificación legal formal',
        context: {
          type: 'legal_notice',
          tone: 'formal',
          recipient: { name: '', relationship: 'client', language: 'es' },
          sender: { name: '', role: '', department: '' },
          keyPoints: []
        },
        template: `Asunto: Notificación legal - {{reference}}

Estimado/a {{recipientName}},

Por la presente, y en mi condición de Notario/a de [Ciudad], titular de la Notaría [Nombre], con residencia profesional en [Dirección],

HAGO CONSTAR:

Que en fecha {{date}}, se ha procedido a {{legalAction}}.

Referencia: {{reference}}
Protocolo: {{protocol}}

De conformidad con lo dispuesto en la legislación vigente, se notifica:

{{legalContent}}

Esta notificación se efectúa conforme a lo previsto en los artículos 168 y siguientes de la Ley del Notariado.

Para cualquier aclaración, puede contactar con esta Notaría.

Atentamente,

{{senderName}}
Notario/a
Notaría [Nombre]
[Dirección completa]
Tel: {{phone}}
Email: {{email}}

En [Ciudad], a {{date}}`,
        variables: ['recipientName', 'reference', 'date', 'legalAction', 'protocol', 'legalContent', 'senderName', 'phone', 'email']
      }
    ]

    templates.forEach(template => {
      this.templates.set(template.id, template)
    })
  }

  async generateEmail(context: EmailContext): Promise<GeneratedEmail> {
    try {
      // Buscar información relevante en la base de conocimiento
      const relevantInfo = await this.getRelevantContextInfo(context)

      // Generar email con IA
      const emailPrompt = this.buildEmailPrompt(context, relevantInfo)

      const aiResponse = await llmService.generateResponse([
        { role: 'system', content: 'Eres un asistente especializado en redacción de correos electrónicos profesionales para notaría. Genera correos formales, precisos y adaptados al contexto español.' },
        { role: 'user', content: emailPrompt }
      ], {
        provider: 'anthropic',
        model: 'claude-3-sonnet-20240229',
        temperature: 0.7,
        maxTokens: 2000
      })

      const generatedEmail = this.parseAIResponse(aiResponse, context)

      // Analizar adjuntos si existen
      const attachmentAnalysis = await this.analyzeAttachments(context.attachments || [])

      return {
        ...generatedEmail,
        attachments: attachmentAnalysis
      }

    } catch (error) {
      console.error('Error generating email:', error)
      throw new Error(`Error al generar email: ${error instanceof Error ? error.message : 'Error desconocido'}`)
    }
  }

  async getTemplates(category?: string): Promise<EmailTemplate[]> {
    const allTemplates = Array.from(this.templates.values())
    return category ? allTemplates.filter(t => t.category === category) : allTemplates
  }

  async getTemplate(templateId: string): Promise<EmailTemplate | null> {
    return this.templates.get(templateId) || null
  }

  async createTemplate(template: Omit<EmailTemplate, 'id'>): Promise<EmailTemplate> {
    const id = `template_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    const newTemplate: EmailTemplate = { ...template, id }

    this.templates.set(id, newTemplate)
    return newTemplate
  }

  private async getRelevantContextInfo(context: EmailContext): Promise<string[]> {
    const relevantInfo: string[] = []

    try {
      // Buscar información relevante basada en el tipo de email
      let searchQuery = ''

      switch (context.type) {
        case 'document_request':
          searchQuery = 'procedimiento solicitud documentos'
          break
        case 'legal_notice':
          searchQuery = 'requisitos notificaciones legales'
          break
        case 'payment_reminder':
          searchQuery = 'procedimiento cobro honorarios'
          break
        case 'meeting_request':
          searchQuery = 'protocolo citas notariales'
          break
        default:
          searchQuery = 'comunicaciones notariales'
      }

      const searchResults = await knowledgeBaseService.searchDocuments(searchQuery, {
        limit: 3,
        includeContent: false
      })

      searchResults.forEach(result => {
        result.matched_chunks.slice(0, 2).forEach(chunk => {
          relevantInfo.push(chunk.text.substring(0, 200))
        })
      })

    } catch (error) {
      console.warn('Error getting relevant context info:', error)
    }

    return relevantInfo
  }

  private buildEmailPrompt(context: EmailContext, relevantInfo: string[]): string {
    const toneDescriptions = {
      formal: 'extremadamente formal y protocolario',
      professional: 'profesional y cortés',
      friendly: 'amigable pero profesional',
      urgent: 'urgente y directo'
    }

    let prompt = `Genera un email profesional para notaría con las siguientes características:

CONTEXTO:
- Tipo: ${context.type}
- Destinatario: ${context.recipient.name} (${context.recipient.relationship})
- Relación: ${context.recipient.relationship}
- Idioma: ${context.recipient.language}
- Tono: ${toneDescriptions[context.tone]}
- Remitente: ${context.sender.name}, ${context.sender.role} (${context.sender.department})

PUNTOS CLAVE A INCLUIR:
${context.keyPoints.map(point => `- ${point}`).join('\n')}

`

    if (context.subject) {
      prompt += `
ASUNTO ESPECÍFICO:
${JSON.stringify(context.subject, null, 2)}
`
    }

    if (relevantInfo.length > 0) {
      prompt += `
INFORMACIÓN RELEVANTE DE LA BASE DE CONOCIMIENTO:
${relevantInfo.map(info => `- ${info}`).join('\n')}

`
    }

    if (context.attachments && context.attachments.length > 0) {
      prompt += `
ADJUNTOS:
${context.attachments.map(att => `- ${att.name} (${att.type})`).join('\n')}

`
    }

    prompt += `
FORMATO DE RESPUESTA (JSON válido):
{
  "subject": "línea de asunto concisa",
  "greeting": "saludo apropiado",
  "body": "cuerpo del email completo",
  "closing": "despedida formal",
  "suggestions": ["sugerencia1", "sugerencia2"]
}

El email debe ser en español, formal, preciso y adaptado al contexto notarial español.`

    return prompt
  }

  private parseAIResponse(aiResponse: string, context: EmailContext): Omit<GeneratedEmail, 'attachments'> {
    try {
      // Limpiar respuesta y parsear JSON
      const cleanResponse = aiResponse.trim()
        .replace(/```json\s*/g, '')
        .replace(/```\s*/g, '')
        .replace(/^[\s\S]*?(\{)/, '$1')
        .replace(/\}[\s\S]*?$/, '}')

      const parsed = JSON.parse(cleanResponse)

      const greeting = parsed.greeting || this.generateGreeting(context)
      const body = parsed.body || ''
      const closing = parsed.closing || this.generateClosing(context)
      const subject = parsed.subject || this.generateSubject(context)

      const fullText = `${greeting}\n\n${body}\n\n${closing}`
      const html = this.convertToHtml(fullText)

      return {
        subject,
        greeting,
        body,
        closing,
        fullText,
        html,
        suggestions: parsed.suggestions || []
      }

    } catch (error) {
      console.error('Error parsing AI response:', error)
      // Fallback a generación básica
      return this.generateBasicEmail(context)
    }
  }

  private generateGreeting(context: EmailContext): string {
    const timeOfDay = new Date().getHours()
    const timeGreeting = timeOfDay < 12 ? 'Buenos días' :
                        timeOfDay < 18 ? 'Buenas tardes' : 'Buenas noches'

    return `${timeGreeting}, ${context.recipient.name}:`
  }

  private generateClosing(context: EmailContext): string {
    return `Atentamente,

${context.sender.name}
${context.sender.role}
${context.sender.department}
Notaría [Nombre]`
  }

  private generateSubject(context: EmailContext): string {
    switch (context.type) {
      case 'document_request':
        return 'Solicitud de información sobre documentos'
      case 'legal_notice':
        return 'Notificación legal importante'
      case 'meeting_request':
        return 'Solicitud de cita notarial'
      case 'payment_reminder':
        return 'Recordatorio de pago pendiente'
      default:
        return 'Comunicación de Notaría'
    }
  }

  private generateBasicEmail(context: EmailContext): Omit<GeneratedEmail, 'attachments'> {
    const greeting = this.generateGreeting(context)
    const closing = this.generateClosing(context)
    const subject = this.generateSubject(context)

    const body = context.keyPoints.length > 0
      ? context.keyPoints.map(point => `• ${point}`).join('\n')
      : 'Le escribo para comunicarle información importante sobre sus trámites notariales.'

    const fullText = `${greeting}\n\n${body}\n\n${closing}`
    const html = this.convertToHtml(fullText)

    return {
      subject,
      greeting,
      body,
      closing,
      fullText,
      html,
      suggestions: ['Revise la información proporcionada', 'Contacte con nosotros si tiene dudas']
    }
  }

  private convertToHtml(text: string): string {
    return text
      .replace(/\n\n/g, '</p><p>')
      .replace(/\n/g, '<br>')
      .replace(/^/, '<p>')
      .replace(/$/, '</p>')
  }

  private async analyzeAttachments(attachments: Array<{
    name: string
    type: string
    size: number
    description?: string
  }>): Promise<Array<{
    name: string
    analysis: string
    recommended: boolean
  }>> {
    if (attachments.length === 0) return []

    return attachments.map(attachment => {
      let analysis = ''
      let recommended = true

      // Análisis básico por tipo de archivo
      if (attachment.type.includes('pdf')) {
        analysis = 'Documento PDF válido para notaría. Asegúrese de que esté firmado digitalmente si es necesario.'
      } else if (attachment.type.includes('docx') || attachment.type.includes('doc')) {
        analysis = 'Documento Word. Recomendable convertir a PDF para preservar formato.'
        recommended = false
      } else if (attachment.type.includes('image')) {
        analysis = 'Archivo de imagen. Verifique que tenga suficiente resolución para lectura.'
      } else if (attachment.size > 10 * 1024 * 1024) { // 10MB
        analysis = 'Archivo muy grande. Considere comprimir o dividir en varios archivos.'
        recommended = false
      } else {
        analysis = 'Tipo de archivo aceptado.'
      }

      if (attachment.description) {
        analysis += ` Descripción: ${attachment.description}`
      }

      return {
        name: attachment.name,
        analysis,
        recommended
      }
    })
  }

  // Método para usar una plantilla existente
  async generateFromTemplate(
    templateId: string,
    variables: Record<string, any>
  ): Promise<GeneratedEmail> {
    const template = this.templates.get(templateId)
    if (!template) {
      throw new Error(`Template ${templateId} not found`)
    }

    let content = template.template

    // Reemplazar variables
    for (const [key, value] of Object.entries(variables)) {
      const regex = new RegExp(`{{${key}}}`, 'g')
      content = content.replace(regex, String(value))
    }

    const subjectMatch = content.match(/Asunto:\s*(.+?)\n/)
    const subject = subjectMatch ? subjectMatch[1] : 'Comunicación de Notaría'

    const body = content.replace(/Asunto:.*\n/, '').trim()
    const html = this.convertToHtml(body)

    return {
      subject,
      greeting: '',
      body,
      closing: '',
      fullText: body,
      html,
      suggestions: ['Personalice el contenido según sea necesario', 'Verifique los datos del destinatario'],
      attachments: []
    }
  }
}

export const emailGeneratorService = EmailGeneratorService.getInstance()
