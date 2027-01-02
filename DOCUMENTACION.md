# Buyer App

Aplicación **Buyer** del [Proyecto IAW 2026](https://iaw-2026.github.io/proyecto/) — comisión `Perfume libre`.

## Responsabilidades principales:

**Exploración:** Interfaz para buscar y filtrar el catálogo de perfumes (consumiendo la API de la Seller App).

**Conversión:** Gestión del carrito de compras y proceso de checkout seguro.

**Gestión post-venta:** Visualización del historial de órdenes y estado de envíos.

**Perfil:** Gestión de direcciones de envío del comprador.

## Instalación de la app

correr `npm install` para instalar las dependencias

## Scripts Principales

- `npm run dev`: Inicia el servidor de desarrollo en `http://localhost:3000`.
- `npm run build`: Compila la aplicación para producción.
- `npm test`: Ejecuta la suite de pruebas unitarias e integración con Vitest.
- `npm run test:e2e`: Ejecuta la suite de pruebas E2E con Playwright.
- `npm run test:e2e:ui`: Abre la interfaz interactiva de Playwright para pruebas E2E.
- `npm run seed`: Ejecuta el pipeline completo de sembrado (usuarios, direcciones, órdenes, carritos, favoritos, reseñas y resúmenes IA).
- `npm run seed:resenas`: Ejecuta únicamente el sembrado de reseñas de productos y vendedores y genera los resúmenes de IA.
- `npm run seed:reset`: Limpia de forma segura los datos de prueba en la base de datos respetando las restricciones referenciales.

## Estructura del Proyecto

Se utiliza una arquitectura limpia basada en **Next.js App Router** con separación estricta de responsabilidades:

```text
/proyecto-c-buyer-perfume-libre
  /actions      --> Server Actions protegidas con wrappers seguros (safe-action.ts)
  /app          --> Rutas, páginas y API Route Handlers (App Router)
    /api        --> Endpoints REST (admin, compras, cron, mercadopago, ordenes, webhooks)
  /components   --> Componentes de React modulares (UI, home, producto, compras, etc.)
    /ui         --> Componentes base de shadcn/ui
  /e2e          --> Pruebas End-to-End con Playwright
  /lib          --> Lógica de dominio, integraciones, servicios y clientes singleton (Prisma, API)
    /errors     --> Manejador centralizado de errores tipados, Correlation ID y tests
  /prisma       --> Esquema relacional de PostgreSQL, migraciones y seeds
    /seeds      --> Pipeline secuencial de datos de prueba y corpus rioplatense
  /schema       --> Esquemas y contratos de validación de datos con Zod
  /scripts      --> Scripts auxiliares de verificación y utilidades
  /tests        --> Configuración y utilidades de pruebas (Vitest)
  /types        --> Definiciones de tipos TypeScript compartidos
```

## Stack Tecnológico

- **Framework:** Next.js 16.2.4 (App Router, Turbopack, React 19)
- **Base de Datos:** PostgreSQL en la nube (Neon Serverless) con **Prisma ORM** y adaptador `@prisma/adapter-neon`
- **Inteligencia Artificial:** **Groq** (`openai/gpt-oss-120b`) a través de **Vercel AI SDK**
- **Autenticación & Roles:** **Clerk**
- **Pasarela de Pagos:** **Mercado Pago Checkout Bricks** (Modo Sandbox)
- **UI & Estilos:** Tailwind CSS + **shadcn/ui** + Lucide React
- **Validación de Esquemas:** Zod
- **Testing:** Vitest (unitarias/integración) y Playwright (E2E)

## Flujo de Desarrollo (Git Flow)

Para garantizar un historial de versiones limpio y profesional, el proyecto sigue la metodología **Git Flow**:

- **`main`**: Rama de producción (solo código estable).
- **`develop`**: Rama de integración donde se consolidan las nuevas funcionalidades.
- **`feature/*`**: Ramas temporales para el desarrollo de nuevas características.
- **`release/*`**: Preparación de un nuevo release (correcciones menores antes de pushear a main)
- **`hotfix/*`**: Fix urgente en produccion.

### Política de Commits (Conventional Commits)

Para mantener la claridad y trazabilidad en el historial de versiones, este proyecto utiliza el estándar de **Conventional Commits**. Cada mensaje de commit debe estructurarse con uno de los siguientes prefijos para indicar su propósito:

- **`feat:`** Nueva funcionalidad en la aplicación.
- **`fix:`** Corrección de un error o bug.
- **`chore:`** Tareas de mantenimiento, configuración o actualización de dependencias.
- **`docs:`** Creación o actualización de documentación (README, diagramas, etc.).
- **`refactor:`** Reestructuración del código que no altera su comportamiento funcional.
- **`test:`** Adición o corrección de pruebas automatizadas.
- **`style:`** Cambios de formato (identación, comillas, etc.) que no afectan la lógica.

### Estrategia de Integración

Para preservar la trazabilidad y el historial visual del desarrollo, todas las integraciones locales de ramas temporales (`feature/*`, `fix/*`) hacia la rama `develop` deben forzar la creación de un commit de fusión explícito.

Se debe utilizar siempre el flag `--no-ff` (No Fast-Forward) para evitar que el historial se aplane:

```bash
git merge --no-ff feature/nombre-de-la-rama
```

### Decisiones de Arquitectura: Sincronización de Usuarios

La sincronización de usuarios de Clerk con la base de datos se realiza mediante un webhook validado criptográficamente con Svix en `/api/webhooks/clerk`, manteniendo consistentes los perfiles entre Clerk y PostgreSQL.

---

## Flujos para Evaluar la Aplicación

1. **Iniciar Sesión:** Haga clic en el botón "Ingresar" del Header y utilice las credenciales provistas en el `README.md` según el caso de uso que desee testear.
2. **Flujo de Compra (Buyer):** Explore el catálogo de perfumes, aplique filtros por marcas o precios, agregue productos al carrito, gestione sus direcciones de envío en su perfil y complete la pasarela de checkout para generar una orden de compra.
3. **Flujo de Reseñas Verificadas y Resumen de IA:** Solo es posible calificar una compra cuando su estado es `ENTREGADO`. En ese caso, el comprador puede calificar tanto el producto como la atención del vendedor desde el detalle de su compra (`/compras/[id]`). En la página de producto (`/producto/[id]`), podrá ver las calificaciones calculadas en tiempo real desde la base de datos y la tarjeta dorada de **Resumen con Inteligencia Artificial**, sintetizando las opiniones de la comunidad sin demoras en el render.
4. **Flujo de Gestión (Admin):** Al iniciar sesión como administrador, aparecerá el botón "Admin" en el Header. Desde allí podrá acceder al Panel de Control para visualizar las métricas clave (ganancias, órdenes, usuarios) y la evolución gráfica de las ventas de la tienda. Además, en `/admin/ordenes` puede seleccionar una orden y modificar su estado de envío desde la sección **"Gestión de Estado"** (por ejemplo, para pasarla a `ENTREGADO` y habilitar las reseñas).

---

## Notas y Comentarios para la Corrección

- **Arquitectura de Server Actions Seguras (`createSafeAction`):** Todas las mutaciones del servidor están protegidas por wrappers de orden superior (`createSafeAction`, `createAuthAction`, `createAdminAction`). Esta capa centraliza:
  - Validación de entradas con esquemas Zod (`safeParse`).
  - Inyección estricta del contexto de autenticación y autorización (`userId`, rol `ADMIN`).
  - Normalización de errores de dominio tipados (`NotFoundError`, `ValidationError`, `ForbiddenError`, `ConflictError`).
  - Sanitización de errores 500 para el cliente y registro estructurado en el servidor con Correlation ID.
  - Propagación transparente de errores nativos de navegación de Next.js (`redirect()` y `notFound()`).
- **Sistema de Reseñas Verificadas (C2C):**
  - Se optó por persistir las reseñas directamente en la base de datos de la aplicación (dado que opera sin una Feedback App externa), permitiendo que el flujo completo de calificaciones y resúmenes de IA funcione de forma autónoma y consistente.
  - Las opiniones (`ResenaProducto` y `ResenaVendedor`) están estrictamente restringidas a órdenes en estado `ENTREGADO`.
  - Integridad garantizada mediante restricciones compuestas `@@unique([usuarioId, ordenCompraId, productoId])` y `@@unique([usuarioId, ordenCompraId, vendedorId])` que previenen valoraciones duplicadas o fraudulentas.
  - Las calificaciones mostradas en el catálogo y fichas de producto se calculan de manera agregada (`_avg`, `_count`) directamente en PostgreSQL, mostrando el estado vacío transparente ("Sin calificaciones") si un producto aún no fue valorado.
- **Procesamiento de IA Desacoplado y Reactivo (Groq):**
  - **Latencia cero en SSR:** La función `obtenerResumenYResenas` en la página de producto es de solo lectura contra la base de datos, eliminando por completo los bloqueos de 3 a 6 segundos causados por llamadas sincrónicas a LLMs.
  - **Generación en segundo plano:** La inferencia con Groq (`openai/gpt-oss-120b`) se ejecuta de manera asíncrona ("fire-and-forget") únicamente cuando se acumulan **5 reseñas nuevas** desde el último resumen procesado.
  - **Protección Thundering Herd:** El sistema incluye deduplicación en memoria para que múltiples visitas concurrentes a un mismo perfume no disparen llamadas redundantes a la API de IA.
  - **Mantenimiento programado:** Cuenta con un endpoint Route Handler protegido (`/api/cron/resumenes`) para procesar resúmenes pendientes mediante tareas programadas (Cron).
- **Sembrado de Datos Realista y Corpus Rioplatense:**
  - Se incorporó un dataset validado (`resenas-textos.json`) con comentarios contextualizados para los 32 perfumes del catálogo (mencionando sus notas reales, duración y proyección), opiniones genéricas y feedback de vendedores en español rioplatense.
  - Aplica una curva de distribución de estrellas auténtica de e-commerce (65% 5★, 20% 4★, 8% 3★, etc.), 20% de calificaciones sin texto escrito y fechas coherentes posteriores a la entrega de la orden.
  - Precomputa los resúmenes de IA para los 32 perfumes, permitiendo evaluar la funcionalidad inmediatamente tras el clonado sin requerir una API Key activa de Groq.
- **Implementación de Componentes Optimistas (Optimistic Updates):** Con el objetivo de maximizar la fluidez de la experiencia de usuario (UX), se implementó el hook `useOptimistic` de React en interacciones clave de la interfaz, como la gestión del carrito y la selección de favoritos. El sistema asume que la operación en el servidor será exitosa para actualizar la interfaz en microsegundos, revirtiendo el estado de forma automática únicamente si la Server Action llega a fallar.
- **Seguridad en Server Components:** El panel de administración y las Server Actions críticas comprueban la identidad y rol del usuario de forma directa en el servidor usando Clerk `auth()`. Si un usuario común intenta acceder a las vistas administrativas, el flujo intercepta la petición y lo redirige de inmediato.

---

## Pasarela de Pagos (Mercado Pago Sandbox)

El sistema integra la pasarela de pagos **Mercado Pago Checkout Bricks** operando estrictamente en Modo Sandbox / Pruebas. Los datos de prueba para pagos con tarjeta de crédito/débito se encuentran en [README.md](./README.md).

### 📱 Simular Pago con Cuenta de Mercado Pago (Wallet)

> **Estado:** ⚠️ No probado.

Si desea probar la redirección y el pago utilizando saldo en cuenta, debe iniciar sesión en el popup de Mercado Pago utilizando esta cuenta de Comprador de prueba (Test User):

- **Usuario:** `TESTUSER8636519672451605384`
- **Contraseña:** `loFequAoQA`
- **Código de verificación (email):** `564498`

> **Nota:** El popup de login pide DNI, Email o Nro telefónico, pero ingresando el **Usuario** provisto arriba permite iniciar sesión. Se recomienda realizar esta prueba en **Modo Incógnito** para evitar conflictos de sesión con tu cuenta personal real de Mercado Pago.

### 🎫 Pagos en Efectivo (Rapipago / Pago Fácil)

Si se selecciona Rapipago o Pago Fácil, el sistema generará correctamente el ticket de pago y la orden quedará en estado `PENDIENTE`. Esta funcionalidad está en fase experimental; la orden quedará pendiente por 2 días y, de no detectarse el pago simulado, el Cron Job la eliminará automáticamente de la base de datos para liberar stock.

---

Enunciado completo: <https://iaw-2026.github.io/proyecto/>

Repositorio del proyecto: https://github.com/IAW-2026/proyecto-c-buyer-perfume-libre/
