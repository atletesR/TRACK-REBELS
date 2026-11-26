# Publicar Track Rebels gratis

La configuración prepara Vercel para el frontend y Render para el backend; Supabase conserva la autenticación, la base de datos y los documentos privados. Los subdominios gratuitos (`vercel.app` y `onrender.com`) no son un dominio propio registrado.

## Antes de empezar

1. Publica el proyecto en un repositorio GitHub. Este directorio de trabajo no tiene Git inicializado.
2. En Supabase crea un bucket **privado** llamado `coach-evidence`, con límite de 10 MB y tipos permitidos `image/jpeg`, `image/png` y `application/pdf`.
3. En el SQL Editor de Supabase ejecuta `backend/src/main/resources/db/migration/V4__coach_applications.sql`.
4. Ten a mano la URL y la clave pública de Supabase, sus datos de conexión a PostgreSQL y el correo de cada administrador. Configura la URL del sitio y la URL de redirección de autenticación con el subdominio de Vercel.

## Despliegue inicial

1. Importa el repositorio en Vercel y configura la raíz del proyecto como `frontend`. Usa `npm run build` y `dist`.
2. En Vercel configura `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` con los valores públicos de Supabase. Configura temporalmente `VITE_API_BASE_URL` con la URL prevista del servicio Render, sin `/` final.
3. Importa el mismo repositorio en Render como Blueprint; detectará `render.yaml` y construirá el backend desde `backend/Dockerfile`.
4. Completa las variables solicitadas por Render. En `APP_FRONTEND_URL` pon el origen exacto de Vercel, por ejemplo `https://track-rebels.vercel.app` (sin ruta ni `/` final). No compartas la clave de servicio de Supabase.
5. Cuando Render muestre la URL definitiva del backend, actualiza `VITE_API_BASE_URL` en Vercel y vuelve a desplegar el frontend.
6. Comprueba que `https://<servicio>.onrender.com/health` responde `{"status":"ok"}` y prueba registro, inicio de sesión y envío de una solicitud de entrenador.

Los nombres de ejemplo pueden estar ocupados. Si cambias el subdominio, actualiza `APP_FRONTEND_URL` en Render y `VITE_API_BASE_URL` en Vercel.

Guías oficiales: [Blueprints de Render](https://render.com/docs/blueprint-spec), [configuración de Vercel](https://vercel.com/docs/project-configuration/vercel-json) y [descargas privadas de Supabase Storage](https://supabase.com/docs/guides/storage/serving/downloads).

## Variables de entorno

| Servicio | Variable | Valor |
|---|---|---|
| Vercel | `VITE_API_BASE_URL` | URL HTTPS de Render, sin `/` final |
| Vercel | `VITE_SUPABASE_URL` | URL del proyecto Supabase |
| Vercel | `VITE_SUPABASE_ANON_KEY` | Clave pública `publishable`/`anon` |
| Render | `SPRING_PROFILES_ACTIVE` | `supabase` (ya definido en `render.yaml`) |
| Render | `SUPABASE_DB_URL` | URL JDBC PostgreSQL con TLS; usa el pooler de sesión si la conexión directa no es accesible |
| Render | `SUPABASE_DB_USERNAME`, `SUPABASE_DB_PASSWORD` | Credenciales PostgreSQL de Supabase |
| Render | `SUPABASE_URL` | URL del proyecto Supabase |
| Render | `SUPABASE_AUTH_ISSUER` | `https://<ref>.supabase.co/auth/v1` |
| Render | `SUPABASE_JWKS_URL` | `https://<ref>.supabase.co/auth/v1/.well-known/jwks.json` |
| Render | `SUPABASE_PUBLISHABLE_KEY` | Clave pública de Supabase |
| Render | `SUPABASE_SERVICE_ROLE_KEY` | Clave JWT `service_role` de servidor; solo en Render |
| Render | `SUPABASE_STORAGE_BUCKET` | `coach-evidence` |
| Render | `APP_FRONTEND_URL` | Origen exacto de Vercel |
| Render | `ADMIN_ACCOUNT_EMAILS` | Correos separados por coma de las cuentas administradoras |

Render también solicita las variables de Mercado Pago del Blueprint. Si no activas pagos, déjalas vacías; para aceptar pagos, configura credenciales y webhook antes de habilitarlos.

## Límites del plan gratuito

- Render Free duerme tras un periodo sin tráfico y puede tardar en responder al primer acceso. El filesystem local no es persistente; los documentos de acreditación se guardan en el bucket privado de Supabase.
- Supabase Free puede pausar proyectos inactivos y tiene límites de uso. Revisa los límites vigentes antes de lanzar a usuarios.
- No pongas la clave `SUPABASE_SERVICE_ROLE_KEY` en Vercel, en `frontend/.env*` ni en el repositorio.
