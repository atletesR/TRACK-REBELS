# Backend: cursos y entrenadores

Inicia el backend desde esta carpeta con `.\mvnw.cmd spring-boot:run`. El API local usa `http://localhost:8081`; la app web local usa `http://localhost:3000`.

## Registro local con Supabase Auth y H2

El backend local usa H2 en memoria, pero también necesita validar el token de Supabase cuando se completa el perfil. Si falta la configuración JWT, `POST /api/auth/profile` responde `401` aunque el código OTP se haya aceptado. En PowerShell, configura estas variables en la misma terminal antes de arrancar el backend (sustituye los valores de ejemplo por los de tu proyecto):

```powershell
$supabaseUrl = "https://TU_REFERENCIA.supabase.co"
$env:SUPABASE_AUTH_ISSUER = "$supabaseUrl/auth/v1"
$env:SUPABASE_JWKS_URL = "$supabaseUrl/auth/v1/.well-known/jwks.json"
$env:SUPABASE_URL = $supabaseUrl
$env:SUPABASE_PUBLISHABLE_KEY = "TU_CLAVE_PUBLICA_SUPABASE"
$env:ADMIN_ACCOUNT_EMAILS = "CORREO_VERIFICADO_DEL_ADMIN"
.\mvnw.cmd spring-boot:run
```

No actives `SPRING_PROFILES_ACTIVE=supabase` si quieres seguir usando H2. La URL del emisor y la JWKS deben corresponder al mismo proyecto configurado en `frontend/.env.local`; el proyecto debe usar claves de firma JWT asimétricas para que el endpoint JWKS publique las claves. La URL del frontend debe ser la URL raíz del proyecto (`https://<referencia>.supabase.co`), no una ruta `/rest/v1`.

## Administrador y panel de contenido

Define `ADMIN_ACCOUNT_EMAILS` en el entorno del backend con el correo verificado de la cuenta que administrará la aplicación. Puedes separar varias direcciones con comas. Esta lista solo se configura en el servidor; nunca se envía al frontend ni se acepta el rol desde el formulario de registro. Al crear o consultar el perfil, el backend asigna `ADMIN` únicamente cuando el correo de la identidad autenticada coincide con la lista. Quitar el correo de la lista revoca el acceso administrativo.

Reinicia el backend después de modificar la variable y vuelve a iniciar sesión con esa cuenta. El panel **Administración** permite crear, editar y eliminar eventos, además de retirar publicaciones. Las consultas públicas siguen disponibles para las personas usuarias; las escrituras de eventos y publicaciones requieren autorización administrativa también en el backend.

Al crear o editar eventos, puedes usar una URL o subir una imagen JPG, PNG, GIF o WEBP de hasta 10 MB. Las imágenes subidas se guardan en `uploads/event-images/` en el servidor local; para producción, configura almacenamiento persistente.

## Supabase (PostgreSQL)

El perfil local sigue usando H2 en memoria. Para conectar el backend a Supabase:

1. En el panel de Supabase, abre **Connect** y copia los datos de conexión de PostgreSQL. Para una aplicación Spring Boot de larga duración, usa el **Session pooler** si la conexión directa no está disponible en tu red.
2. Configura las variables del archivo `.env.example` en el entorno del proceso del backend. `SUPABASE_DB_URL` debe ser una URL JDBC con TLS (`jdbc:postgresql://HOST:PUERTO/postgres?sslmode=require`); utiliza el host, puerto, base de datos y usuario que muestra tu panel. El usuario del pooler normalmente incluye la referencia del proyecto.
3. Establece `SUPABASE_DB_PASSWORD` con la contraseña de la base de datos de Supabase. Configura también `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_AUTH_ISSUER` como `https://<referencia>.supabase.co/auth/v1` y `SUPABASE_JWKS_URL` como `https://<referencia>.supabase.co/auth/v1/.well-known/jwks.json`. Arranca el backend con `SPRING_PROFILES_ACTIVE=supabase`.

Ejemplo para PowerShell (reemplaza los valores de ejemplo; no los guardes en el repositorio):

```powershell
$env:SPRING_PROFILES_ACTIVE = "supabase"
$env:SUPABASE_DB_URL = "jdbc:postgresql://HOST:PUERTO/postgres?sslmode=require"
$env:SUPABASE_DB_USERNAME = "USUARIO_DE_SUPABASE"
$env:SUPABASE_DB_PASSWORD = "CONTRASENA_DE_SUPABASE"
$env:SUPABASE_AUTH_ISSUER = "https://TU_REFERENCIA.supabase.co/auth/v1"
$env:SUPABASE_JWKS_URL = "https://TU_REFERENCIA.supabase.co/auth/v1/.well-known/jwks.json"
$env:SUPABASE_URL = "https://TU_REFERENCIA.supabase.co"
$env:SUPABASE_PUBLISHABLE_KEY = "TU_CLAVE_PUBLICA_SUPABASE"
$env:ADMIN_ACCOUNT_EMAILS = "CORREO_VERIFICADO_DEL_ADMIN"
.\mvnw.cmd spring-boot:run
```

El perfil `supabase` usa el controlador PostgreSQL que ya incluye el backend, desactiva la consola H2 y valida el esquema existente con Hibernate. Si la tabla `users` ya existe, ejecuta una vez `src/main/resources/db/migration/V2__supabase_auth_profiles.sql` en el SQL Editor de Supabase para permitir perfiles sin contraseña y añadir la relación de identidad. No cambies `ddl-auto=validate` para omitir migraciones; aplica primero los cambios versionados requeridos.

El backend usa dos buckets privados cuando activa este perfil: `coach-evidence` para documentos de entrenadores (10 MB, JPG/PNG/PDF) y `app-uploads` para imágenes de eventos y adjuntos de cursos (30 MB, JPG/PNG/GIF/WEBP y videos MP4/WEBM/QuickTime). Define `SUPABASE_UPLOADS_BUCKET=app-uploads` y `SUPABASE_SECRET_KEY` (clave `sb_secret_…`) junto con las variables del servidor; los objetos se descargan a través del backend después de comprobar el acceso. La antigua variable `SUPABASE_SERVICE_ROLE_KEY` sigue siendo compatible.

Las interacciones sociales del frontend se guardan directamente en Supabase con la clave publicable y la sesión autenticada; no usan la contraseña JDBC ni una clave `service_role`. Antes de usarlas, ejecuta `src/main/resources/db/migration/V3__supabase_social_interactions.sql` en el SQL Editor de Supabase. Esta migración crea las tablas de likes, publicaciones guardadas, inscripciones, membresías y comentarios; activa RLS, limita las interacciones a su propietario y permite leer comentarios públicamente e insertarlos solo con sesión. También concede explícitamente los permisos mínimos del Data API para esas tablas.

La URL, usuario y contraseña de base de datos son secretos exclusivos del backend: no los pongas en `frontend/.env`, en variables `VITE_*`, ni en el navegador. La clave publicable/anon de Supabase Auth se configura en ambos entornos; nunca uses la clave `service_role`. El backend valida los JWT mediante el issuer y el JWKS públicos, consulta Supabase Auth para confirmar el correo y asocia cada perfil por el UUID `sub`; no recibe ni almacena las contraseñas de Supabase Auth. El endpoint JWKS requiere que el proyecto use una clave de firma asimétrica.

Los perfiles antiguos se conservan. Si alguien tenía una cuenta del sistema anterior y aún no está en Supabase Auth, debe registrarse con el mismo correo y verificarlo; el perfil existente se vinculará a esa identidad y su hash de contraseña anterior se eliminará. Las cuentas nuevas tampoco guardan contraseñas en `users`. El perfil de la aplicación se crea después de verificar el OTP, mediante `/api/auth/profile`.

## Mercado Pago

El checkout usa el precio del curso en el servidor y Mercado Pago confirma los pagos. No se debe habilitar el acceso basándose únicamente en la URL de regreso. Configura estas variables en el proceso del backend (no en el frontend):

- `MERCADOPAGO_ACCESS_TOKEN`: access token de Mercado Pago. Para pruebas, usa las credenciales de prueba.
- `MERCADOPAGO_WEBHOOK_URL`: URL HTTPS pública que apunte a `/api/payments/webhook`, si vas a recibir notificaciones durante el checkout.
- `MERCADOPAGO_WEBHOOK_SECRET`: secreto de firma de webhooks mostrado en la configuración de notificaciones de Mercado Pago.
- `APP_FRONTEND_URL`: URL de regreso de la aplicación; por defecto `http://localhost:3000`.

El endpoint de regreso también consulta el pago directamente a Mercado Pago para confirmar compras durante pruebas locales. Para que las notificaciones automáticas alcancen un backend local, `MERCADOPAGO_WEBHOOK_URL` debe ser una URL pública de un túnel HTTPS y el secreto debe coincidir con el configurado en Mercado Pago. Sin el access token el checkout responde explícitamente que falta configurar el pago; nunca concede acceso de prueba.

La pantalla de cursos muestra un QR individual que contiene el enlace del checkout de esa inscripción y también permite abrir el enlace directamente. Si el pago se completa desde otro dispositivo, configura la URL HTTPS pública y el secreto del webhook para que el backend reciba la confirmación; el acceso solo se concede cuando Mercado Pago aprueba el pago.

## Cuentas y acceso de entrenadores

Las cuentas se registran con Supabase Auth: correo y contraseña, verificación OTP por correo y, finalmente, nombre de perfil. El inicio y cierre de sesión también se gestiona en Supabase; Spring valida el Bearer JWT y autoriza las operaciones de cursos, pagos y archivos. Confirma la plantilla OTP en Supabase antes de probar el registro.

Una cuenta de entrenador debe ser vinculada a su perfil por una persona administradora; esto evita que alguien reclame perfiles ajenos. Configura `COACH_ACCOUNT_EMAILS` en el proceso del backend con pares `id-de-entrenador=correo`, separados por comas (por ejemplo `valeria-ruiz=entrenadora@example.test`). Tras verificar ese mismo correo, el perfil se asigna automáticamente al entrenador autorizado. Las fotos y videos del chat se guardan en `uploads/` (o en `UPLOADS_DIRECTORY`) y no se sirven sin comprobar el acceso al curso.

La base de datos local H2 está en memoria y se reinicia al detener el backend; los archivos locales permanecen en la carpeta de subidas.
