# Que tal Polo Desktop — versión 0.2.0

## Novedades de esta versión
- Nuevo módulo **Clientes**: registro, edición, contacto, dirección, notas e historial comercial.
- Cotizaciones comerciales: guarda cada cotización con código, cliente, fecha, vigencia, cantidades, importes y una copia de la configuración/cálculos utilizados.
- El PDF de cotización conserva su formato detallado. Los dos formatos de PDF (detallado con medidas DTF y resumen por código de producto/talla sin medidas) están disponibles en el historial de **Ventas**.
- La pestaña **Preview** incluye el diagrama de la prenda con ancho, largo y manga, tabla de medidas para adulto en corte Normal y Oversize, y principios de diseño. Las medidas infantiles quedan pendientes de registrar. La referencia DTF anterior se conserva en una tabla separada de las dimensiones físicas de la prenda.
- Hay un portal web independiente en [web-portal/](./web-portal/) para Cotizaciones, Venta rápida y Preview. Está diseñado para Vercel y Supabase Auth; usa datos manuales y no lee ni modifica SQLite, costos o existencias. Requiere crear el proyecto/cuentas de Supabase y configurar las variables antes de publicar.
- En el detalle de una cotización puedes agregar varios diseños al mismo polo; el costo del polo se cuenta una vez y el DTF suma todos los diseños. También puedes elegir qué calidades incluir en el reporte sin borrar sus costos configurados.
- Conversión de cotización a pedido, conservando la referencia y el detalle original.
- Módulo **Pedidos**: seguimiento por estados (Por iniciar, En diseño, En impresión, En confección, Control de calidad, Listo para entrega, Entregado y Cancelado).
- Historial de cotizaciones y pedidos por cliente.
- Historial por cliente con ventas, cotizaciones y pedidos; ventas antiguas también se enlazan si el nombre coincide.
- Filtros de periodo, cliente y estado en los registros de ventas, cotizaciones y pedidos; inventario filtra por variante y disponibilidad. Resultados permite filtrar por periodo y cliente.
- En Resultados se configura una meta mensual para ver cuánto falta vender. Las cifras de recuperación de inversión son acumuladas y no cambian con los filtros del reporte.
- Integración de inventario con precios y cotizaciones: el combo **Tipo de polo** incluye variantes del inventario y carga su costo; editar ese costo actualiza la variante, y el precio recomendado puede guardarse allí. En cotizaciones, el costo de la variante alimenta la primera calidad de referencia y se muestran sus existencias.
- Inventario con combos de gramaje (20/1, 30/1, 24/1), corte (Normal, Oversize, Princesa) y talla (2, 4, 6, 8, S, M, L, XL, 2XL, 3XL, 4XL). Las tallas grandes también están disponibles en los costos por talla de las cotizaciones; al vincular una variante, la primera calidad usa el costo y muestra las existencias de esa talla. Los productos anteriores se conservan; sus nuevos campos quedan vacíos hasta que se editen.
- Registro de ventas con carga automática de precio/costo desde inventario, comprobante interno imprimible/PDF y acceso a WhatsApp con el resumen de compra.
- Semáforo editable de pago **Pendiente/Pagado** en el historial de ventas y en Pedidos; el seguimiento de pedidos incluye el estado **Enviado**.
- Las boletas muestran el contacto del negocio +51 991 585 760. Para WhatsApp, registra el teléfono del cliente en Clientes o en la venta; el mensaje se abre en la cuenta de WhatsApp activa y el PDF debe adjuntarse manualmente.
- Los nuevos datos se guardan dentro del estado local de Que tal Polo en SQLite (sin conexión a Internet).
- Se conservan las fórmulas de la calculadora y `packDesigns()`; al actualizar inventario, `calc()` puede recibir el costo unitario de la variante seleccionada.

## Requisitos
- Windows 10/11 de 64 bits.
- Node.js instalado para preparar/ejecutar el proyecto.
- La aplicación funciona localmente; no requiere Internet durante el uso normal.

## Instalar / actualizar desde el proyecto
1. Cierra Que tal Polo si está abierto.
2. Descomprime este ZIP en una carpeta nueva.
3. Abre una terminal en la carpeta `DeTalPalo_Desktop`.
4. Ejecuta `npm install` (en esta versión del proyecto, si ya tienes dependencias instaladas, puedes ejecutar igualmente el comando para verificar).
5. Ejecuta `npm start`.

**Importante:** la base de datos existente se encuentra en la carpeta de datos de Electron, no dentro del ZIP. No borres ni reemplaces esa carpeta. Al abrir esta versión, los nuevos apartados se agregan al estado existente sin reinicializar los datos anteriores. Aun así, realiza un respaldo desde el botón de respaldo de la aplicación antes de actualizar.

## Flujo recomendado
1. Entra a **Clientes** y registra tus clientes.
2. En **Cotizaciones**, selecciona el cliente registrado (o escribe un cliente ocasional), agrega uno o más diseños por polo, marca las calidades que quieres enviar y pulsa **Guardar cotización**.
3. En el registro de cotizaciones, pulsa **Convertir en pedido**.
4. En **Pedidos**, actualiza el estado de producción a medida que avanza el trabajo.
5. En **Clientes**, abre **Historial** para consultar cotizaciones y pedidos relacionados.
6. En **Precio**, selecciona la variante desde el combo **Tipo de polo** para cargar/sincronizar su costo; luego guarda en ella el precio recomendado.
7. En **Inventario**, registra cada variante en su talla real, incluidas 2XL, 3XL y 4XL. En **Cotizaciones**, vincula cada línea con esa variante para usar su costo en la primera calidad (las demás conservan sus costos configurados) y consultar existencias; las cotizaciones no reservan ni descuentan stock.
8. En **Ventas**, elige una variante para cargar su precio y costo; al guardar la venta se descuenta stock. Desde el historial puedes imprimir un PDF detallado con códigos compactos por producto o un resumen por tallas, y abrir WhatsApp.

## Consideraciones
- El total de referencia del registro comercial corresponde a la primera calidad incluida en la cotización; el detalle completo de calidades y líneas queda guardado en la copia.
- Los pedidos nuevos se crean a partir de una cotización guardada; esto evita volver a ingresar los productos, tallas y cantidades.
- Los registros de ventas históricos no se convierten automáticamente en pedidos. Se mantienen intactos.
- La versión no modifica las fórmulas de precio ni los datos migrados anteriormente.
- El comprobante de venta es interno y no reemplaza una boleta electrónica tributaria. WhatsApp necesita conexión a Internet y no permite adjuntar automáticamente el PDF desde el enlace.
