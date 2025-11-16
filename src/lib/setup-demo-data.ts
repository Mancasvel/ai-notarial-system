import { knowledgeBaseService } from './knowledge-base-service'

export async function setupDemoData() {
  try {
    console.log('Configurando datos de demostración...')

    // Documentos de ejemplo para la notaría
    const demoDocuments = [
      {
        title: 'Proceso de Copias Autorizadas',
        content: `PROCEDIMIENTO PARA EXPEDIR COPIAS AUTORIZADAS

1. Recepción de la solicitud
   - El cliente presenta el documento original
   - Se verifica la identidad del solicitante
   - Se comprueba que el documento es susceptible de copia

2. Preparación de la copia
   - Se digitaliza el documento original
   - Se elabora la copia en papel especial
   - Se añade el sello notarial correspondiente

3. Autorización notarial
   - El notario verifica la fidelidad de la copia
   - Se añade la firma y sello notarial
   - Se registra en el libro correspondiente

4. Entrega al cliente
   - Se entrega la copia autorizada
   - Se cobra la tasa correspondiente
   - Se registra la operación en el sistema

REQUISITOS:
- Documento original válido
- Identificación del solicitante
- Pago de tasas notariales

TIEMPOS:
- Copias simples: 30 minutos
- Copias autorizadas: 1-2 horas
- Copias con legalización: 24-48 horas`,
        category: 'proceso' as const,
        tags: ['copias', 'autorizadas', 'procedimiento', 'notario'],
        department: 'Copias',
        roles: ['oficial', 'copista'],
        departments: ['Copias', 'Administración']
      },
      {
        title: 'Normativa sobre Apostillas',
        content: `REGLAMENTO SOBRE APOSTILLAS ELECTRÓNICAS

La apostilla es un certificado que autentica la firma de un documento público para su validez internacional.

TIPOS DE APOSTILLA:
1. Apostilla física: Se añade al documento en papel
2. Apostilla electrónica: Certificado digital

DOCUMENTOS QUE PUEDEN APOSTILLARSE:
- Actas notariales
- Certificados registrales
- Títulos académicos
- Documentos judiciales
- Documentos administrativos

PROCEDIMIENTO:
1. Verificación de la autenticidad del documento
2. Comprobación de que el firmante está autorizado
3. Expedición del certificado de apostilla
4. Registro en el sistema internacional

PLAZOS:
- Apostilla ordinaria: 24-48 horas
- Apostilla urgente: 2-4 horas

COSTES:
- Apostilla simple: 30€
- Apostilla múltiple: 50€
- Apostilla urgente: +20€

OBSERVACIONES:
- Solo se apostillan documentos públicos
- La apostilla no valida el contenido del documento
- Tiene validez internacional en países de La Haya`,
        category: 'regulacion' as const,
        tags: ['apostilla', 'internacional', 'certificado', 'haya'],
        department: 'Legal',
        roles: ['oficial', 'notario'],
        departments: ['Legal', 'Copias']
      },
      {
        title: 'Guía de Presentaciones Telemáticas',
        content: `GUÍA PARA PRESENTACIONES TELEMÁTICAS AL REGISTRO

La presentación telemática permite inscribir documentos notariales sin necesidad de desplazamiento físico.

REQUISITOS TÉCNICOS:
- Certificado digital válido
- Software de firma electrónica
- Conexión a internet
- Cuenta en el sistema del Registro

PROCEDIMIENTO:
1. Preparación del expediente digital
2. Firma electrónica de todos los documentos
3. Envío telemático al Registro correspondiente
4. Recepción de justificante de presentación
5. Seguimiento del expediente

VENTAJAS:
- Ahorro de tiempo y costes
- Mayor seguridad
- Trazabilidad completa
- Disponibilidad 24/7

DOCUMENTOS FRECUENTES:
- Escrituras de compraventa
- Hipotecas
- Poderes notariales
- Declaraciones de obra nueva

ERRORES COMUNES:
- Falta de firma en algún documento
- Certificado digital caducado
- Documentos escaneados con baja calidad
- Falta de índices o sumarios

CONTACTO PARA SOPORTE:
- Email: telematica@notaria.es
- Teléfono: 91 123 45 67
- Horario: L-V 9:00-14:00`,
        category: 'metodo' as const,
        tags: ['telematica', 'registro', 'electronica', 'digital'],
        department: 'Tecnología',
        roles: ['oficial', 'copista'],
        departments: ['Tecnología', 'Administración']
      },
      {
        title: 'Preguntas Frecuentes - Copias',
        content: `PREGUNTAS FRECUENTES SOBRE COPIAS NOTARIALES

¿CUÁL ES LA DIFERENCIA ENTRE COPIA SIMPLE Y AUTORIZADA?

La copia simple es una reproducción del documento sin validez jurídica.
La copia autorizada es una reproducción certificada por notario con plena validez legal.

¿QUÉ DOCUMENTOS PUEDEN COPIARSE?

- DNI, NIE, pasaporte
- Certificados registrales
- Títulos de propiedad
- Escrituras notariales
- Documentos administrativos

¿CUÁNTO TIEMPO TARDA UNA COPIA?

- Copia simple: 15-30 minutos
- Copia autorizada: 1-2 horas
- Copia con legalización: 24 horas

¿PUEDO TRAER MI PROPIO PAPEL?

Sí, pero debe ser papel especial notarial o similar calidad.

¿SE PUEDEN HACER COPIAS DE DOCUMENTOS DIGITALES?

Sí, podemos digitalizar el documento original y hacer la copia.

¿CUÁL ES EL COSTO DE UNA COPIA AUTORIZADA?

- Primera página: 10€
- Páginas siguientes: 5€ cada una
- Sello notarial: 6€
- Tasa del Colegio: 3€

¿NECESITO IDENTIFICACIÓN PARA RECOGER LA COPIA?

Sí, debe acudir la misma persona que solicitó la copia o tener autorización expresa.

¿PUEDO SOLICITAR COPIAS POR CORREO?

Sí, con gastos de envío adicionales y poder notarial.`,
        category: 'faq' as const,
        tags: ['copias', 'preguntas', 'costos', 'tiempos'],
        department: 'Copias',
        roles: ['copista', 'recepcion'],
        departments: ['Copias', 'Recepción']
      }
    ]

    // Añadir documentos de ejemplo
    for (const doc of demoDocuments) {
      try {
        await knowledgeBaseService.addManualContent(
          doc.title,
          doc.content,
          {
            category: doc.category,
            tags: doc.tags,
            author: 'Sistema Demo',
            department: doc.department,
            roles: doc.roles,
            departments: doc.departments
          }
        )
        console.log(`Documento añadido: ${doc.title}`)
      } catch (error) {
        console.error(`Error añadiendo documento ${doc.title}:`, error)
      }
    }

    console.log('Datos de demostración configurados correctamente')
  } catch (error) {
    console.error('Error configurando datos de demo:', error)
  }
}
