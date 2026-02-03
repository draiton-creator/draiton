<div align="center">

# 🚀 Draiton

### Plataforma SaaS de Gestión Empresarial con IA

[![Versión](https://img.shields.io/badge/versión-1.1.0-blue.svg)](https://github.com/serdie/draiton/releases)
[![Next.js](https://img.shields.io/badge/Next.js-16.1.1-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5.2-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/license-PROPIETARIO-red.svg)](LICENSE)

[🌐 Demo en Vivo](https://draiton.es) • [📖 Documentación](#) • [🐛 Reportar Bug](https://github.com/serdie/draiton/issues)

</div>

---

## 📋 Tabla de Contenidos

- [Sobre el Proyecto](#-sobre-el-proyecto)
- [Características Principales](#-características-principales)
- [Stack Tecnológico](#-stack-tecnológico)
- [Arquitectura](#-arquitectura)
- [Instalación](#-instalación)
- [Configuración](#-configuración)
- [Scripts Disponibles](#-scripts-disponibles)
- [Estructura del Proyecto](#-estructura-del-proyecto)
- [Funcionalidades Clave](#-funcionalidades-clave)
- [Roadmap](#-roadmap)
- [Contacto](#-contacto)

---

## 🎯 Sobre el Proyecto

**Draiton** es una plataforma SaaS completa diseñada para simplificar la gestión empresarial de PYMEs, autónomos y gestorías. Combina un CMS robusto con capacidades de inteligencia artificial para automatizar procesos, gestionar clientes, facturación, proyectos y mucho más.

> *"Transformando la gestión empresarial con inteligencia artificial"*

### ¿Por qué Draiton?

- ✅ **Todo en uno**: CRM, facturación, proyectos, tiempo y tareas en una sola plataforma
- ✅ **IA integrada**: Automatización inteligente con modelos de Google AI
- ✅ **Escalable**: Arquitectura cloud-native con Firebase y Google Cloud
- ✅ **Seguro**: Autenticación robusta, control de roles y rate limiting
- ✅ **Moderno**: Stack tecnológico de última generación

---

## ✨ Características Principales

### 🔐 Autenticación y Roles
- Sistema multirol: `free`, `pro`, `admin`, `empresa`, `employee`
- Autenticación con Google, Facebook y email/password
- Control de acceso basado en permisos (RBAC)
- Gestión de organizaciones y empleados

### 💼 Gestión Empresarial
- **CRM**: Gestión completa de clientes y contactos
- **Facturación**: Creación, envío y seguimiento de facturas
- **Proyectos**: Gestión de proyectos con seguimiento de tiempo
- **Tareas**: Organización con drag & drop y prioridades
- **Control de tiempo**: Geolocalización y tracking de horas
- **Informes**: Dashboards interactivos y reportes en PDF

### 🤖 Inteligencia Artificial
- Procesamiento de documentos con IA
- Generación automática de contenido
- Análisis predictivo de datos
- Sugerencias inteligentes

### 🎨 Interfaz de Usuario
- Diseño responsive (web y móvil)
- Temas claro/oscuro
- Componentes accesibles con Radix UI
- Animaciones fluidas con Framer Motion

### 💳 Pagos y Suscripciones
- Integración completa con Stripe
- Gestión de planes y suscripciones
- Webhooks para eventos de pago
- Portal de cliente para gestión de facturación

---

## 🛠️ Stack Tecnológico

### Frontend
- **Framework**: [Next.js 16.1.1](https://nextjs.org/) (App Router)
- **UI Library**: [React 19.2.1](https://react.dev/)
- **Language**: [TypeScript 5.5.2](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS 3.4.1](https://tailwindcss.com/)
- **Components**: [Radix UI](https://www.radix-ui.com/)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Forms**: React Hook Form + Zod
- **Animations**: Framer Motion
- **Charts**: Recharts

### Backend & Services
- **BaaS**: [Firebase](https://firebase.google.com/) (Auth, Firestore, Storage)
- **AI**: [Google AI Genkit](https://firebase.google.com/docs/genkit)
- **Payments**: [Stripe](https://stripe.com/)
- **Rate Limiting**: [Upstash Redis](https://upstash.com/)
- **PDF Generation**: jsPDF + html2canvas

### DevOps & Tools
- **Hosting**: Google Cloud Platform
- **Domain**: [draiton.es](https://draiton.es)
- **CI/CD**: Google Cloud/Firebase Hosting

---

## 🏗️ Arquitectura

Draiton utiliza una arquitectura serverless basada en Next.js App Router con Firebase como backend:

```
Cliente (Browser/Mobile)
↓
Next.js App Router
↓
├── API Routes (/api)
├── Server Components
└── Client Components
↓
Firebase Backend
├── Authentication
├── Firestore Database
├── Cloud Storage
└── Admin SDK
↓
External Services
├── Stripe (Pagos)
├── Google AI (IA)
└── Upstash Redis (Rate Limiting)
```

---

## 📦 Instalación

### Requisitos Previos

- Node.js 20+ y npm/yarn
- Cuenta de Firebase
- Cuenta de Stripe (para pagos)
- Cuenta de Google Cloud (para IA)

### Pasos de Instalación

1. **Clonar el repositorio**
```bash
git clone https://github.com/serdie/draiton.git
cd draiton
```

2. **Instalar dependencias**
```bash
npm install
# o
yarn install
```

3. **Configurar variables de entorno**

Crear archivo `.env.local` en la raíz:

```
# Firebase Config
NEXT_PUBLIC_FIREBASE_API_KEY=tu_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=tu_auth_domain
NEXT_PUBLIC_FIREBASE_PROJECT_ID=tu_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=tu_storage_bucket
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=tu_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=tu_app_id

# Firebase Admin
FIREBASE_PROJECT_ID=tu_project_id
FIREBASE_CLIENT_EMAIL=tu_client_email
FIREBASE_PRIVATE_KEY=tu_private_key

# Stripe
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_xxx
STRIPE_SECRET_KEY=sk_test_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx

# Google AI
GOOGLE_GENAI_API_KEY=tu_google_ai_key

# Upstash Redis
UPSTASH_REDIS_REST_URL=tu_upstash_url
UPSTASH_REDIS_REST_TOKEN=tu_upstash_token

# App Config
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

4. **Configurar Firebase**

- Crear proyecto en Firebase Console
- Habilitar Authentication (Email, Google, Facebook)
- Crear base de datos Firestore
- Descargar credenciales de servicio
- Desplegar reglas de seguridad:

```bash
firebase deploy --only firestore:rules
```

5. **Iniciar desarrollo**

```bash
npm run dev
```

La aplicación estará disponible en http://localhost:3000

---

## ⚙️ Configuración

### Firebase Security Rules
Las reglas de Firestore se encuentran en `src/firestore.rules`. Despliega cambios con:

```bash
firebase deploy --only firestore:rules
```

### Stripe Webhooks
Configura los webhooks en el dashboard de Stripe apuntando a:

```
https://tu-dominio.com/api/webhooks/stripe
```

Eventos necesarios:
- `checkout.session.completed`
- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`
- `invoice.payment_succeeded`
- `invoice.payment_failed`

### Google AI Genkit
Para desarrollo local con Genkit UI:

```bash
npm run genkit:dev
```

Accede a la UI en http://localhost:4000

---

## 🚀 Scripts Disponibles

```bash
# Desarrollo
npm run dev              # Inicia servidor de desarrollo
npm run genkit:dev       # Inicia Genkit UI
npm run genkit:watch     # Genkit con hot reload

# Producción
npm run build            # Compila para producción
npm run start            # Inicia servidor de producción

# Utilidades
npm run lint             # Ejecuta ESLint
npm run typecheck        # Verifica tipos TypeScript
```

---

## 📁 Estructura del Proyecto

```
draiton/
├── src/
│   ├── ai/                      # Lógica de IA con Genkit
│   │   ├── dev.ts              # Configuración Genkit
│   │   └── flows/              # Flows de IA
│   ├── app/                     # Next.js App Router
│   │   ├── api/                # API Routes
│   │   │   ├── auth/           # Endpoints autenticación
│   │   │   ├── webhooks/       # Webhooks (Stripe, etc)
│   │   │   └── ...             # Otros endpoints
│   │   ├── dashboard/          # Área autenticada
│   │   │   ├── clientes/       # Gestión clientes
│   │   │   ├── facturas/       # Facturación
│   │   │   ├── proyectos/      # Proyectos
│   │   │   ├── tareas/         # Tareas
│   │   │   └── ...             # Otros módulos
│   │   ├── login/              # Página de login
│   │   ├── register/           # Registro
│   │   ├── pricing/            # Precios
│   │   └── ...                 # Páginas públicas
│   ├── components/             # Componentes React
│   │   ├── ui/                 # Componentes base (shadcn)
│   │   ├── landing/            # Componentes landing
│   │   ├── dashboard/          # Componentes dashboard
│   │   └── shared/             # Componentes compartidos
│   ├── context/                # React Context
│   │   ├── AuthContext.tsx    # Contexto autenticación
│   │   └── ...                 # Otros contextos
│   ├── hooks/                  # Custom Hooks
│   │   ├── useAuth.ts         # Hook autenticación
│   │   ├── useFirestore.ts    # Hook Firestore
│   │   └── ...                 # Otros hooks
│   ├── lib/                    # Utilidades y lógica
│   │   ├── firebase/           # Configuración Firebase
│   │   ├── stripe/             # Integración Stripe
│   │   ├── utils.ts            # Funciones utilidad
│   │   └── validations/        # Schemas Zod
│   ├── docs/                   # Documentación
│   ├── firestore.rules        # Reglas seguridad Firestore
│   └── next.config.ts          # Configuración Next.js
├── public/                     # Assets estáticos
├── package.json               # Dependencias
├── tsconfig.json              # Config TypeScript
├── tailwind.config.js         # Config Tailwind
└── README.md                  # Este archivo
```

---

## 💡 Funcionalidades Clave

### Gestión de Clientes (CRM)
- CRUD completo de clientes
- Historial de interacciones
- Notas y seguimiento
- Contactos asociados
- Búsqueda y filtrado avanzado

### Sistema de Facturación
- Creación de facturas con plantillas
- Cálculo automático de impuestos
- Envío por email
- Generación de PDF
- Seguimiento de pagos
- Integración con Stripe

### Gestión de Proyectos
- Tableros Kanban
- Asignación de tareas
- Seguimiento de tiempo
- Presupuestos y gastos
- Informes de progreso

### Control de Tiempo
- Timer integrado
- Geolocalización de fichajes
- Historial de registros
- Exportación de reportes
- Análisis de productividad

### Inteligencia Artificial
- Asistente de redacción
- Análisis de datos
- Sugerencias predictivas
- Procesamiento de documentos

---

## 🗺️ Roadmap

### En Desarrollo
- App móvil nativa (React Native)
- Integración con email (Gmail, Outlook)
- Sistema de notificaciones push
- Gestor documental avanzado
- Marketplace de integraciones

### Futuras Mejoras
- Contabilidad completa
- Gestión de inventario
- Portal de clientes
- API pública
- Modo offline

---

## 📄 Licencia

**Draiton** es un proyecto de código cerrado propiedad de Diego Gómez Marín. Todos los derechos reservados. Queda prohibida la reproducción, distribución o modificación del código sin autorización expresa del titular.

---

## 👤 Autor

**Diego Gómez Marín** - *Desarrollador Full Stack Senior*

> *"Construyendo soluciones digitales que transforman la forma en que las empresas operan"*

[![LinkedIn](https://img.shields.io/badge/LinkedIn-Conectar-blue?logo=linkedin)](https://www.linkedin.com/in/diego-g-marin-298370a6/)

---

## 🙏 Agradecimientos

- Next.js
- Firebase
- Radix UI
- Tailwind CSS
- Stripe
- Google AI
- Vercel

---

<div align="center">

**Draiton** - © 2026 Diego Gómez Marín. Todos los derechos reservados.

> Transformando la gestión empresarial con inteligencia artificial

[⬆ Volver arriba](#-tabla-de-contenidos)

</div>

---

# Draiton - Intelligent Business Management Platform with AI

<div align="center">

[![Version](https://img.shields.io/badge/version-1.1.0-blue.svg)](https://github.com/serdie/draiton/releases)
[![Next.js](https://img.shields.io/badge/Next.js-16.1.1-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5.2-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/license-PROPRIETARY-red.svg)](LICENSE)

[🌐 Live Demo](https://draiton.es) • [📖 Documentation](#) • [🐛 Report Bug](https://github.com/serdie/draiton/issues)

</div>

---

## 📋 Table of Contents

- [About the Project](#-about-the-project)
- [Key Features](#-key-features)
- [Tech Stack](#-tech-stack)
- [Architecture](#-architecture)
- [Installation](#-installation)
- [Configuration](#-configuration)
- [Available Scripts](#-available-scripts)
- [Project Structure](#-project-structure)
- [Key Functionalities](#-key-functionalities)
- [Roadmap](#-roadmap)
- [Contact](#-contact)

---

## 🎯 About the Project

**Draiton** is a complete SaaS platform designed to simplify business management for SMEs, freelancers, and management companies. It combines a robust CMS with artificial intelligence capabilities to automate processes, manage clients, invoicing, projects and much more.

> *"Transforming business management with artificial intelligence"*

### Why Draiton?

- ✅ **All-in-one**: CRM, invoicing, projects, time and tasks in a single platform
- ✅ **Integrated AI**: Smart automation with Google AI models
- ✅ **Scalable**: Cloud-native architecture with Firebase and Google Cloud
- ✅ **Secure**: Robust authentication, role control and rate limiting
- ✅ **Modern**: Cutting-edge technology stack

---

## ✨ Key Features

### 🔐 Authentication and Roles
- Multi-role system: `free`, `pro`, `admin`, `empresa`, `employee`
- Authentication with Google, Facebook and email/password
- Permission-based access control (RBAC)
- Organization and employee management

### 💼 Business Management
- **CRM**: Complete customer and contact management
- **Invoicing**: Invoice creation, sending and tracking
- **Projects**: Project management with time tracking
- **Tasks**: Organization with drag & drop and priorities
- **Time Control**: Geolocation and hour tracking
- **Reports**: Interactive dashboards and PDF reports

### 🤖 Artificial Intelligence
- Document processing with AI
- Automatic content generation
- Predictive data analysis
- Intelligent suggestions

### 🎨 User Interface
- Responsive design (web and mobile)
- Light/dark themes
- Accessible components with Radix UI
- Smooth animations with Framer Motion

### 💳 Payments and Subscriptions
- Complete Stripe integration
- Plan and subscription management
- Webhooks for payment events
- Customer portal for billing management

---

## 🛠️ Tech Stack

### Frontend
- **Framework**: [Next.js 16.1.1](https://nextjs.org/) (App Router)
- **UI Library**: [React 19.2.1](https://react.dev/)
- **Language**: [TypeScript 5.5.2](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS 3.4.1](https://tailwindcss.com/)
- **Components**: [Radix UI](https://www.radix-ui.com/)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Forms**: React Hook Form + Zod
- **Animations**: Framer Motion
- **Charts**: Recharts

### Backend & Services
- **BaaS**: [Firebase](https://firebase.google.com/) (Auth, Firestore, Storage)
- **AI**: [Google AI Genkit](https://firebase.google.com/docs/genkit)
- **Payments**: [Stripe](https://stripe.com/)
- **Rate Limiting**: [Upstash Redis](https://upstash.com/)
- **PDF Generation**: jsPDF + html2canvas

### DevOps & Tools
- **Hosting**: Google Cloud Platform
- **Domain**: [draiton.es](https://draiton.es)
- **CI/CD**: Google Cloud/Firebase Hosting

---

## 🏗️ Architecture

Draiton uses a serverless architecture based on Next.js App Router with Firebase as backend:

```
Client (Browser/Mobile)
↓
Next.js App Router
↓
├── API Routes (/api)
├── Server Components
└── Client Components
↓
Firebase Backend
├── Authentication
├── Firestore Database
├── Cloud Storage
└── Admin SDK
↓
External Services
├── Stripe (Payments)
├── Google AI (AI)
└── Upstash Redis (Rate Limiting)
```

---

## 📦 Installation

### Prerequisites

- Node.js 20+ and npm/yarn
- Firebase account
- Stripe account (for payments)
- Google Cloud account (for AI)

### Installation Steps

1. **Clone the repository**
```bash
git clone https://github.com/serdie/draiton.git
cd draiton
```

2. **Install dependencies**
```bash
npm install
# or
yarn install
```

3. **Configure environment variables**

Create `.env.local` file in the root:

```
# Firebase Config
NEXT_PUBLIC_FIREBASE_API_KEY=tu_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=tu_auth_domain
NEXT_PUBLIC_FIREBASE_PROJECT_ID=tu_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=tu_storage_bucket
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=tu_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=tu_app_id

# Firebase Admin
FIREBASE_PROJECT_ID=tu_project_id
FIREBASE_CLIENT_EMAIL=tu_client_email
FIREBASE_PRIVATE_KEY=tu_private_key

# Stripe
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_xxx
STRIPE_SECRET_KEY=sk_test_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx

# Google AI
GOOGLE_GENAI_API_KEY=tu_google_ai_key

# Upstash Redis
UPSTASH_REDIS_REST_URL=tu_upstash_url
UPSTASH_REDIS_REST_TOKEN=tu_upstash_token

# App Config
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

4. **Configure Firebase**

- Create project in Firebase Console
- Enable Authentication (Email, Google, Facebook)
- Create Firestore database
- Download service credentials
- Deploy security rules:

```bash
firebase deploy --only firestore:rules
```

5. **Start development**

```bash
npm run dev
```

The application will be available at http://localhost:3000

---

## ⚙️ Configuration

### Firebase Security Rules
Firestore rules are located in `src/firestore.rules`. Deploy changes with:

```bash
firebase deploy --only firestore:rules
```

### Stripe Webhooks
Configure webhooks in Stripe dashboard pointing to:

```
https://your-domain.com/api/webhooks/stripe
```

Required events:
- `checkout.session.completed`
- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`
- `invoice.payment_succeeded`
- `invoice.payment_failed`

### Google AI Genkit
For local development with Genkit UI:

```bash
npm run genkit:dev
```

Access UI at http://localhost:4000

---

## 🚀 Available Scripts

```bash
# Development
npm run dev              # Starts development server
npm run genkit:dev       # Starts Genkit UI
npm run genkit:watch     # Genkit with hot reload

# Production
npm run build            # Builds for production
npm run start            # Starts production server

# Utilities
npm run lint             # Runs ESLint
npm run typecheck        # Checks TypeScript types
```

---

## 📁 Project Structure

```
draiton/
├── src/
│   ├── ai/                      # AI Logic with Genkit
│   │   ├── dev.ts              # Genkit Configuration
│   │   └── flows/              # AI Flows
│   ├── app/                     # Next.js App Router
│   │   ├── api/                # API Routes
│   │   │   ├── auth/           # Authentication endpoints
│   │   │   ├── webhooks/       # Webhooks (Stripe, etc)
│   │   │   └── ...             # Other endpoints
│   │   ├── dashboard/          # Authenticated area
│   │   │   ├── clientes/       # Customer management
│   │   │   ├── facturas/       # Invoicing
│   │   │   ├── proyectos/      # Projects
│   │   │   ├── tareas/         # Tasks
│   │   │   └── ...             # Other modules
│   │   ├── login/              # Login page
│   │   ├── register/           # Registration
│   │   ├── pricing/            # Pricing
│   │   └── ...                 # Public pages
│   ├── components/             # React Components
│   │   ├── ui/                 # Base components (shadcn)
│   │   ├── landing/            # Landing components
│   │   ├── dashboard/          # Dashboard components
│   │   └── shared/             # Shared components
│   ├── context/                # React Context
│   │   ├── AuthContext.tsx    # Authentication context
│   │   └── ...                 # Other contexts
│   ├── hooks/                  # Custom Hooks
│   │   ├── useAuth.ts         # Authentication hook
│   │   ├── useFirestore.ts    # Firestore hook
│   │   └── ...                 # Other hooks
│   ├── lib/                    # Utilities and logic
│   │   ├── firebase/           # Firebase configuration
│   │   ├── stripe/             # Stripe integration
│   │   ├── utils.ts            # Utility functions
│   │   └── validations/        # Zod schemas
│   ├── docs/                   # Documentation
│   ├── firestore.rules        # Firestore security rules
│   └── next.config.ts          # Next.js configuration
├── public/                     # Static assets
├── package.json               # Dependencies
├── tsconfig.json              # TypeScript config
├── tailwind.config.js         # Tailwind config
└── README.md                  # This file
```

---

## 💡 Key Functionalities

### Customer Management (CRM)
- Complete customer CRUD
- Interaction history
- Notes and tracking
- Associated contacts
- Advanced search and filtering

### Invoicing System
- Invoice creation with templates
- Automatic tax calculation
- Email sending
- PDF generation
- Payment tracking
- Stripe integration

### Project Management
- Kanban boards
- Task assignment
- Time tracking
- Budgets and expenses
- Progress reports

### Time Control
- Integrated timer
- Geolocation of check-ins
- Record history
- Report exports
- Productivity analysis

### Artificial Intelligence
- Writing assistant
- Data analysis
- Predictive suggestions
- Document processing

---

## 🗺️ Roadmap

### In Development
- Native mobile app (React Native)
- Email integration (Gmail, Outlook)
- Push notification system
- Advanced document manager
- Integrations marketplace

### Future Improvements
- Complete accounting
- Inventory management
- Customer portal
- Public API
- Offline mode

---

## 📄 License

**Draiton** is a closed-source project owned by Diego Gómez Marín. All rights reserved. Reproduction, distribution or modification of the code without express authorization from the owner is prohibited.

---

## 👤 Author

**Diego Gómez Marín** - *Senior Full Stack Developer*

> *"Building digital solutions that transform how businesses operate"*

[![LinkedIn](https://img.shields.io/badge/LinkedIn-Connect-blue?logo=linkedin)](https://www.linkedin.com/in/diego-g-marin-298370a6/)

---

## 🙏 Acknowledgments

- Next.js
- Firebase
- Radix UI
- Tailwind CSS
- Stripe
- Google AI
- Vercel

---

<div align="center">

**Draiton** - © 2026 Diego Gómez Marín. All rights reserved.

> Transforming business management with artificial intelligence

[⬆ Back to Top](#-table-of-contents)

</div>