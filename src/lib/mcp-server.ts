import { z } from 'zod'
import { connectToDatabase } from './mongodb'
import { llmService } from './llm'
import { vectorDB, type VectorDocument } from './vector-db'
import { documentProcessor, type ProcessedDocument } from './document-processor'
import { availabilityService } from './availability-service'

// Esquemas para herramientas MCP
const SearchKnowledgeBaseSchema = z.object({
  query: z.string().describe('La pregunta o consulta del usuario'),
  category: z.enum(['proceso', 'regulacion', 'metodo', 'faq']).optional().describe('Categoría específica para filtrar'),
  limit: z.number().default(5).describe('Número máximo de resultados')
})

const GetPersonAvailabilitySchema = z.object({
  person_name: z.string().describe('Nombre de la persona'),
  date: z.string().optional().describe('Fecha específica (YYYY-MM-DD)')
})

const CreateCommunicationSchema = z.object({
  recipient_type: z.enum(['client', 'employee']).describe('Tipo de destinatario'),
  recipient_id: z.string().describe('ID del destinatario'),
  message: z.string().describe('Mensaje a enviar'),
  channels: z.array(z.enum(['phone', 'email', 'telegram', 'sms'])).default(['email']).describe('Canales a usar'),
  urgency: z.enum(['low', 'medium', 'high']).default('medium').describe('Nivel de urgencia')
})

// Definición de herramientas MCP
export const mcpTools = [
  {
    name: 'search_knowledge_base',
    description: 'Buscar información en la base de conocimiento organizacional usando RAG',
    inputSchema: SearchKnowledgeBaseSchema,
  },
  {
    name: 'get_person_availability',
    description: 'Consultar la disponibilidad de una persona específica',
    inputSchema: GetPersonAvailabilitySchema,
  },
  {
    name: 'create_communication',
    description: 'Iniciar una comunicación multicanal con un destinatario',
    inputSchema: CreateCommunicationSchema,
  },
  {
    name: 'get_employee_directory',
    description: 'Obtener información del directorio de empleados para enrutamiento',
    inputSchema: z.object({
      department: z.string().optional().describe('Filtrar por departamento'),
      role: z.string().optional().describe('Filtrar por rol')
    }),
  },
  {
    name: 'create_incident',
    description: 'Crear una nueva incidencia en el sistema',
    inputSchema: z.object({
      type: z.enum(['SLA_AT_RISK', 'SLA_BREACHED', 'DOCUMENT_LOST', 'SYSTEM_ERROR', 'QUALITY_ISSUE', 'CLIENT_COMPLAINT']).describe('Tipo de incidencia'),
      severity: z.enum(['low', 'medium', 'high', 'critical']).describe('Severidad'),
      title: z.string().describe('Título de la incidencia'),
      description: z.string().describe('Descripción detallada'),
      document_id: z.string().optional().describe('ID del documento relacionado'),
      client_id: z.string().optional().describe('ID del cliente relacionado')
    }),
  },
  {
    name: 'update_incident_status',
    description: 'Actualizar el estado de una incidencia existente',
    inputSchema: z.object({
      incident_id: z.string().describe('ID de la incidencia a actualizar'),
      status: z.enum(['open', 'in_progress', 'resolved', 'closed', 'escalated']).describe('Nuevo estado de la incidencia'),
      notes: z.string().optional().describe('Notas adicionales sobre la actualización'),
      assigned_to: z.string().optional().describe('ID del usuario asignado (opcional)')
    }),
  }
]

export class MCPServer {
  private static instance: MCPServer

  static getInstance(): MCPServer {
    if (!MCPServer.instance) {
      MCPServer.instance = new MCPServer()
    }
    return MCPServer.instance
  }

  async executeTool(toolName: string, parameters: any): Promise<any> {
    try {
      switch (toolName) {
        case 'search_knowledge_base':
          return await this.searchKnowledgeBase(parameters)
        case 'get_person_availability':
          return await this.getPersonAvailability(parameters)
        case 'create_communication':
          return await this.createCommunication(parameters)
        case 'get_employee_directory':
          return await this.getEmployeeDirectory(parameters)
        case 'create_incident':
          return await this.createIncident(parameters)
        case 'update_incident_status':
          return await this.updateIncidentStatus(parameters)
        default:
          throw new Error(`Herramienta MCP no encontrada: ${toolName}`)
      }
    } catch (error) {
      console.error(`Error ejecutando herramienta MCP ${toolName}:`, error)
      throw error
    }
  }

  private async searchKnowledgeBase(params: z.infer<typeof SearchKnowledgeBaseSchema>) {
    try {
      // Inicializar vector database si no está inicializada
      await vectorDB.initialize()

      // Crear filtro si se especifica categoría
      const filter = params.category ? { category: params.category } : undefined

      // Buscar en vector database
      const vectorResults = await vectorDB.search(params.query, params.limit, filter)

      // Si no hay resultados en vector DB, intentar búsqueda fallback en MongoDB
      if (vectorResults.length === 0) {
        console.log('No se encontraron resultados en vector DB, intentando búsqueda en MongoDB...')
        return await this.fallbackSearch(params)
      }

      // Formatear resultados para RAG
      const results = vectorResults.map(result => ({
        id: result.id,
        title: result.metadata.title || 'Documento sin título',
        content: result.content,
        category: result.metadata.category || 'general',
        relevance_score: result.score,
        source: 'vector_db',
        document_id: result.metadata.document_id,
        chunk_index: result.metadata.chunk_index
      }))

      return {
        query: params.query,
        results,
        total_found: results.length,
        search_method: 'vector_similarity'
      }
    } catch (error) {
      console.error('Error en búsqueda de base de conocimiento:', error)
      // Fallback a búsqueda en MongoDB
      return await this.fallbackSearch(params)
    }
  }

  private async fallbackSearch(params: z.infer<typeof SearchKnowledgeBaseSchema>) {
    const { db } = await connectToDatabase()

    const documents = await db.collection('knowledge_base')
      .find({
        ...(params.category && { 'metadata.category': params.category }),
        $or: [
          { title: { $regex: params.query, $options: 'i' } },
          { content: { $regex: params.query, $options: 'i' } }
        ]
      })
      .limit(params.limit)
      .toArray()

    const results = documents.map(doc => ({
      id: doc._id.toString(),
      title: doc.title,
      content: doc.content.substring(0, 1000),
      category: doc.metadata?.category || 'general',
      relevance_score: 0.5, // Score más bajo para resultados de fallback
      source: 'mongodb_fallback'
    }))

    return {
      query: params.query,
      results,
      total_found: results.length,
      search_method: 'text_search_fallback'
    }
  }

  private async getPersonAvailability(params: z.infer<typeof GetPersonAvailabilitySchema>) {
    try {
      // Buscar empleado por nombre en el directorio
      const employees = await availabilityService.getEmployeeDirectory()

      const employee = employees.find(emp =>
        emp.name.toLowerCase().includes(params.person_name.toLowerCase()) ||
        params.person_name.toLowerCase().includes(emp.name.toLowerCase())
      )

      if (!employee) {
        return {
          error: 'Persona no encontrada en el directorio de empleados',
          available: false,
          person_name: params.person_name
        }
      }

      // Obtener disponibilidad actual
      const currentAvailability = await availabilityService.getCurrentAvailability(employee.id)

      return {
        person_name: employee.name,
        available: currentAvailability.is_available,
        current_status: currentAvailability.current_status,
        location: currentAvailability.location,
        reason: currentAvailability.reason,
        next_available: currentAvailability.next_available,
        contact_info: {
          preferred_channel: (employee as any).contact?.preferred_channel,
          phone: (employee as any).contact?.phone,
          email: employee.email
        },
        department: employee.department,
        role: employee.role
      }
    } catch (error) {
      console.error('Error getting person availability:', error)
      return {
        error: 'Error al consultar disponibilidad',
        available: false,
        person_name: params.person_name
      }
    }
  }

  private async createCommunication(params: z.infer<typeof CreateCommunicationSchema>) {
    const { db } = await connectToDatabase()

    // Crear log de comunicación
    const communicationLog = {
      recipient_type: params.recipient_type,
      recipient_id: params.recipient_id,
      message: params.message,
      channels: params.channels,
      urgency: params.urgency,
      status: 'pending',
      created_at: new Date(),
      attempts: []
    }

    const result = await db.collection('communications').insertOne(communicationLog)

    // Aquí se activaría el workflow de n8n para ejecutar la comunicación
    // Por ahora, solo registramos

    return {
      communication_id: result.insertedId.toString(),
      status: 'queued',
      channels: params.channels,
      message: 'Comunicación encolada para envío'
    }
  }

  private async getEmployeeDirectory(params: any) {
    try {
      const employees = await availabilityService.getEmployeeDirectory({
        department: params.department,
        role: params.role,
        includeAvailability: true
      })

      return {
        employees: employees.map((emp: any) => ({
          id: emp.id,
          name: emp.name,
          email: emp.email,
          role: emp.role,
          department: emp.department,
          phone: emp.contact?.phone,
          availability: emp.availability,
          preferred_channel: emp.contact?.preferred_channel
        })),
        total: employees.length
      }
    } catch (error) {
      console.error('Error getting employee directory:', error)
      return {
        employees: [],
        total: 0,
        error: 'Error al obtener directorio de empleados'
      }
    }
  }

  private async createIncident(params: any) {
    const { db } = await connectToDatabase()

    const incident = {
      ...params,
      status: 'open',
      assigned_to: null,
      created_at: new Date(),
      updated_at: new Date(),
      actions_taken: [{
        timestamp: new Date(),
        user_id: 'system',
        action: 'created',
        notes: 'Incidencia creada automáticamente por el sistema IA'
      }]
    }

    const result = await db.collection('incidents').insertOne(incident)

    return {
      incident_id: result.insertedId.toString(),
      status: 'created',
      message: 'Incidencia creada exitosamente'
    }
  }

  private async updateIncidentStatus(params: any) {
    const { db } = await connectToDatabase()

    const { ObjectId } = require('mongodb')

    // Validar que el incident_id sea válido
    if (!ObjectId.isValid(params.incident_id)) {
      return {
        error: 'ID de incidencia no válido',
        success: false
      }
    }

    // Preparar la actualización
    const updateData: any = {
      status: params.status,
      updated_at: new Date()
    }

    if (params.assigned_to) {
      updateData.assigned_to = params.assigned_to
    }

    // Agregar acción a actions_taken
    const action = {
      timestamp: new Date(),
      user_id: 'system',
      action: 'status_updated',
      notes: params.notes || `Estado actualizado a ${params.status}`,
      old_status: null, // Se actualizará después
      new_status: params.status
    }

    // Actualizar la incidencia
    const result = await db.collection('incidents').updateOne(
      { _id: new ObjectId(params.incident_id) },
      {
        $set: updateData,
        $push: { actions_taken: action }
      } as any
    )

    if (result.matchedCount === 0) {
      return {
        error: 'Incidencia no encontrada',
        success: false,
        incident_id: params.incident_id
      }
    }

    return {
      incident_id: params.incident_id,
      status: params.status,
      success: true,
      message: `Estado de incidencia actualizado a ${params.status}`,
      assigned_to: params.assigned_to || null
    }
  }
}

export const mcpServer = MCPServer.getInstance()
