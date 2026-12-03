# ALERTA360

Plataforma web académica de seguridad tecnológica con catálogo, carrito de compras, panel de administrador y asesor virtual.

La aplicación funciona **sin base de datos y sin servidor de correo**: las cuentas, los productos y el carrito se guardan en `localStorage` del navegador.

## Cómo ejecutarla

### Opción 1: con Node.js (recomendado)

```bash
npm install
npm start
```

Abre: **http://localhost:3000**

### Opción 2: sin Node.js

Abre `acceso.html` directamente en el navegador. Ten en cuenta que la verificación MFA necesita `crypto.subtle`, que el navegador solo habilita en `localhost` o HTTPS; por eso se recomienda usar la opción 1.

## Cuenta de administrador

La cuenta se crea automáticamente la primera vez que se abre `acceso.html`:

| Campo | Valor |
|---|---|
| Correo | `admin@alerta360.com` |
| Contraseña | `admin123` |

En el primer inicio de sesión se debe configurar Google Authenticator. Después de eso, cada inicio de sesión pedirá el código de 6 dígitos.

Desde esa cuenta aparece la opción **Admin** en la tienda, donde se pueden agregar, eliminar y restaurar productos.

## Verificación en dos pasos (MFA)

La aplicación usa TOTP, el mismo estándar de Google Authenticator.

1. Inicia sesión con correo y contraseña.
2. La primera vez se muestra un código QR y una clave manual.
3. Abre Google Authenticator y toca **+ → Escanear código QR**.
4. Escanea el QR. Si no lo lee, abre la opción **clave manual**, copia la clave y agrégala en la app.
5. Escribe el código de 6 dígitos que muestra la app y pulsa **Activar MFA**.
6. En los siguientes inicios de sesión se pedirá el código después de la contraseña.

El código **no se envía por correo ni por SMS**: lo genera Google Authenticator en el teléfono.

La sesión solo se crea después de verificar el código MFA.

## Funcionalidades

- Registro de clientes e inicio de sesión.
- Verificación en dos pasos con Google Authenticator (TOTP).
- Recuperación de contraseña (verificación local por correo registrado).
- Sesión persistente con `localStorage`.
- Catálogo con 6 productos base, búsqueda y filtros por categoría.
- Carrito con cantidades, subtotales, total y opción de vaciar.
- Panel de administrador para gestionar productos.
- Asesor virtual con respuestas por reglas: hogar, negocio, presupuesto, pagos, envíos y garantías.
- Diseño responsive en bienvenida, acceso y tienda.

## Estructura

| Archivo | Función |
|---|---|
| `bienvenida.html` / `.css` | Página de bienvenida. |
| `acceso.html` / `.css` | Formularios de login, registro, recuperación y MFA. |
| `acceso.js` | Registro, login, recuperación, MFA TOTP y administrador inicial. |
| `auth.js` | Control de sesión y roles (`admin` / `cliente`). |
| `qrcode.min.js` | Generación local del código QR de Google Authenticator. |
| `tienda.html` / `.css` | Tienda, catálogo, carrito, admin y chat. |
| `tienda.js` | Catálogo, carrito, panel admin, chatbot y navegación. |
| `server.js` | Servidor estático opcional con Express. |
| `fondopag.jpg` | Fondo de bienvenida y tienda. |
| `fondo-alerta360.png` | Fondo de la pantalla de acceso. |

## Datos guardados en el navegador

| Clave | Contenido |
|---|---|
| `alerta360_usuarios` | Usuarios registrados, administrador y secretos MFA. |
| `sesion` | Sesión activa. |
| `alerta360_productos` | Catálogo modificado por el administrador. |
| `alerta360_carrito` | Productos del carrito. |

Para reiniciar la aplicación (incluido el MFA configurado), borra esas claves desde las herramientas de desarrollo del navegador o ejecuta en la consola:

```js
localStorage.clear();
location.reload();
```

## Nota de seguridad

Este proyecto es una demostración académica. Las contraseñas y los secretos MFA se guardan en `localStorage`, por lo que **no debe usarse en producción** sin implementar un backend con contraseñas cifradas, secretos MFA protegidos, sesiones reales y validación del lado del servidor.
