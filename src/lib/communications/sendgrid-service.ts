// Servicio de comunicaciones con SendGrid (emails)

export interface SendGridConfig {
  apiKey: string
  fromEmail: string
  fromName: string
}

export interface EmailMessage {
  to: string | string[]
  subject: string
  html: string
  text?: string
  cc?: string[]
  bcc?: string[]
  replyTo?: string
  attachments?: Array<{
    content: string
    filename: string
    type: string
    disposition: 'attachment' | 'inline'
  }>
  templateId?: string
  dynamicTemplateData?: Record<string, any>
  tracking?: {
    open?: boolean
    click?: boolean
  }
}

export class SendGridService {
  private static instance: SendGridService
  private config: SendGridConfig | null = null

  static getInstance(): SendGridService {
    if (!SendGridService.instance) {
      SendGridService.instance = new SendGridService()
    }
    return SendGridService.instance
  }

  configure(config: SendGridConfig): void {
    this.config = config
  }

  isConfigured(): boolean {
    return this.config !== null &&
           !!this.config.apiKey &&
           !!this.config.fromEmail
  }

  async sendEmail(email: EmailMessage): Promise<{
    success: boolean
    messageId?: string
    error?: string
  }> {
    if (!this.isConfigured()) {
      return {
        success: false,
        error: 'SendGrid no está configurado'
      }
    }

    try {
      // Simulación de envío de email
      console.log(`Email simulado a ${Array.isArray(email.to) ? email.to.join(', ') : email.to}`)
      console.log(`Asunto: ${email.subject}`)
      console.log(`Contenido: ${email.html.substring(0, 100)}...`)

      // En producción, usaríamos la API real de SendGrid
      // const sgMail = require('@sendgrid/mail')
      // sgMail.setApiKey(this.config!.apiKey)

      // const msg = {
      //   to: email.to,
      //   from: {
      //     email: this.config!.fromEmail,
      //     name: this.config!.fromName
      //   },
      //   subject: email.subject,
      //   html: email.html,
      //   text: email.text,
      //   cc: email.cc,
      //   bcc: email.bcc,
      //   replyTo: email.replyTo,
      //   attachments: email.attachments,
      //   templateId: email.templateId,
      //   dynamicTemplateData: email.dynamicTemplateData,
      //   trackingSettings: email.tracking ? {
      //     openTracking: { enable: email.tracking.open },
      //     clickTracking: { enable: email.tracking.click }
      //   } : undefined
      // }

      // const result = await sgMail.send(msg)

      return {
        success: true,
        messageId: `simulated_email_${Date.now()}`
      }
    } catch (error) {
      console.error('Error sending email:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Error desconocido'
      }
    }
  }

  async sendBulkEmails(emails: EmailMessage[]): Promise<{
    success: boolean
    results: Array<{
      email: string
      success: boolean
      messageId?: string
      error?: string
    }>
  }> {
    const results = []

    for (const email of emails) {
      const result = await this.sendEmail(email)
      results.push({
        email: Array.isArray(email.to) ? email.to.join(', ') : email.to,
        success: result.success,
        messageId: result.messageId,
        error: result.error
      })
    }

    return {
      success: results.every(r => r.success),
      results
    }
  }

  // Método para verificar el estado de entrega de un email
  async getEmailStatus(messageId: string): Promise<{
    status: 'delivered' | 'bounced' | 'opened' | 'clicked' | 'unknown'
    deliveredAt?: Date
    openedAt?: Date
    clickedAt?: Date
    error?: string
  }> {
    if (!this.isConfigured()) {
      return {
        status: 'unknown',
        error: 'SendGrid no está configurado'
      }
    }

    try {
      // Simulación de consulta de estado
      const statuses = ['delivered', 'opened', 'clicked']
      const randomStatus = statuses[Math.floor(Math.random() * statuses.length)]

      return {
        status: randomStatus as any,
        deliveredAt: new Date(),
        openedAt: randomStatus !== 'delivered' ? new Date() : undefined,
        clickedAt: randomStatus === 'clicked' ? new Date() : undefined
      }
    } catch (error) {
      return {
        status: 'unknown',
        error: error instanceof Error ? error.message : 'Error desconocido'
      }
    }
  }

  // Método para crear plantillas de email comunes para notaría
  createNotarialEmail(options: {
    type: 'document_ready' | 'appointment_reminder' | 'legal_notice' | 'payment_due'
    recipientName: string
    documentInfo?: {
      type: string
      protocol: string
      date: string
    }
    appointmentInfo?: {
      date: string
      time: string
      purpose: string
    }
    customContent?: string
  }): EmailMessage {
    const { type, recipientName } = options

    let subject = ''
    let html = ''

    switch (type) {
      case 'document_ready':
        subject = `Documento listo - Protocolo ${options.documentInfo?.protocol}`
        html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #2563eb;">Documento Listo para Recogida</h2>
            <p>Estimado/a ${recipientName},</p>
            <p>Le informamos que su documento está listo para ser recogido en nuestra notaría.</p>
            <div style="background-color: #f3f4f6; padding: 15px; border-radius: 5px; margin: 20px 0;">
              <strong>Tipo de documento:</strong> ${options.documentInfo?.type}<br>
              <strong>Número de protocolo:</strong> ${options.documentInfo?.protocol}<br>
              <strong>Fecha de preparación:</strong> ${options.documentInfo?.date}
            </div>
            <p><strong>Horario de recogida:</strong> Lunes a viernes de 9:00 a 14:00 horas</p>
            <p>Por favor, traiga este email y su DNI para recoger el documento.</p>
            <br>
            <p>Atentamente,<br>Notaría [Nombre]</p>
          </div>
        `
        break

      case 'appointment_reminder':
        subject = `Recordatorio de cita - ${options.appointmentInfo?.date}`
        html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #2563eb;">Recordatorio de Cita</h2>
            <p>Estimado/a ${recipientName},</p>
            <p>Le recordamos que tiene una cita programada en nuestra notaría.</p>
            <div style="background-color: #f3f4f6; padding: 15px; border-radius: 5px; margin: 20px 0;">
              <strong>Fecha:</strong> ${options.appointmentInfo?.date}<br>
              <strong>Hora:</strong> ${options.appointmentInfo?.time}<br>
              <strong>Motivo:</strong> ${options.appointmentInfo?.purpose}
            </div>
            <p>Le rogamos que llegue 10 minutos antes de la hora programada.</p>
            <p>En caso de no poder acudir, por favor avísenos con antelación.</p>
            <br>
            <p>Atentamente,<br>Notaría [Nombre]</p>
          </div>
        `
        break

      default:
        subject = 'Notificación de Notaría'
        html = `<p>Estimado/a ${recipientName},</p><p>${options.customContent || 'Tiene una notificación pendiente.'}</p>`
    }

    return {
      to: '', // Se debe especificar al usar
      subject,
      html,
      text: html.replace(/<[^>]*>/g, ''), // Versión texto plano
      tracking: {
        open: true,
        click: true
      }
    }
  }
}

export const sendGridService = SendGridService.getInstance()
