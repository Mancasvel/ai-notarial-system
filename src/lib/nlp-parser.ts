import { llmService } from './llm'

export interface ParsedTimeExpression {
  type: 'absolute' | 'relative' | 'range' | 'recurring'
  startDate?: Date
  endDate?: Date
  startTime?: string // HH:MM format
  endTime?: string
  duration?: number // minutes
  recurrence?: 'daily' | 'weekly' | 'monthly'
  reason?: string
  confidence: number // 0-1
}

export interface AvailabilityUpdate {
  userId: string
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
  parsedExpression: ParsedTimeExpression
}

export class NLPTimeParser {
  private static instance: NLPTimeParser

  static getInstance(): NLPTimeParser {
    if (!NLPTimeParser.instance) {
      NLPTimeParser.instance = new NLPTimeParser()
    }
    return NLPTimeParser.instance
  }

  async parseTimeExpression(text: string): Promise<ParsedTimeExpression> {
    try {
      // Usar LLM para parsear expresiones temporales complejas
      const prompt = `Analiza la siguiente expresión temporal en español y extrae la información de tiempo de manera estructurada.

Expresión: "${text}"

Devuelve SOLO un objeto JSON con esta estructura exacta:
{
  "type": "absolute" | "relative" | "range" | "recurring",
  "startDate": "YYYY-MM-DD" (opcional),
  "endDate": "YYYY-MM-DD" (opcional),
  "startTime": "HH:MM" (opcional),
  "endTime": "HH:MM" (opcional),
  "duration": número en minutos (opcional),
  "recurrence": "daily" | "weekly" | "monthly" (opcional),
  "reason": "motivo de la ausencia" (opcional),
  "confidence": 0.0 a 1.0
}

Ejemplos:
- "Mañana tengo cita médica de 11:00 a 13:00" → {"type": "absolute", "startDate": "2025-11-17", "startTime": "11:00", "endTime": "13:00", "reason": "cita médica", "confidence": 0.95}
- "Esta tarde no estoy disponible" → {"type": "relative", "startTime": "15:00", "endTime": "18:00", "confidence": 0.8}
- "Todos los lunes trabajo desde casa" → {"type": "recurring", "recurrence": "weekly", "reason": "trabajo desde casa", "confidence": 0.9}

Si no puedes parsear la expresión, devuelve: {"type": "absolute", "confidence": 0.0}`

      const response = await llmService.generateResponse([
        { role: 'system', content: 'Eres un experto en análisis de expresiones temporales. Devuelve solo JSON válido.' },
        { role: 'user', content: prompt }
      ], {
        provider: 'anthropic',
        model: 'claude-3-sonnet-20240229',
        temperature: 0.1
      })

      // Limpiar respuesta y parsear JSON
      const cleanResponse = response.trim()
        .replace(/```json\s*/g, '')
        .replace(/```\s*/g, '')
        .replace(/^[\s\S]*?(\{)/, '$1')
        .replace(/\}[\s\S]*?$/, '}')

      const parsed = JSON.parse(cleanResponse)

      // Validar y normalizar
      return this.validateAndNormalize(parsed)

    } catch (error) {
      console.error('Error parsing time expression:', error)
      return {
        type: 'absolute',
        confidence: 0.0
      }
    }
  }

  private validateAndNormalize(parsed: any): ParsedTimeExpression {
    const result: ParsedTimeExpression = {
      type: parsed.type || 'absolute',
      confidence: Math.max(0, Math.min(1, parsed.confidence || 0))
    }

    // Normalizar fechas
    if (parsed.startDate) {
      result.startDate = new Date(parsed.startDate + 'T00:00:00')
    }

    if (parsed.endDate) {
      result.endDate = new Date(parsed.endDate + 'T23:59:59')
    }

    // Si es relative, calcular fecha real
    if (result.type === 'relative' && !result.startDate) {
      const now = new Date()
      if (parsed.relativeDays) {
        result.startDate = new Date(now.getTime() + parsed.relativeDays * 24 * 60 * 60 * 1000)
      }
    }

    // Normalizar tiempos
    if (parsed.startTime) {
      result.startTime = this.normalizeTime(parsed.startTime)
    }

    if (parsed.endTime) {
      result.endTime = this.normalizeTime(parsed.endTime)
    }

    // Calcular duración si no está especificada
    if (result.startTime && result.endTime && !result.duration) {
      result.duration = this.calculateDuration(result.startTime, result.endTime)
    }

    if (parsed.reason) {
      result.reason = parsed.reason
    }

    if (parsed.recurrence) {
      result.recurrence = parsed.recurrence
    }

    return result
  }

  private normalizeTime(timeStr: string): string {
    // Normalizar diferentes formatos de hora a HH:MM
    const clean = timeStr.replace(/\s/g, '').toLowerCase()

    // Formatos comunes
    const patterns = [
      /^(\d{1,2}):(\d{2})$/, // 14:30
      /^(\d{1,2}):(\d{2})\s*(am|pm)$/i, // 2:30 pm
      /^(\d{1,2})\s*(am|pm)$/i, // 2 pm
      /^(\d{1,2})(\d{2})$/, // 1430
    ]

    for (const pattern of patterns) {
      const match = clean.match(pattern)
      if (match) {
        let hours = parseInt(match[1])
        const minutes = match[2] ? parseInt(match[2]) : 0
        const ampm = match[3]

        if (ampm) {
          if (ampm.toLowerCase() === 'pm' && hours !== 12) {
            hours += 12
          } else if (ampm.toLowerCase() === 'am' && hours === 12) {
            hours = 0
          }
        }

        return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`
      }
    }

    return timeStr // Devolver original si no se puede parsear
  }

  private calculateDuration(startTime: string, endTime: string): number {
    const [startH, startM] = startTime.split(':').map(Number)
    const [endH, endM] = endTime.split(':').map(Number)

    const startMinutes = startH * 60 + startM
    const endMinutes = endH * 60 + endM

    return Math.max(0, endMinutes - startMinutes)
  }

  // Método para detectar si una oración contiene información temporal
  hasTimeExpression(text: string): boolean {
    const timeKeywords = [
      'mañana', 'tarde', 'noche', 'mediodía',
      'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo',
      'hoy', 'ayer', 'pasado mañana',
      'de', 'a', 'desde', 'hasta', 'durante',
      'cita', 'reunión', 'vacaciones', 'enfermo', 'médico',
      /\d{1,2}:\d{2}/, // formato HH:MM
      /\d{1,2}\s*(am|pm)/i, // formato 2pm
    ]

    const lowerText = text.toLowerCase()

    return timeKeywords.some(keyword => {
      if (typeof keyword === 'string') {
        return lowerText.includes(keyword)
      } else {
        return keyword.test(lowerText)
      }
    })
  }

  // Método para extraer expresiones temporales de un texto
  extractTimeExpressions(text: string): string[] {
    // Dividir en oraciones y buscar expresiones temporales
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0)

    return sentences
      .map(sentence => sentence.trim())
      .filter(sentence => this.hasTimeExpression(sentence))
  }
}

export const nlpTimeParser = NLPTimeParser.getInstance()
