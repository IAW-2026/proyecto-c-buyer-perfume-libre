# Buyer App — Perfume Libre (Comisión C)

Aplicación **Buyer** del marketplace C2C de _Perfume Libre_, orientada a la experiencia integral del comprador:

- **Exploración y Decisión:** Catálogo de perfumes con filtros, calificaciones calculadas desde la base de datos y resúmenes de opiniones generados por IA.
- **Compra y Checkout:** Gestión optimista de carrito y favoritos, direcciones de envío y pago mediante Mercado Pago.
- **Posventa:** Seguimiento de órdenes y sistema de reseñas verificadas sobre productos y vendedores tras la entrega.

---

## 🚀 Deploy en Producción

- **URL:** [https://perfume-libre-buyer.vercel.app/](https://perfume-libre-buyer.vercel.app/)

---

## 👤 Credenciales e Instrucciones de Acceso

Haga clic en **"Ingresar"** en el Header e inicie sesión con alguna de las cuentas de prueba creadas en Clerk (si solicita código de verificación, ingrese `424242` para ambas cuentas):

### Comprador (Buyer)

- **Email:** `buyer+clerk_test@iaw.com`
- **Contraseña:** `iawuser#`

### Administrador (Admin)

- **Email:** `admin+clerk_test@iaw.com`
- **Contraseña:** `iawuser#`

> **Modificación de roles:** La gestión y cambio de roles de usuario se realiza desde la aplicación **Control Panel** en: `https://control-plane-perfume-libre.vercel.app//usuarios`

---

## 🛠️ Comandos Útiles (Seeds y Tests)

- **Sembrado completo de datos:** `npm run seed`
- **Sembrado de reseñas e IA:** `npm run seed:resenas`
- **Pruebas unitarias:** `npm test`
- **Pruebas E2E (Playwright):** `npm run test:e2e` (o `npm run test:e2e:ui` en modo interactivo)

---

## 💳 Datos de Prueba para Pagos (Mercado Pago Sandbox)

- **Tarjetas:** `5031 7557 3453 0604` (Crédito) / `5287 3383 1025 3304` (Débito)
- **Vencimiento:** `11/30` | **CVV:** `123` | **DNI:** `12345678`
- **Titular (define el resultado):** `APRO` (Aprobado) / `OTHE` o `CALL` (Rechazado)
- **Email:** usar cualquier correo distinto a `test@testuser.com` (ej. `ejemplo@gmail.com`).

> **Nota sobre estabilidad de Mercado Pago:** Entre el 20 y el 30 de diciembre de 2026 (fechas en las que se detectó el problema al probar, pudiendo venir de antes) la API de Mercado Pago (en Sandbox) presentó inestabilidades intermitentes (`10107 error_pricing` y `500 internal_error`) ajenas a la aplicación. Ante una falla de la pasarela, el checkout muestra un aviso indicando intentar nuevamente más tarde.

---

## 📚 Documentación Adicional

Para consultar instrucciones detalladas de evaluación, arquitectura, stack tecnológico y notas técnicas para la corrección, ver:

👉 **[DOCUMENTACION.md](./DOCUMENTACION.md)**

---

_Enunciado completo: <https://iaw-2026.github.io/proyecto/>_
