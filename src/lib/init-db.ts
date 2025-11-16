import { connectToDatabase } from './mongodb'
import { setupDemoData } from './setup-demo-data'

export async function initializeDatabase() {
  try {
    console.log('Inicializando base de datos...')

    const { db } = await connectToDatabase()

    // Crear índices
    await db.collection('users').createIndex({ email: 1 }, { unique: true })
    await db.collection('conversations').createIndex({ user_id: 1, created_at: -1 })
    await db.collection('knowledge_base').createIndex({ 'metadata.category': 1 })
    await db.collection('knowledge_base').createIndex({ title: 'text', content: 'text' })
    await db.collection('communications').createIndex({ created_at: -1 })
    await db.collection('incidents').createIndex({ created_at: -1, status: 1 })

    // Crear usuarios de ejemplo si no existen
    const existingUsers = await db.collection('users').countDocuments()

    if (existingUsers === 0) {
      console.log('Creando usuarios de ejemplo...')

      const demoUsers = [
        {
          name: 'Administrador',
          email: 'admin@notaria.com',
          password: 'admin123', // En producción usar hash
          role: 'admin',
          department: 'Administración',
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          name: 'Oficial Notarial',
          email: 'oficial@notaria.com',
          password: 'oficial123',
          role: 'oficial',
          department: 'Copias',
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          name: 'Copista',
          email: 'copista@notaria.com',
          password: 'copista123',
          role: 'copista',
          department: 'Copias',
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ]

      await db.collection('users').insertMany(demoUsers)
      console.log('Usuarios de ejemplo creados')
    }

    // Configurar datos de demostración para la base de conocimiento
    const kbDocuments = await db.collection('knowledge_base').countDocuments()

    if (kbDocuments === 0) {
      console.log('Configurando base de conocimiento de demostración...')
      await setupDemoData()
    }

    // Crear documento de empleados para el sistema
    const existingEmployeeDoc = await db.collection('employee_directory').countDocuments()

    if (existingEmployeeDoc === 0) {
      console.log('Creando directorio de empleados...')

      const employeeDirectory = {
        employees: [
          {
            id: 'emp_001',
            name: 'María González',
            role: 'oficial',
            department: 'Copias',
            responsibilities: ['copias_autorizadas', 'presentaciones_telematicas'],
            expertise: ['apostillas', 'certificaciones'],
            contact: {
              phone: '+34 91 123 45 67',
              email: 'maria@notaria.com',
              telegram_id: '@maria_notaria',
              preferred_channel: 'telegram'
            },
            escalation: {
              supervisor_id: 'emp_002',
              backup_id: 'emp_003'
            },
            availability: {
              working_hours: { start: '09:00', end: '18:00' },
              timezone: 'Europe/Madrid'
            }
          },
          {
            id: 'emp_002',
            name: 'Juan Pérez',
            role: 'notario',
            department: 'Notaría',
            responsibilities: ['autorizaciones', 'legalizaciones'],
            expertise: ['derecho_inmobiliario', 'derecho_familiar'],
            contact: {
              phone: '+34 91 123 45 68',
              email: 'juan@notaria.com',
              telegram_id: '@juan_notario',
              preferred_channel: 'phone'
            },
            escalation: {
              supervisor_id: null,
              backup_id: 'emp_004'
            },
            availability: {
              working_hours: { start: '08:00', end: '19:00' },
              timezone: 'Europe/Madrid'
            }
          },
          {
            id: 'emp_003',
            name: 'Ana López',
            role: 'copista',
            department: 'Copias',
            responsibilities: ['digitalizacion', 'archivo'],
            expertise: ['documentos_historicos'],
            contact: {
              phone: '+34 91 123 45 69',
              email: 'ana@notaria.com',
              telegram_id: '@ana_copista',
              preferred_channel: 'email'
            },
            escalation: {
              supervisor_id: 'emp_001',
              backup_id: 'emp_005'
            },
            availability: {
              working_hours: { start: '09:00', end: '17:00' },
              timezone: 'Europe/Madrid'
            }
          }
        ],
        routing_rules: [
          {
            incident_type: 'SLA_AT_RISK',
            criteria: { department: 'Copias' },
            assign_to: 'oficial',
            escalate_after_minutes: 60
          },
          {
            incident_type: 'SYSTEM_ERROR',
            criteria: {},
            assign_to: 'admin',
            escalate_after_minutes: 15
          },
          {
            incident_type: 'CLIENT_COMPLAINT',
            criteria: {},
            assign_to: 'notario',
            escalate_after_minutes: 120
          }
        ]
      }

      await db.collection('employee_directory').insertOne(employeeDirectory)
      console.log('Directorio de empleados creado')

      // Crear registros de disponibilidad iniciales
      console.log('Creando registros de disponibilidad iniciales...')

      const today = new Date()
      const availabilityRecords = employeeDirectory.employees.map(employee => ({
        user_id: employee.id,
        schedule: [
          {
            date: today,
            time_blocks: [
              {
                start: employee.availability.working_hours.start,
                end: employee.availability.working_hours.end,
                status: 'available',
                location: 'office',
                notes: 'Horario laboral regular',
                created_at: new Date()
              }
            ]
          }
        ],
        preferences: {
          preferred_contact: employee.contact.preferred_channel,
          do_not_disturb: {
            enabled: false,
            time_ranges: [],
            weekdays_only: true
          },
          working_hours: employee.availability.working_hours,
          timezone: employee.availability.timezone
        },
        current_status: {
          is_available: true,
          last_seen: new Date(),
          location: 'office',
          auto_reply: 'Estoy disponible en mi puesto de trabajo'
        },
        statistics: {
          total_busy_hours: 0,
          total_available_hours: 8,
          average_response_time: 5,
          last_updated: new Date()
        }
      }))

      await db.collection('availability').insertMany(availabilityRecords)
      console.log('Registros de disponibilidad creados')
    }

    console.log('Base de datos inicializada correctamente')

  } catch (error) {
    console.error('Error inicializando base de datos:', error)
    throw error
  }
}
