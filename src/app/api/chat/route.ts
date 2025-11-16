import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { llmService } from '@/lib/llm'
import { mcpServer, mcpTools } from '@/lib/mcp-server'
import { connectToDatabase } from '@/lib/mongodb'

// Prompt del sistema para el asistente notarial
const SYSTEM_PROMPT = `Eres un asistente inteligente especializado en el sector notarial español.

Tu función es ayudar a los empleados de la notaría con:
- Consultas sobre procesos, regulaciones y procedimientos notariales
- Información sobre disponibilidad de compañeros
- Comunicación con clientes y colegas
- Generación de correos formales
- Gestión de incidencias

IMPORTANTE:
- Responde siempre en español formal pero cercano
- Si no tienes información específica, di "No tengo información sobre eso"
- Cuando cites fuentes, menciona el documento de origen
- Para comunicaciones, pregunta antes de ejecutar acciones
- Mantén un tono profesional y helpful

Tienes acceso a las siguientes herramientas:
${mcpTools.map(tool => `- ${tool.name}: ${tool.description}`).join('\n')}

Usa las herramientas cuando sea necesario para proporcionar respuestas precisas y actualizadas.`

export async function POST(request: NextRequest) {
  try {
    // Verificar autenticación
    const session = await getServerSession(authOptions)
    if (!session?.user) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const { message, conversation_id } = await request.json()

    if (!message) {
      return NextResponse.json({ error: 'Mensaje requerido' }, { status: 400 })
    }

    // Guardar mensaje del usuario en la base de datos
    const { db } = await connectToDatabase()
    let conversation

    if (conversation_id) {
      // Continuar conversación existente
      conversation = await db.collection('conversations').findOne({
        _id: conversation_id,
        user_id: session.user.email!
      })
      if (!conversation) {
        return NextResponse.json({ error: 'Conversación no encontrada' }, { status: 404 })
      }
    } else {
      // Crear nueva conversación
      const newConversation = {
        user_id: session.user.email!, // Usar email como identificador único por ahora
        messages: [],
        created_at: new Date(),
        updated_at: new Date(),
        context: {}
      }

      const result = await db.collection('conversations').insertOne(newConversation)
      conversation = { ...newConversation, _id: result.insertedId }
    }

    // Añadir mensaje del usuario
    const userMessage = {
      role: 'user' as const,
      content: message,
      timestamp: new Date()
    }

    conversation.messages.push(userMessage)

    // Preparar mensajes para el LLM
    const messages = [
      { role: 'system' as const, content: SYSTEM_PROMPT },
      ...conversation.messages.slice(-10).map((msg: any) => ({
        role: msg.role as 'system' | 'user' | 'assistant',
        content: msg.content
      }))
    ]

    // Primera llamada al LLM para determinar si necesita herramientas
    const initialResponse = await llmService.generateResponse(messages, {
      provider: 'anthropic', // Preferir Claude para razonamiento
      model: 'claude-3-sonnet-20240229',
      temperature: 0.3
    })

    let finalResponse = initialResponse
    let toolCalls: any[] = []

    // Verificar si el LLM quiere usar herramientas
    if (isToolCall(initialResponse)) {
      toolCalls = extractToolCalls(initialResponse)

      for (const toolCall of toolCalls) {
        try {
          const toolResult = await mcpServer.executeTool(toolCall.name, toolCall.parameters)

          // Añadir resultado de herramienta al contexto
          messages.push({
            role: 'assistant',
            content: `Resultado de ${toolCall.name}: ${JSON.stringify(toolResult)}`
          })

          // Segunda llamada al LLM con resultados de herramientas
          finalResponse = await llmService.generateResponse(messages, {
            provider: 'anthropic',
            model: 'claude-3-sonnet-20240229',
            temperature: 0.3
          })

        } catch (error) {
          console.error(`Error ejecutando herramienta ${toolCall.name}:`, error)
          finalResponse = `Error ejecutando la herramienta ${toolCall.name}: ${error instanceof Error ? error.message : 'Error desconocido'}`
        }
      }
    }

    // Guardar respuesta del asistente
    const assistantMessage = {
      role: 'assistant' as const,
      content: finalResponse,
      timestamp: new Date(),
      metadata: {
        tool_calls: toolCalls.length,
        tools_used: toolCalls.map(tc => tc.name)
      }
    }

    conversation.messages.push(assistantMessage)

    // Actualizar conversación en BD
    await db.collection('conversations').updateOne(
      { _id: conversation._id, user_id: session.user.email! },
      {
        $set: {
          messages: conversation.messages,
          updated_at: new Date()
        }
      }
    )

    return NextResponse.json({
      response: finalResponse,
      conversation_id: conversation._id.toString(),
      tool_calls: toolCalls.length,
      timestamp: new Date()
    })

  } catch (error) {
    console.error('Error en chat API:', error)
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}

// Funciones auxiliares
function isToolCall(response: string): boolean {
  // Lógica simplificada para detectar llamadas a herramientas
  return response.includes('search_knowledge_base') ||
         response.includes('get_person_availability') ||
         response.includes('create_communication') ||
         response.includes('get_employee_directory') ||
         response.includes('create_incident')
}

function extractToolCalls(response: string): any[] {
  // Lógica simplificada para extraer llamadas a herramientas
  const toolCalls = []

  if (response.includes('search_knowledge_base')) {
    // Extraer parámetros de la respuesta (simplificado)
    const query = extractQueryFromResponse(response)
    toolCalls.push({
      name: 'search_knowledge_base',
      parameters: { query, limit: 5 }
    })
  }

  if (response.includes('get_person_availability')) {
    const personName = extractPersonNameFromResponse(response)
    toolCalls.push({
      name: 'get_person_availability',
      parameters: { person_name: personName }
    })
  }

  return toolCalls
}

function extractQueryFromResponse(response: string): string {
  // Lógica simplificada - en producción usar regex o parsing más sofisticado
  const match = response.match(/consultar|buscar|encontrar\s+(.+?)(?:\s|,|\.)/i)
  return match ? match[1] : response.substring(0, 100)
}

function extractPersonNameFromResponse(response: string): string {
  // Lógica simplificada
  const match = response.match(/(?:disponibilidad|disponible|está)\s+(.+?)(?:\s|,|\?|\.)/i)
  return match ? match[1] : 'desconocido'
}
