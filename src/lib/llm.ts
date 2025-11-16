import OpenAI from 'openai'
import Anthropic from '@anthropic-ai/sdk'

// Configuración de proveedores LLM (lazy initialization)
let openai: OpenAI | null = null
let anthropic: Anthropic | null = null

function getOpenAI(): OpenAI {
  if (!openai) {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OPENAI_API_KEY no configurada')
    }
    openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    })
  }
  return openai
}

function getAnthropic(): Anthropic {
  if (!anthropic) {
    if (!process.env.ANTHROPIC_API_KEY) {
      throw new Error('ANTHROPIC_API_KEY no configurada')
    }
    anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY
    })
  }
  return anthropic
}

export type LLMProvider = 'openai' | 'anthropic' | 'llama'

export interface LLMConfig {
  provider: LLMProvider
  model: string
  temperature?: number
  maxTokens?: number
  systemPrompt?: string
}

export class LLMService {
  private static instance: LLMService

  static getInstance(): LLMService {
    if (!LLMService.instance) {
      LLMService.instance = new LLMService()
    }
    return LLMService.instance
  }

  async generateResponse(
    messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
    config: LLMConfig
  ): Promise<string> {
    try {
      switch (config.provider) {
        case 'openai':
          return await this.callOpenAI(messages, config)
        case 'anthropic':
          return await this.callAnthropic(messages, config)
        case 'llama':
          return await this.callLlama(messages, config)
        default:
          throw new Error(`Proveedor LLM no soportado: ${config.provider}`)
      }
    } catch (error) {
      console.error(`Error en LLM ${config.provider}:`, error)

      // Fallback a otro proveedor si está disponible
      if (config.provider !== 'anthropic' && process.env.ANTHROPIC_API_KEY) {
        console.log('Fallback a Anthropic')
        return await this.callAnthropic(messages, { ...config, provider: 'anthropic' })
      }

      throw error
    }
  }

  private async callOpenAI(
    messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
    config: LLMConfig
  ): Promise<string> {
    const client = getOpenAI()
    const response = await client.chat.completions.create({
      model: config.model || 'gpt-4o',
      messages: messages.map(msg => ({
        role: msg.role,
        content: msg.content
      })),
      temperature: config.temperature || 0.7,
      max_tokens: config.maxTokens || 2000,
    })

    return response.choices[0]?.message?.content || ''
  }

  private async callAnthropic(
    messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
    config: LLMConfig
  ): Promise<string> {
    const client = getAnthropic()
    // Convertir mensajes al formato de Anthropic
    const systemMessage = messages.find(msg => msg.role === 'system')
    const conversationMessages = messages.filter(msg => msg.role !== 'system')

    const response = await client.messages.create({
      model: config.model || 'claude-3-sonnet-20240229',
      max_tokens: config.maxTokens || 2000,
      temperature: config.temperature || 0.7,
      system: systemMessage?.content,
      messages: conversationMessages.map(msg => ({
        role: msg.role === 'assistant' ? 'assistant' : 'user',
        content: msg.content
      }))
    })

    return response.content[0]?.type === 'text' ? response.content[0].text : ''
  }

  private async callLlama(
    messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
    config: LLMConfig
  ): Promise<string> {
    // Implementación placeholder para Llama auto-hospedado
    // En producción, esto se conectaría a una instancia de Ollama o similar
    throw new Error('Llama auto-hospedado no implementado aún')
  }

  // Método para generar embeddings (para RAG)
  async generateEmbedding(text: string, provider: LLMProvider = 'openai'): Promise<number[]> {
    if (provider === 'openai') {
      const client = getOpenAI()
      const response = await client.embeddings.create({
        model: 'text-embedding-3-large',
        input: text,
      })

      return response.data[0]?.embedding || []
    }

    // Fallback básico si no hay embeddings disponibles
    return new Array(1536).fill(0).map(() => Math.random() - 0.5)
  }
}

export const llmService = LLMService.getInstance()
