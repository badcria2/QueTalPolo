# Que tal Polo — portal web privado

Portal independiente para que el personal prepare cotizaciones desde Vercel. No reutiliza ni importa la base SQLite del programa de escritorio.

## Alcance y privacidad

- Incluye Cotizaciones y Preview. No incluye Venta rápida ni registra ventas; las ventas permanecen en la aplicación local.
- Las variantes de cotización se leen de `quote_catalog`, con solo modelo, gramaje, corte, color, talla y costo. Stock y precio del inventario no se importan ni se consultan.
- El precio sugerido usa costo del polo + DTF por área con merma + mano de obra/empaque/otros; aplica margen y comisión/impuesto y redondea hacia arriba a S/ 0.10. El vendedor puede aplicar el sugerido o editar el precio de venta.
- Los parámetros de cálculo se leen de `quote_pricing_settings`; no se fijan en el JavaScript del portal.
- Cada vendedor puede ajustar los parámetros para el cálculo actual; los cambios no se guardan en Supabase ni alteran los valores compartidos. Se pueden restablecer a los valores originales.
- Los usuarios autenticados pueden leer el catálogo y los parámetros para consultar el desglose. RLS no concede escritura a los vendedores; el administrador carga/actualiza los datos desde Supabase.
- Cotizaciones se generan en el navegador para imprimir o guardar como PDF. No se guarda historial ni se envían borradores a una base de datos; el PDF muestra precios de venta, no el desglose.
- El acceso del personal usa Supabase Auth. Crea cuentas desde el panel de Supabase y desactiva el registro público.

## Preparar Supabase Auth

1. Crea un proyecto en Supabase.
2. En **Authentication → Providers → Email**, permite inicio con correo y contraseña y desactiva los registros públicos.
3. En **Authentication → Users**, crea una cuenta individual para cada persona autorizada.
4. Copia la Project URL y la clave pública `anon`/publishable. Nunca uses ni publiques `service_role`.
5. Ejecuta `supabase/quote-catalog.sql` en el SQL Editor para crear las tablas con acceso de solo lectura para usuarios autenticados.
6. Agrega una fila con `id = 1` a `quote_pricing_settings`, con los parámetros vigentes de cálculo.
7. Importa a `quote_catalog` un CSV con estas columnas: `modelo`, `gramaje`, `corte`, `color`, `talla`, `costo`. No incluyas `stock`, `precio` ni ventas.

La clave única considera modelo, gramaje, corte, color y talla, sin distinguir mayúsculas/minúsculas. Corrige cualquier variante duplicada antes de importarla. La configuración SQL no incluye filas de costos.

## Ejecutar localmente

Desde esta carpeta:

1. Copia `.env.example` como `.env.local`.
2. Completa `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` con los datos públicos del proyecto.
3. Ejecuta `npm install`.
4. Ejecuta `npm run dev`.

Sin variables de Supabase, el portal muestra una indicación de configuración en vez del formulario de acceso.

## Publicar en Vercel

1. Importa el repositorio en Vercel y configura **Root Directory** como `web-portal`. No publiques la raíz del proyecto Electron.
2. Añade `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` como variables de entorno de Production y Preview.
3. Usa el comando de build `npm run build`; Vercel detecta Vite y publica `dist`.
4. En Supabase, configura la URL de producción del sitio y mantén desactivado el registro público.

También se puede publicar con Vercel CLI desde esta carpeta después de iniciar sesión en la cuenta:

```powershell
npm install
npm run build
npx vercel --prod
```

El proyecto incluye encabezados de seguridad en `vercel.json`. El portal usa la clave pública de Supabase para Auth y consultas de solo lectura con RLS; nunca incorpora una clave `service_role` ni datos de costos en el bundle.

## Pruebas

```powershell
npm test
npm run build
```
