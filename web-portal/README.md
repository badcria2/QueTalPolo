# Que tal Polo — portal web privado

Portal independiente para que el personal prepare cotizaciones y comprobantes rápidos desde Vercel. No reutiliza ni importa la base SQLite del programa de escritorio.

## Alcance y privacidad

- Incluye Cotizaciones, Venta rápida y Preview.
- Productos, colores, tallas, cantidades y costo base de cada polo se ingresan manualmente.
- La calculadora muestra un precio sugerido por polo y desglose de costos para Cotizaciones y Venta rápida. Usa la misma fórmula de escritorio: costo del polo + DTF por área con merma + mano de obra/empaque/otros; aplica margen y comisión/impuesto y redondea hacia arriba a S/ 0.10. El vendedor puede aplicar el sugerido o escribir otro precio.
- Los parámetros iniciales son DTF S/ 18 por metro, rollo de 58 cm, merma 3%, comisión/impuesto 3.5%, margen 40% y costos adicionales S/ 0. Son valores base editables, no se sincronizan con los ajustes actuales ni con el inventario de escritorio.
- Cotizaciones y comprobantes se generan en el navegador para imprimir o guardar como PDF. No se guarda historial ni se envían esos datos a una base de datos.
- Los costos y borradores existen solo en la sesión actual del navegador; no se guardan en el servidor.
- Venta rápida genera un comprobante interno; no registra una venta ni descuenta existencias.
- El portal no contiene catálogo, costos guardados, niveles de stock, credenciales de servicio ni acceso a la app Electron.
- El acceso del personal usa Supabase Auth. Crea cuentas desde el panel de Supabase y desactiva el registro público.

## Preparar Supabase Auth

1. Crea un proyecto en Supabase.
2. En **Authentication → Providers → Email**, permite inicio con correo y contraseña y desactiva los registros públicos.
3. En **Authentication → Users**, crea una cuenta individual para cada persona autorizada.
4. Copia la Project URL y la clave pública `anon`/publishable. Nunca uses ni publiques `service_role`.

No hace falta crear tablas o base de datos para guardar cotizaciones: la opción elegida es solo PDF.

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

El proyecto incluye encabezados de seguridad en `vercel.json`. La clave pública de Supabase se usa únicamente para Auth; el portal no invoca la base de datos.

## Pruebas

```powershell
npm test
npm run build
```
