# Publicar Track Rebels gratis

La configuración prepara Vercel para el frontend y Render para el backend; Supabase conserva la autenticación, la base de datos y los documentos privados. Los subdominios gratuitos (`vercel.app` y `onrender.com`) no son un dominio propio registrado.

## Antes de empezar

1. El código ya está publicado en GitHub en `atletesR/TRACK-REBELS`. Esto no conecta automáticamente el repositorio a Vercel: debes autorizar la aplicación de Vercel para GitHub (ver los pasos de abajo).
2. En Supabase crea un bucket **privado** llamado `coach-evidence`, con límite de 10 MB y tipos permitidos `image/jpeg`, `image/png` y `application/pdf`.
3. En Supabase crea otro bucket **privado** llamado `app-uploads`, con límite de 30 MB y tipos permitidos `image/jpeg`, `image/png`, `image/gif`, `image/webp`, `video/mp4`, `video/webm` y `video/quicktime`.
4. En el SQL Editor de Supabase ejecuta `backend/src/main/resources/db/migration/V4__coach_applications.sql`.
5. Ten a mano la URL y la clave pública de Supabase, sus datos de conexión a PostgreSQL y el correo de cada administrador. Configura la URL del sitio y la URL de redirección de autenticación con el subdominio de Vercel.

## Despliegue inicial

1. En Vercel, pulsa **Add New → Project** (o **New Project**) y busca `atletesR/TRACK-REBELS` bajo **Import Git Repository**.
   - Si aparece **Install** o te indica que GitHub no está conectado, pulsa **Install**. En GitHub autoriza **Vercel** para la cuenta `atletesR`; puedes dar acceso solo a `TRACK-REBELS` o a todos los repositorios. Regresa a Vercel y actualiza la lista.
   - Si Vercel ya muestra el repositorio, pulsa **Import**.
2. Para el frontend, configura la raíz del proyecto como `frontend`. Usa `npm run build` y `dist`.
3. En Vercel configura `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` con los valores públicos de Supabase. Configura temporalmente `VITE_API_BASE_URL` con la URL prevista del servicio Render, sin `/` final.
4. Importa el mismo repositorio en Render como Blueprint; detectará `render.yaml` y construirá el backend desde `backend/Dockerfile`.
5. Completa las variables solicitadas por Render. En `APP_FRONTEND_URL` pon el origen exacto de Vercel, por ejemplo `https://track-rebels.vercel.app` (sin ruta ni `/` final). No compartas la clave de servicio de Supabase.
6. Cuando Render muestre la URL definitiva del backend, actualiza `VITE_API_BASE_URL` en Vercel y vuelve a desplegar el frontend.
7. Comprueba que `https://<servicio>.onrender.com/health` responde `{"status":"ok"}` y prueba registro, inicio de sesión y envío de una solicitud de entrenador.

Los nombres de ejemplo pueden estar ocupados. Si cambias el subdominio, actualiza `APP_FRONTEND_URL` en Render y `VITE_API_BASE_URL` en Vercel.

Guías oficiales: [Blueprints de Render](https://render.com/docs/blueprint-spec), [configuración de Vercel](https://vercel.com/docs/project-configuration/vercel-json) y [descargas privadas de Supabase Storage](https://supabase.com/docs/guides/storage/serving/downloads).

## Desplegar el backend en Vercel

Vercel ofrece el runtime de contenedores en beta. El backend usa el `Dockerfile` de `backend/` y necesita un proyecto Vercel independiente del frontend:

1. Importa el mismo repositorio como otro proyecto en Vercel y establece **Root Directory** en `backend`. El `vercel.json` de esa carpeta selecciona el runtime Container.
2. Configura las variables del backend indicadas abajo, usando `SPRING_PROFILES_ACTIVE=supabase`, `SUPABASE_UPLOADS_BUCKET=app-uploads` y `APP_FRONTEND_URL` con el origen real del frontend.
3. Cuando la URL del proyecto Vercel esté disponible, actualiza `VITE_API_BASE_URL` del proyecto frontend con esa URL y vuelve a desplegar el frontend.
4. Comprueba `https://<proyecto-backend>.vercel.app/health`. Los documentos, imágenes y adjuntos se guardan en buckets privados de Supabase, no en el disco efímero del contenedor.

Vercel Container está en beta y tiene límites y precios propios; revisa la documentación vigente antes de producción.

## Variables de entorno

| Servicio | Variable | Valor |
|---|---|---|
| Vercel frontend | `VITE_API_BASE_URL` | URL HTTPS del backend (Render o Vercel), sin `/` final |
| Vercel | `VITE_SUPABASE_URL` | URL del proyecto Supabase |
| Vercel | `VITE_SUPABASE_ANON_KEY` | Clave pública `publishable`/`anon` |
| Render / Vercel backend | `SPRING_PROFILES_ACTIVE` | `supabase` (ya definido en `render.yaml`) |
| Render / Vercel backend | `SUPABASE_DB_URL` | URL JDBC PostgreSQL con TLS; usa el pooler de sesión si la conexión directa no es accesible |
| Render / Vercel backend | `SUPABASE_DB_USERNAME`, `SUPABASE_DB_PASSWORD` | Credenciales PostgreSQL de Supabase |
| Render / Vercel backend | `SUPABASE_URL` | URL del proyecto Supabase |
| Render / Vercel backend | `SUPABASE_AUTH_ISSUER` | `https://<ref>.supabase.co/auth/v1` |
| Render / Vercel backend | `SUPABASE_JWKS_URL` | `https://<ref>.supabase.co/auth/v1/.well-known/jwks.json` |
| Render / Vercel backend | `SUPABASE_PUBLISHABLE_KEY` | Clave pública de Supabase |
| Render / Vercel backend | `SUPABASE_SECRET_KEY` | Clave `sb_secret_…`; solo en backend |
| Render / Vercel backend | `SUPABASE_STORAGE_BUCKET` | `coach-evidence` |
| Render / Vercel backend | `SUPABASE_UPLOADS_BUCKET` | `app-uploads` |
| Render / Vercel backend | `APP_FRONTEND_URL` | Origen exacto de Vercel |
| Render / Vercel backend | `ADMIN_ACCOUNT_EMAILS` | Correos separados por coma de las cuentas administradoras |
| Vercel backend | `PORT` | `80` (puerto del contenedor) |

Render también solicita las variables de Mercado Pago del Blueprint; en Vercel backend son opcionales. Si no activas pagos, déjalas vacías; para aceptar pagos, configura credenciales y webhook antes de habilitarlos.

## Límites del plan gratuito

- Render Free duerme tras un periodo sin tráfico y puede tardar en responder al primer acceso. El filesystem local no es persistente; los archivos se guardan en buckets privados de Supabase.
- Supabase Free puede pausar proyectos inactivos y tiene límites de uso. Revisa los límites vigentes antes de lanzar a usuarios.
- No pongas `SUPABASE_SECRET_KEY` en el proyecto Vercel del frontend, en `frontend/.env*` ni en el repositorio. El backend también conserva compatibilidad con la antigua variable `SUPABASE_SERVICE_ROLE_KEY`.
