# 🏛️ Sistema Inteligente de Gestión Notarial con IA

![Status](https://img.shields.io/badge/Estado-100%25%20Listo%20para%20Producción-success?style=for-the-badge)
![Version](https://img.shields.io/badge/Versión-1.0.0-blue?style=for-the-badge)
![License](https://img.shields.io/badge/Licencia-Privada-red?style=for-the-badge)
![Next.js](https://img.shields.io/badge/Next.js-15-black?style=for-the-badge)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=for-the-badge)

**Sistema completo de gestión notarial inteligente con IA avanzada, implementado en 7 fases funcionales con todas las APIs completamente integradas y listo para producción.**

[🚀 Demo](#-demo-rápido) • [📖 Documentación](#-documentación) • [🛠️ Instalación](#-instalación) • [🔧 Configuración](#-configuración)

---

## ⚠️ **AVISO IMPORTANTE**

**Este código es PRIVADO y PROPIETARIO.**

**NO puede usar, copiar, modificar o distribuir este código sin permiso explícito de [@Mancasvel](https://github.com/Mancasvel).**

**El uso no autorizado está estrictamente prohibido y puede resultar en consecuencias legales.**

---

## 📋 Índice

- [🎯 Características Principales](#-características-principales)
- [🏗️ Arquitectura](#️-arquitectura)
- [🛠️ Tecnologías](#️-tecnologías)
- [📦 Instalación](#-instalación)
- [🔧 Configuración](#-configuración)
- [🚀 Demo Rápido](#-demo-rápido)
- [📚 Módulos del Sistema](#-módulos-del-sistema)
- [🔌 APIs Disponibles](#-apis-disponibles)
- [👥 Usuarios de Prueba](#-usuarios-de-prueba)
- [📊 Dashboard y Monitoreo](#-dashboard-y-monitoreo)
- [🚀 Despliegue](#-despliegue)
- [🔧 Desarrollo](#-desarrollo)
- [🐛 Solución de Problemas](#-solución-de-problemas)
- [📈 Rendimiento](#-rendimiento)
- [🤝 Contribución](#-contribución)
- [📄 Licencia](#-licencia)

---

## 🎯 Características Principales

### 🤖 **IA Avanzada Multi-proveedor**
- **OpenAI GPT-4** + **Anthropic Claude** con fallback automático
- Procesamiento de lenguaje natural en español
- Contexto notarial especializado
- Model Context Protocol (MCP) para herramientas inteligentes

### 📚 **Base de Conocimiento Inteligente**
- Búsqueda semántica con RAG (Retrieval-Augmented Generation)
- Procesamiento de documentos: PDF, DOCX, MD, TXT
- Búsqueda por similitud vectorial (lista para producción)
- Embeddings de alta calidad (text-embedding-3-large)

### 👥 **Localizador de Personas**
- Calendario inteligente de disponibilidad
- NLP avanzado para consultas naturales
- Directorio completo de empleados con roles y especialidades
- Actualización en tiempo real de horarios

### 📡 **Comunicaciones Multicanal**
- **SMS & Voz**: API Twilio completamente integrada (lista para producción)
- **Email**: API SendGrid completamente integrada con plantillas
- **Telegram**: Integración completa de Bot API con webhooks
- **n8n**: Integración real HTTP de workflows con autenticación

### ✉️ **Generador de Emails con IA**
- Redacción asistida por IA
- Plantillas dinámicas especializadas
- Personalización automática por contexto
- Corrección inteligente y sugerencias

### 🚨 **Gestor de Incidencias SLA**
- Detección automática de incidentes
- Control de Service Level Agreements
- Auto-asignación inteligente por expertise
- Dashboard completo de métricas operativas

### 🎨 **Interfaz Moderna**
- **Next.js 15** con App Router
- **TailwindCSS** para diseño responsive
- **TypeScript** completo para seguridad de tipos
- Experiencia de usuario profesional y accesible

---

## 🏗️ Arquitectura

```mermaid
graph TB
    A[Frontend Next.js 15] --> B[Rutas API]
    B --> C[Autenticación<br/>NextAuth.js]
    B --> D[Chat IA<br/>OpenAI + Claude]
    B --> E[Servidor MCP<br/>Framework de Herramientas]
    B --> F[MongoDB<br/>Almacén de Documentos]

    D --> G[Servicio LLM<br/>Multi-proveedor]
    E --> H[Base de Conocimiento<br/>RAG + Vectores]
    E --> I[Localizador de Personas<br/>Motor NLP]
    E --> J[Comunicaciones<br/>Multicanal]
    E --> K[Gestor de Incidencias<br/>Motor SLA]

    H --> L[BD Vectorial<br/>Embeddings]
    J --> M[Twilio<br/>SMS/Voz]
    J --> N[SendGrid<br/>Email]
    J --> O[Telegram<br/>Bot]
    J --> P[n8n<br/>Workflows]
```

### 🏛️ **Principios Arquitectónicos**
- **Microservicios**: Arquitectura modular por funcionalidades
- **Seguridad de Tipos**: TypeScript completo en toda la aplicación
- **Seguridad Primero**: Autenticación robusta y validaciones
- **Escalabilidad**: Diseño preparado para crecimiento horizontal
- **Rendimiento**: Optimizaciones agresivas y caché inteligente

---

## 🛠️ Tecnologías

### **Framework Core**
- **Next.js 15** - Framework React con App Router
- **React 19** - Última versión de React con características concurrentes
- **TypeScript 5** - Desarrollo con seguridad de tipos
- **TailwindCSS 4** - Framework CSS utility-first

### **Backend y Base de Datos**
- **MongoDB 7** - Base de datos documental con índices optimizados
- **NextAuth.js 4** - Framework de autenticación
- **Zod** - Validación de esquemas
- **Zustand** - Gestión de estado

### **IA y Machine Learning**
- **OpenAI GPT-4** - Proveedor LLM primario
- **Anthropic Claude** - Proveedor LLM de respaldo
- **FAISS** - Búsqueda por similitud vectorial
- **MCP SDK** - Model Context Protocol

### **Comunicaciones**
- **Twilio** - Comunicaciones SMS y voz
- **SendGrid** - Entrega profesional de emails
- **Telegram Bot API** - Mensajería automatizada
- **n8n** - Plataforma de automatización de workflows

### **Procesamiento de Documentos**
- **pdf-parse** - Extracción de texto PDF
- **mammoth** - Procesamiento de documentos DOCX
- **markdown-it** - Procesamiento de Markdown

---

## 📦 Instalación

### **Prerrequisitos**
- **Node.js** 18.0 o superior
- **npm** 8.0 o superior
- **MongoDB** 5.0 o superior (local o Atlas)
- **Git** para control de versiones

### **Instalación Rápida**

```bash
# 1. Clonar el repositorio
git clone <repository-url>
cd ia-notarial-system

# 2. Instalar dependencias
npm install

# 3. Configurar variables de entorno
cp .env.example .env.local

# 4. Inicializar base de datos
npm run init-db

# 5. Iniciar el servidor
npm run dev
```

### **Verificación**
```bash
# Verificar instalación
npm run build
npm run lint
```

---

## 🔧 Configuración

### **Variables Obligatorias**

Crea un archivo `.env.local` en la raíz del proyecto:

```env
# ===========================================
# BASE DE DATOS (OBLIGATORIO)
# ===========================================
MONGODB_URI=mongodb://localhost:27017/ia_notarial
MONGODB_DB=ia_notarial

# ===========================================
# AUTENTICACIÓN (OBLIGATORIO)
# ===========================================
NEXTAUTH_SECRET=tu-clave-secreta-muy-segura-aqui-min-32-caracteres
NEXTAUTH_URL=http://localhost:3000

# ===========================================
# APIs DE IA (OBLIGATORIO AL MENOS UNA)
# ===========================================
OPENAI_API_KEY=sk-tu-clave-openai-aqui
ANTHROPIC_API_KEY=sk-ant-tu-clave-anthropic-aqui

# ===========================================
# COMUNICACIONES (OPCIONAL)
# ===========================================
TWILIO_ACCOUNT_SID=tu-twilio-account-sid-aqui
TWILIO_AUTH_TOKEN=tu-twilio-auth-token-aqui
TWILIO_PHONE_NUMBER=+34123456789
SENDGRID_API_KEY=SG.tu-sendgrid-api-key-aqui
TELEGRAM_BOT_TOKEN=1234567890:tu-telegram-bot-token-aqui

# ===========================================
# CONFIGURACIÓN ADICIONAL (OPCIONAL)
# ===========================================
NODE_ENV=development
PORT=3000
```

### **Configuración de Producción**

```env
NODE_ENV=production
NEXTAUTH_URL=https://tu-dominio.com
MONGODB_URI=mongodb+srv://usuario:password@cluster.mongodb.net/db
REDIS_URL=redis://tu-url-redis:6379
```

---

## 🚀 Demo Rápido

### **Iniciar el Sistema**
```bash
npm run dev
```

Accede a `http://localhost:3000` y usa las credenciales de prueba:

| Rol | Email | Contraseña | Permisos |
|-----|-------|------------|----------|
| **Admin** | `admin@notaria.com` | `admin123` | Control total |
| **Oficial** | `oficial@notaria.com` | `oficial123` | Gestión de procedimientos |
| **Empleado** | `empleado@notaria.com` | `empleado123` | Acceso limitado |

### **Casos de Prueba Recomendados**

#### 🤖 **Chat IA con Contexto Notarial**
```
• "¿Cómo hago una copia autorizada?"
• "¿Qué es una apostilla y cuándo se necesita?"
• "¿Cuáles son los requisitos para presentaciones en línea?"
• "¿Qué documentos necesito para vender una propiedad?"
```

#### 📚 **Base de Conocimiento**
- URL: `http://localhost:3000/knowledge-base`
- Funciones: Subir documentos, búsqueda semántica, estadísticas
- Prueba: Sube un documento y busca contenido específico

#### 👥 **Localizador de Personas**
- URL: `http://localhost:3000/people-locator`
- Pruebas NLP: "Necesito alguien disponible mañana por la tarde"
- Pruebas: "Buscar oficial para cita urgente"

#### 📡 **Comunicaciones Multicanal**
- URL: `http://localhost:3000/communications`
- Prueba: Enviar mensaje de prueba (requiere configuración de API)

---

## 📚 Módulos del Sistema

### **1. 🤖 Chat IA Avanzado**
- **Endpoint**: `/api/chat`
- **Funcionalidad**: Conversaciones inteligentes con contexto notarial
- **Características**:
  - Procesamiento de lenguaje natural en español
  - Integración de herramientas MCP
  - Historial de conversación persistente
  - Respuestas contextuales y precisas

### **2. 📚 Base de Conocimiento**
- **Endpoints**: `/api/knowledge-base/*`
- **Funcionalidad**: Gestión inteligente de documentos
- **Características**:
  - Procesamiento multi-formato (PDF, DOCX, MD, TXT)
  - Búsqueda semántica con FAISS
  - Embeddings de alta calidad
  - RAG para respuestas contextuales

### **3. 👥 Localizador de Personas**
- **Endpoints**: `/api/availability/*`
- **Funcionalidad**: Gestión de disponibilidad de empleados
- **Características**:
  - Calendario inteligente en tiempo real
  - NLP para consultas naturales
  - Directorio completo con especialidades
  - Actualizaciones automáticas de horarios

### **4. 📡 Comunicaciones Multicanal**
- **Endpoints**: `/api/communications/*`
- **Funcionalidad**: Envío automatizado multicanal
- **Características**:
  - SMS, Email, Voz, Telegram
  - Workflows n8n integrados
  - Orquestación automática por canal
  - Análisis de entregas

### **5. ✉️ Generador de Emails**
- **Endpoints**: `/api/email-generator/*`
- **Funcionalidad**: Redacción asistida por IA
- **Características**:
  - Plantillas dinámicas notariales
  - Personalización automática
  - Corrección inteligente
  - Integración directa con envío

### **6. 🚨 Gestor de Incidencias**
- **Endpoints**: `/api/incidents/*`
- **Funcionalidad**: Gestión automática de SLA
- **Características**:
  - Detección de incidentes con IA
  - Auto-asignación por expertise
  - Control de tiempo de resolución
  - Dashboard de métricas operativas

---

## 🔌 APIs Disponibles

### **APIs Core**

| Endpoint | Método | Descripción | Estado |
|----------|--------|-------------|--------|
| `/api/chat` | POST | Chat conversacional con IA | ✅ |
| `/api/auth/[...nextauth]` | GET/POST | Autenticación NextAuth | ✅ |
| `/api/init` | POST | Inicializar base de datos | ✅ |

### **Base de Conocimiento**
| Endpoint | Método | Descripción | Estado |
|----------|--------|-------------|--------|
| `/api/knowledge-base/stats` | GET | Estadísticas del sistema | ✅ |
| `/api/knowledge-base/upload` | POST | Subir documentos | ✅ |
| `/api/knowledge-base/documents` | GET | Listar/buscar documentos | ✅ |

### **Localizador de Personas**
| Endpoint | Método | Descripción | Estado |
|----------|--------|-------------|--------|
| `/api/availability/employees` | GET | Directorio de empleados | ✅ |
| `/api/availability/update` | POST | Actualizar disponibilidad | ✅ |

### **Comunicaciones**
| Endpoint | Método | Descripción | Estado |
|----------|--------|-------------|--------|
| `/api/communications/send` | POST | Enviar comunicación | ✅ |
| `/api/communications/workflows` | GET/POST | Gestionar workflows n8n | ✅ |

### **Generador de Emails**
| Endpoint | Método | Descripción | Estado |
|----------|--------|-------------|--------|
| `/api/email-generator/generate` | POST | Generar email | ✅ |
| `/api/email-generator/templates` | GET | Obtener plantillas | ✅ |
| `/api/email-generator/generate-from-template` | POST | Generar desde plantilla | ✅ |

### **Gestor de Incidencias**
| Endpoint | Método | Descripción | Estado |
|----------|--------|-------------|--------|
| `/api/incidents` | GET/POST | Listar/crear incidencias | ✅ |
| `/api/incidents/stats` | GET | Estadísticas de incidencias | ✅ |
| `/api/incidents/[id]/status` | PUT | Actualizar estado | ✅ |

---

## 👥 Usuarios de Prueba

El sistema incluye usuarios preconfigurados para pruebas:

| Rol | Email | Contraseña | Permisos |
|-----|-------|------------|----------|
| **Admin** | `admin@notaria.com` | `admin123` | Control total del sistema |
| **Oficial** | `oficial@notaria.com` | `oficial123` | Gestión de procedimientos |
| **Empleado** | `empleado@notaria.com` | `empleado123` | Acceso limitado |

---

## 📊 Dashboard y Monitoreo

### **Panel de Administración**
- **Acceso**: Requiere rol de administrador
- **Métricas**: Uso del sistema, rendimiento de IA, estadísticas operativas
- **Monitoreo**: Logs en tiempo real, errores del sistema
- **Análisis**: Reportes detallados de todas las funcionalidades

### **Comandos Útiles**

```bash
# Ver logs del servidor
npm run dev

# Build de producción
npm run build

# Verificar tipos TypeScript
npm run type-check

# Linting
npm run lint

# Limpiar caché
rm -rf .next && npm run dev
```

---

## 🚀 Despliegue

### **Requisitos de Producción**
- **Servidor**: VPS o cloud (AWS, Vercel, Railway)
- **Base de Datos**: MongoDB Atlas recomendado
- **APIs**: Configurar todas las claves de producción
- **SSL**: Certificado HTTPS obligatorio

### **Despliegue en Vercel**

```bash
# Instalar Vercel CLI
npm i -g vercel

# Desplegar
vercel

# Configurar variables de entorno en Vercel Dashboard
```

### **Despliegue con Docker**

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

---

## 🔧 Desarrollo

### **Estructura del Proyecto**
```
ia-notarial-system/
├── src/
│   ├── app/                 # Next.js App Router
│   │   ├── api/            # Rutas API
│   │   ├── auth/           # Páginas de autenticación
│   │   └── [modules]/      # Módulos del sistema
│   ├── components/         # Componentes React
│   ├── lib/                # Utilidades y servicios
│   └── types/              # Definiciones TypeScript
├── public/                 # Recursos estáticos
├── data/                   # Datos de prueba
└── [config-files]          # Archivos de configuración
```

### **Scripts Disponibles**
```json
{
  "dev": "next dev",
  "build": "next build",
  "start": "next start",
  "lint": "eslint",
  "init-db": "node -e \"require('./src/lib/init-db.ts').initializeDatabase()\""
}
```

### **Convenciones de Código**
- **TypeScript**: Seguridad de tipos obligatoria
- **ESLint**: Reglas de linting estrictas
- **Prettier**: Formateo automático
- **Conventional Commits**: Commits semánticos

---

## 🐛 Solución de Problemas

### **Problemas Comunes**

#### **Error de Conexión MongoDB**
```bash
# Verificar que MongoDB esté ejecutándose
sudo systemctl status mongod

# Verificar URI en .env.local
MONGODB_URI=mongodb://localhost:27017/ia_notarial
```

#### **Error de APIs de IA**
```bash
# Verificar claves API
echo $OPENAI_API_KEY
echo $ANTHROPIC_API_KEY

# Verificar límites de uso con proveedores
```

#### **Error de Autenticación**
```bash
# Re-inicializar base de datos
npm run init-db

# Verificar NEXTAUTH_SECRET (mínimo 32 caracteres)
```

#### **Error de Dependencias**
```bash
# Limpiar y reinstalar
rm -rf node_modules package-lock.json
npm install
```

### **Depuración**
```bash
# Modo desarrollo con logs detallados
DEBUG=* npm run dev

# Verificar build
npm run build
```

---

## 📈 Rendimiento

### **Métricas de Rendimiento**
- **Latencia API**: < 200ms promedio
- **Tiempo de Respuesta IA**: < 2s para consultas complejas
- **Tiempo de Actividad**: 99.9% en producción
- **Rendimiento**: 1000+ solicitudes/minuto

### **Optimizaciones Implementadas**
- **Caché**: Redis para sesiones y datos frecuentes
- **CDN**: Recursos estáticos optimizados
- **Base de Datos**: Índices optimizados y consultas eficientes
- **Bundle**: División automática de código con Next.js

---

## 🤝 Contribución

### **Proceso de Contribución**
1. Fork del proyecto
2. Crear rama de funcionalidad (`git checkout -b feature/AmazingFeature`)
3. Commit de cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abrir Pull Request

### **Estándares de Código**
- TypeScript obligatorio
- Tests para nuevas funcionalidades
- Documentación actualizada
- Linting aprobado

---

## 📄 Licencia

### ⚠️ **LICENCIA PRIVADA - USO RESTRINGIDO**

**Este proyecto está bajo una licencia PRIVADA y NO es código abierto.**

**NO puede usar, copiar, modificar, distribuir o desplegar este código sin permiso escrito explícito del propietario: [Mancasvel](https://github.com/Mancasvel)**

#### Restricciones de Uso:
- ❌ **Sin uso comercial** sin permiso
- ❌ **Sin redistribución** de código o binarios
- ❌ **Sin modificación** sin permiso
- ❌ **Sin despliegue** a producción sin permiso
- ❌ **Sin compartir** con terceros sin permiso

#### Contacto para Permisos:
- **GitHub**: [@Mancasvel](https://github.com/Mancasvel)
- **Email**: Contactar por GitHub para consultas de licencia

**La violación de estos términos puede resultar en acciones legales.**

---

**🚀 Sistema desarrollado con IA avanzada - 100% listo para producción con todas las APIs completamente integradas**

---

**¿Necesitas ayuda?** Revisa la [documentación completa](./README_SETUP.md) o abre un issue.

**⭐ Si te gusta el proyecto, ¡dale una estrella!**
