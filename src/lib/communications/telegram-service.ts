// Servicio de comunicaciones con Telegram Bot API
import TelegramBot from 'node-telegram-bot-api'

export interface TelegramConfig {
  botToken: string
  webhookUrl?: string
}

export interface TelegramMessage {
  chatId: string | number
  text: string
  parseMode?: 'Markdown' | 'HTML'
  replyMarkup?: any // InlineKeyboardMarkup or ReplyKeyboardMarkup
  disableNotification?: boolean
}

export interface TelegramUser {
  id: number
  first_name?: string
  last_name?: string
  username?: string
  phone_number?: string
}

export class TelegramService {
  private static instance: TelegramService
  private config: TelegramConfig | null = null
  private bot: TelegramBot | null = null
  private botInfo: any = null

  static getInstance(): TelegramService {
    if (!TelegramService.instance) {
      TelegramService.instance = new TelegramService()
    }
    return TelegramService.instance
  }

  configure(config: TelegramConfig): void {
    this.config = config
    // Initialize bot with polling (for development) or webhook (for production)
    if (this.config.webhookUrl) {
      this.bot = new TelegramBot(config.botToken, { webHook: { port: 443 } })
      this.bot.setWebHook(`${config.webhookUrl}/telegram/webhook`)
    } else {
      this.bot = new TelegramBot(config.botToken, { polling: true })
    }
  }

  isConfigured(): boolean {
    return this.config !== null && !!this.config.botToken
  }

  async sendMessage(message: TelegramMessage): Promise<{
    success: boolean
    messageId?: number
    error?: string
  }> {
    if (!this.isConfigured() || !this.bot) {
      return {
        success: false,
        error: 'Telegram Bot no está configurado'
      }
    }

    try {
      const sentMessage = await this.bot.sendMessage(
        message.chatId,
        message.text,
        {
          parse_mode: message.parseMode,
          reply_markup: message.replyMarkup,
          disable_notification: message.disableNotification
        }
      )

      console.log(`Mensaje Telegram enviado a chat ${message.chatId}, MessageId: ${sentMessage.message_id}`)

      return {
        success: true,
        messageId: sentMessage.message_id
      }
    } catch (error) {
      console.error('Error sending Telegram message:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Error desconocido'
      }
    }
  }

  async sendBulkMessages(messages: TelegramMessage[]): Promise<{
    success: boolean
    results: Array<{
      chatId: string | number
      success: boolean
      messageId?: number
      error?: string
    }>
  }> {
    const results = []

    for (const message of messages) {
      const result = await this.sendMessage(message)
      results.push({
        chatId: message.chatId,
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

  // Método para crear mensajes con botones interactivos
  createInteractiveMessage(options: {
    chatId: string | number
    title: string
    buttons: Array<{
      text: string
      callbackData: string
    }>
    footerText?: string
  }): TelegramMessage {
    const keyboard = {
      inline_keyboard: [options.buttons.map(btn => ({
        text: btn.text,
        callback_data: btn.callbackData
      }))]
    }

    let text = `*${options.title}*\n\n`

    if (options.footerText) {
      text += options.footerText
    }

    return {
      chatId: options.chatId,
      text,
      parseMode: 'Markdown',
      replyMarkup: keyboard
    }
  }

  // Método para mensajes de notificación de documentos
  createDocumentNotification(options: {
    chatId: string | number
    clientName: string
    documentType: string
    protocolNumber: string
    readyDate: string
  }): TelegramMessage {
    const { chatId, clientName, documentType, protocolNumber, readyDate } = options

    const text = `📄 *Documento Listo*

Hola ${clientName},

Su *${documentType}* con número de protocolo *${protocolNumber}* está listo para recoger.

📅 *Fecha de preparación:* ${readyDate}
🏢 *Horario de recogida:* Lunes a viernes, 9:00-14:00

Por favor, traiga este mensaje y su DNI.

¿Necesita más información?`

    const buttons = [
      { text: '✅ Confirmar recibido', callbackData: `confirm_${protocolNumber}` },
      { text: '📞 Llamar a notaría', callbackData: 'call_office' },
      { text: '❓ Más información', callbackData: 'more_info' }
    ]

    return this.createInteractiveMessage({
      chatId,
      title: 'Documento Listo',
      buttons,
      footerText: text
    })
  }

  // Método para mensajes de citas
  createAppointmentReminder(options: {
    chatId: string | number
    clientName: string
    appointmentDate: string
    appointmentTime: string
    purpose: string
  }): TelegramMessage {
    const { chatId, clientName, appointmentDate, appointmentTime, purpose } = options

    const text = `📅 *Recordatorio de Cita*

Hola ${clientName},

Le recordamos su cita en la notaría:

📅 *Fecha:* ${appointmentDate}
⏰ *Hora:* ${appointmentTime}
📝 *Motivo:* ${purpose}

Por favor, llegue 10 minutos antes.

¿Necesita reagendar?`

    const buttons = [
      { text: '✅ Confirmar asistencia', callbackData: 'confirm_appointment' },
      { text: '🔄 Reagendar cita', callbackData: 'reschedule' },
      { text: '❌ Cancelar cita', callbackData: 'cancel_appointment' }
    ]

    return this.createInteractiveMessage({
      chatId,
      title: 'Recordatorio de Cita',
      buttons,
      footerText: text
    })
  }

  // Método para verificar si un usuario está registrado en el bot
  async isUserRegistered(chatId: string | number): Promise<boolean> {
    if (!this.isConfigured()) {
      return false
    }

    try {
      // Simulación de verificación
      // En producción, consultaríamos la base de datos de usuarios registrados
      return Math.random() > 0.3 // 70% de probabilidad de estar registrado
    } catch (error) {
      console.error('Error checking user registration:', error)
      return false
    }
  }

  // Método para obtener información del bot
  async getBotInfo(): Promise<{
    id: number
    username: string
    first_name: string
    can_read_all_group_messages?: boolean
  } | null> {
    if (!this.isConfigured() || !this.bot) {
      return null
    }

    if (this.botInfo) {
      return this.botInfo
    }

    try {
      const botInfo = await this.bot.getMe()
      this.botInfo = {
        id: botInfo.id,
        username: botInfo.username,
        first_name: botInfo.first_name,
        can_read_all_group_messages: false // Not available in standard bot info
      }

      console.log(`Bot info retrieved: ${this.botInfo.first_name} (@${this.botInfo.username})`)

      return this.botInfo
    } catch (error) {
      console.error('Error getting bot info:', error)
      return null
    }
  }

  // Método para configurar webhook
  async setWebhook(url: string): Promise<{
    success: boolean
    error?: string
  }> {
    if (!this.isConfigured() || !this.bot) {
      return {
        success: false,
        error: 'Telegram Bot no está configurado'
      }
    }

    try {
      await this.bot.setWebHook(url)
      console.log(`Webhook configurado: ${url}`)

      return { success: true }
    } catch (error) {
      console.error('Error setting webhook:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Error desconocido'
      }
    }
  }
}

export const telegramService = TelegramService.getInstance()
