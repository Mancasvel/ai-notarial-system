// Servicio de comunicaciones con Twilio (voz y SMS)
import Twilio from 'twilio'

export interface TwilioConfig {
  accountSid: string
  authToken: string
  phoneNumber: string
}

export interface VoiceCall {
  to: string
  from?: string
  message: string
  ttsVoice?: 'alice' | 'man' | 'woman'
  language?: string
  callbackUrl?: string
}

export interface SMSMessage {
  to: string
  message: string
  from?: string
}

export class TwilioService {
  private static instance: TwilioService
  private config: TwilioConfig | null = null

  static getInstance(): TwilioService {
    if (!TwilioService.instance) {
      TwilioService.instance = new TwilioService()
    }
    return TwilioService.instance
  }

  configure(config: TwilioConfig): void {
    this.config = config
  }

  isConfigured(): boolean {
    return this.config !== null &&
           !!this.config.accountSid &&
           !!this.config.authToken &&
           !!this.config.phoneNumber
  }

  async makeVoiceCall(call: VoiceCall): Promise<{
    success: boolean
    callSid?: string
    error?: string
  }> {
    if (!this.isConfigured()) {
      return {
        success: false,
        error: 'Twilio no está configurado'
      }
    }

    try {
      const client = Twilio(this.config!.accountSid, this.config!.authToken)

      const twilioCall = await client.calls.create({
        to: call.to,
        from: call.from || this.config!.phoneNumber,
        twiml: this.generateTwiml(call.message, call.ttsVoice, call.language),
        statusCallback: call.callbackUrl
      })

      console.log(`Llamada de voz realizada a ${call.to}, CallSid: ${twilioCall.sid}`)

      return {
        success: true,
        callSid: twilioCall.sid
      }
    } catch (error) {
      console.error('Error making voice call:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Error desconocido'
      }
    }
  }

  async sendSMS(sms: SMSMessage): Promise<{
    success: boolean
    messageSid?: string
    error?: string
  }> {
    if (!this.isConfigured()) {
      return {
        success: false,
        error: 'Twilio no está configurado'
      }
    }

    try {
      const client = Twilio(this.config!.accountSid, this.config!.authToken)

      const message = await client.messages.create({
        to: sms.to,
        from: sms.from || this.config!.phoneNumber,
        body: sms.message
      })

      console.log(`SMS enviado a ${sms.to}, MessageSid: ${message.sid}`)

      return {
        success: true,
        messageSid: message.sid
      }
    } catch (error) {
      console.error('Error sending SMS:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Error desconocido'
      }
    }
  }

  private generateTwiml(message: string, voice: string = 'alice', language: string = 'es-ES'): string {
    // Generar TwiML para llamadas de voz
    return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="${voice}" language="${language}">
    ${message}
  </Say>
  <Hangup/>
</Response>`
  }

  async getCallStatus(callSid: string): Promise<{
    status: string
    duration?: number
    error?: string
  }> {
    if (!this.isConfigured()) {
      return {
        status: 'unknown',
        error: 'Twilio no está configurado'
      }
    }

    try {
      const client = Twilio(this.config!.accountSid, this.config!.authToken)

      const call = await client.calls(callSid).fetch()

      return {
        status: call.status,
        duration: call.duration ? parseInt(call.duration) : undefined
      }
    } catch (error) {
      console.error('Error getting call status:', error)
      return {
        status: 'error',
        error: error instanceof Error ? error.message : 'Error desconocido'
      }
    }
  }
}

export const twilioService = TwilioService.getInstance()
