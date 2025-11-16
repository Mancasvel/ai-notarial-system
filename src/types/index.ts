// Tipos principales del sistema

export interface User {
  _id: string
  name: string
  email: string
  role: 'admin' | 'oficial' | 'copista' | 'notario' | 'gestion'
  department: string
  avatar?: string
  createdAt: Date
  updatedAt: Date
}

export interface Document {
  _id: string
  title: string
  content: string
  chunks: Array<{
    id: string
    text: string
    embedding_id: string
    position: number
  }>
  metadata: {
    category: 'proceso' | 'regulacion' | 'metodo' | 'faq'
    tags: string[]
    author: string
    department: string
    last_updated: Date
    version: number
    validated: boolean
  }
  access_control: {
    roles: string[]
    departments: string[]
  }
  usage_stats: {
    views: number
    queries: number
    avg_relevance_score: number
  }
}

export interface Availability {
  _id: string
  user_id: string
  schedule: Array<{
    date: Date
    time_blocks: Array<{
      start: string
      end: string
      status: 'available' | 'busy' | 'out' | 'medical' | 'meeting'
      location: 'office' | 'remote' | 'external'
      notes: string
    }>
  }>
  preferences: {
    preferred_contact: 'phone' | 'email' | 'telegram'
    do_not_disturb: {
      enabled: boolean
      time_ranges: Array<{ start: string; end: string }>
    }
  }
  current_status: {
    is_available: boolean
    last_seen: Date
    location: string
    auto_reply: string
  }
}

export interface CommunicationLog {
  _id: string
  document_id: string
  recipient: {
    type: 'client' | 'employee'
    id: string
    name: string
    phone: string
    email: string
    telegram_id: string
  }
  strategy: {
    channels: Array<'phone' | 'email' | 'telegram' | 'sms'>
    retry_policy: {
      max_attempts: number
      backoff: 'linear' | 'exponential'
      intervals: number[]
    }
  }
  attempts: Array<{
    channel: string
    timestamp: Date
    status: 'success' | 'no_answer' | 'failed' | 'bounced'
    duration_seconds: number
    transcript: string
    metadata: any
  }>
  final_status: 'contacted' | 'pending' | 'escalated'
  escalated_to: string
}

export interface Incident {
  _id: string
  type: 'SLA_AT_RISK' | 'SLA_BREACHED' | 'DOCUMENT_LOST' | 'SYSTEM_ERROR' | 'QUALITY_ISSUE' | 'CLIENT_COMPLAINT'
  severity: 'low' | 'medium' | 'high' | 'critical'
  title: string
  description: string
  status: 'open' | 'investigating' | 'resolved' | 'escalated'
  assigned_to: string
  created_by: string
  created_at: Date
  updated_at: Date
  resolved_at?: Date
  document_id?: string
  client_id?: string
  actions_taken: Array<{
    timestamp: Date
    user_id: string
    action: string
    notes: string
  }>
}

// Tipos para MCP
export interface MCPTool {
  name: string
  description: string
  inputSchema: {
    type: 'object'
    properties: Record<string, any>
    required?: string[]
  }
}

export interface MCPResponse {
  content: Array<{
    type: 'text' | 'image' | 'tool_result'
    text?: string
    data?: any
  }>
  isError?: boolean
}

// Tipos para LLM
export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
  timestamp: Date
  metadata?: any
}

export interface Conversation {
  _id: string
  user_id: string
  messages: ChatMessage[]
  created_at: Date
  updated_at: Date
  context: {
    current_module?: string
    document_id?: string
    incident_id?: string
  }
}
