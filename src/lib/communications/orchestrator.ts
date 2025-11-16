// Orquestador de comunicaciones multicanal

import { twilioService, type VoiceCall, type SMSMessage } from './twilio-service'
import { sendGridService, type EmailMessage } from './sendgrid-service'
import { telegramService, type TelegramMessage } from './telegram-service'
import { availabilityService } from '../availability-service'

export interface CommunicationChannel {
  type: 'email' | 'sms' | 'voice' | 'telegram'
  priority: number // 1 = más alta prioridad
  available: boolean
  cost: number // Costo relativo (1-10)
  speed: number // Velocidad de entrega (1-10, 10 = instantáneo)
  reliability: number // Fiabilidad (1-10)
}

export interface CommunicationRequest {
  recipientId: string
  recipientInfo: {
    name: string
    email?: string
    phone?: string
    telegramChatId?: string
    preferredChannel?: 'email' | 'sms' | 'voice' | 'telegram'
  }
  message: {
    subject?: string
    content: string
    type: 'notification' | 'reminder' | 'urgent' | 'confirmation' | 'information'
    attachments?: Array<{
      name: string
      content: string
      type: string
    }>
  }
  options: {
    urgency: 'low' | 'medium' | 'high' | 'critical'
    channels: ('email' | 'sms' | 'voice' | 'telegram')[] // Canales permitidos
    fallback: boolean // Si debe usar fallback automático
    tracking: boolean // Si debe hacer seguimiento
  }
}

export interface CommunicationResult {
  success: boolean
  channel: string
  messageId?: string
  error?: string
  deliveryTime?: Date
  fallbackUsed?: boolean
}

export class CommunicationOrchestrator {
  private static instance: CommunicationOrchestrator

  static getInstance(): CommunicationOrchestrator {
    if (!CommunicationOrchestrator.instance) {
      CommunicationOrchestrator.instance = new CommunicationOrchestrator()
    }
    return CommunicationOrchestrator.instance
  }

  private getAvailableChannels(): CommunicationChannel[] {
    return [
      {
        type: 'telegram' as const,
        priority: 1,
        available: telegramService.isConfigured(),
        cost: 1,
        speed: 10,
        reliability: 9
      },
      {
        type: 'sms' as const,
        priority: 2,
        available: twilioService.isConfigured(),
        cost: 3,
        speed: 8,
        reliability: 9
      },
      {
        type: 'voice' as const,
        priority: 3,
        available: twilioService.isConfigured(),
        cost: 8,
        speed: 9,
        reliability: 7
      },
      {
        type: 'email' as const,
        priority: 4,
        available: sendGridService.isConfigured(),
        cost: 1,
        speed: 6,
        reliability: 8
      }
    ].filter(channel => channel.available)
  }

  private selectBestChannel(
    request: CommunicationRequest,
    availableChannels: CommunicationChannel[]
  ): CommunicationChannel | null {
    const { urgency, channels: allowedChannels } = request.options

    // Filtrar por canales permitidos
    let candidates = availableChannels.filter(ch =>
      allowedChannels.includes(ch.type)
    )

    if (candidates.length === 0) {
      return null
    }

    // Si hay canal preferido del usuario, priorizarlo
    if (request.recipientInfo.preferredChannel) {
      const preferred = candidates.find(ch =>
        ch.type === request.recipientInfo.preferredChannel
      )
      if (preferred) {
        return preferred
      }
    }

    // Lógica de selección basada en urgencia
    switch (urgency) {
      case 'critical':
        // Para urgencias críticas: Telegram > SMS > Voz > Email
        return candidates.sort((a, b) => {
          if (a.type === 'telegram') return -1
          if (b.type === 'telegram') return 1
          if (a.type === 'sms') return -1
          if (b.type === 'sms') return 1
          if (a.type === 'voice') return -1
          if (b.type === 'voice') return 1
          return a.priority - b.priority
        })[0]

      case 'high':
        // Para alta urgencia: SMS > Telegram > Voz > Email
        return candidates.sort((a, b) => {
          if (a.type === 'sms') return -1
          if (b.type === 'sms') return 1
          if (a.type === 'telegram') return -1
          if (b.type === 'telegram') return 1
          if (a.type === 'voice') return -1
          if (b.type === 'voice') return 1
          return a.priority - b.priority
        })[0]

      case 'medium':
        // Para media urgencia: Email > Telegram > SMS > Voz
        return candidates.sort((a, b) => {
          if (a.type === 'email') return -1
          if (b.type === 'email') return 1
          if (a.type === 'telegram') return -1
          if (b.type === 'telegram') return 1
          return a.priority - b.priority
        })[0]

      case 'low':
      default:
        // Para baja urgencia: Email > Telegram > SMS
        return candidates.sort((a, b) => {
          if (a.type === 'email') return -1
          if (b.type === 'email') return 1
          return a.priority - b.priority
        })[0]
    }
  }

  async sendCommunication(request: CommunicationRequest): Promise<CommunicationResult> {
    const availableChannels = this.getAvailableChannels()

    if (availableChannels.length === 0) {
      return {
        success: false,
        channel: 'none',
        error: 'No hay canales de comunicación configurados'
      }
    }

    // Seleccionar el mejor canal
    const selectedChannel = this.selectBestChannel(request, availableChannels)

    if (!selectedChannel) {
      return {
        success: false,
        channel: 'none',
        error: 'No hay canales disponibles para los criterios especificados'
      }
    }

    // Verificar disponibilidad del destinatario
    const availability = await availabilityService.getCurrentAvailability(request.recipientId)

    // Si el destinatario no está disponible y es urgente, usar SMS o voz
    if (!availability.is_available &&
        (request.options.urgency === 'high' || request.options.urgency === 'critical') &&
        selectedChannel.type === 'email') {
      const urgentChannel = availableChannels.find(ch => ch.type === 'sms' || ch.type === 'voice')
      if (urgentChannel) {
        console.log(`Cambiando a canal urgente: ${urgentChannel.type}`)
      }
    }

    // Enviar por el canal seleccionado
    try {
      let result: any

      switch (selectedChannel.type) {
        case 'email':
          if (!request.recipientInfo.email) {
            throw new Error('Email no disponible para el destinatario')
          }
          result = await sendGridService.sendEmail({
            to: request.recipientInfo.email,
            subject: request.message.subject || 'Notificación de Notaría',
            html: request.message.content,
            text: request.message.content.replace(/<[^>]*>/g, '')
          })
          break

        case 'sms':
          if (!request.recipientInfo.phone) {
            throw new Error('Teléfono no disponible para el destinatario')
          }
          result = await twilioService.sendSMS({
            to: request.recipientInfo.phone,
            message: request.message.content.substring(0, 160) // Limitar longitud SMS
          })
          break

        case 'voice':
          if (!request.recipientInfo.phone) {
            throw new Error('Teléfono no disponible para el destinatario')
          }
          result = await twilioService.makeVoiceCall({
            to: request.recipientInfo.phone,
            message: request.message.content
          })
          break

        case 'telegram':
          if (!request.recipientInfo.telegramChatId) {
            throw new Error('Chat ID de Telegram no disponible para el destinatario')
          }
          result = await telegramService.sendMessage({
            chatId: request.recipientInfo.telegramChatId,
            text: request.message.content
          })
          break

        default:
          throw new Error('Tipo de canal no soportado')
      }

      if (result.success) {
        return {
          success: true,
          channel: selectedChannel.type,
          messageId: result.messageId,
          deliveryTime: new Date()
        }
      } else {
        throw new Error(result.error || 'Error desconocido en el envío')
      }

    } catch (error) {
      console.error(`Error sending ${selectedChannel.type}:`, error)

      // Intentar fallback si está habilitado
      if (request.options.fallback) {
        return await this.attemptFallback(request, selectedChannel.type, availableChannels)
      }

      return {
        success: false,
        channel: selectedChannel.type,
        error: error instanceof Error ? error.message : 'Error desconocido'
      }
    }
  }

  private async attemptFallback(
    request: CommunicationRequest,
    failedChannel: string,
    availableChannels: CommunicationChannel[]
  ): Promise<CommunicationResult> {
    // Intentar con el siguiente mejor canal disponible
    const fallbackChannels = availableChannels
      .filter(ch => ch.type !== failedChannel)
      .sort((a, b) => a.priority - b.priority)

    for (const channel of fallbackChannels) {
      try {
        const fallbackRequest = {
          ...request,
          options: {
            ...request.options,
            channels: [channel.type],
            fallback: false // Evitar recursión infinita
          }
        }

        const result = await this.sendCommunication(fallbackRequest)

        if (result.success) {
          return {
            ...result,
            fallbackUsed: true
          }
        }
      } catch (error) {
        console.log(`Fallback ${channel.type} también falló:`, error)
      }
    }

    return {
      success: false,
      channel: failedChannel,
      error: 'Todos los canales de comunicación fallaron',
      fallbackUsed: true
    }
  }

  // Método para campañas masivas
  async sendBulkCommunication(requests: CommunicationRequest[]): Promise<{
    total: number
    successful: number
    failed: number
    results: CommunicationResult[]
  }> {
    const results: CommunicationResult[] = []

    for (const request of requests) {
      const result = await this.sendCommunication(request)
      results.push(result)
    }

    const successful = results.filter(r => r.success).length
    const failed = results.length - successful

    return {
      total: results.length,
      successful,
      failed,
      results
    }
  }

  // Método para notificaciones de documentos listos
  async notifyDocumentReady(options: {
    clientId: string
    clientInfo: {
      name: string
      email?: string
      phone?: string
      telegramChatId?: string
      preferredChannel?: 'email' | 'sms' | 'voice' | 'telegram'
    }
    documentInfo: {
      type: string
      protocol: string
      preparedDate: string
    }
    urgency?: 'low' | 'medium' | 'high'
  }): Promise<CommunicationResult> {
    const { clientId, clientInfo, documentInfo, urgency = 'medium' } = options

    const message = {
      subject: `Documento listo - Protocolo ${documentInfo.protocol}`,
      content: `Estimado/a ${clientInfo.name},

Su ${documentInfo.type} con número de protocolo ${documentInfo.protocol} está listo para recoger.

Fecha de preparación: ${documentInfo.preparedDate}
Horario de recogida: Lunes a viernes de 9:00 a 14:00 horas

Por favor, traiga este mensaje y su DNI para recoger el documento.

Atentamente,
Notaría [Nombre]`,
      type: 'notification' as const
    }

    return await this.sendCommunication({
      recipientId: clientId,
      recipientInfo: clientInfo,
      message,
      options: {
        urgency,
        channels: ['email', 'telegram', 'sms'],
        fallback: true,
        tracking: true
      }
    })
  }

  // Método para recordatorios de citas
  async sendAppointmentReminder(options: {
    clientId: string
    clientInfo: {
      name: string
      email?: string
      phone?: string
      telegramChatId?: string
      preferredChannel?: 'email' | 'sms' | 'voice' | 'telegram'
    }
    appointmentInfo: {
      date: string
      time: string
      purpose: string
    }
    daysBefore: number // Días antes de la cita
  }): Promise<CommunicationResult> {
    const { clientId, clientInfo, appointmentInfo, daysBefore } = options

    const urgency = daysBefore <= 1 ? 'high' : 'medium'

    const message = {
      subject: `Recordatorio de cita - ${appointmentInfo.date}`,
      content: `Estimado/a ${clientInfo.name},

Le recordamos que tiene una cita programada en nuestra notaría:

Fecha: ${appointmentInfo.date}
Hora: ${appointmentInfo.time}
Motivo: ${appointmentInfo.purpose}

Le rogamos que llegue 10 minutos antes de la hora programada.

En caso de no poder acudir, por favor avísenos con antelación.

Atentamente,
Notaría [Nombre]`,
      type: 'reminder' as const
    }

    return await this.sendCommunication({
      recipientId: clientId,
      recipientInfo: clientInfo,
      message,
      options: {
        urgency,
        channels: ['telegram', 'sms', 'email', 'voice'],
        fallback: true,
        tracking: true
      }
    })
  }
}

export const communicationOrchestrator = CommunicationOrchestrator.getInstance()
