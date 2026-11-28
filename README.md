# Atlaz · Demo Maestra de Gestión y Facturación Electrónica

Demo para presentar en vivo (laptop y celular) a dueños de negocios en Perú:
punto de venta, boletas y facturas electrónicas, check-in de clientes, inventario, cobranzas y cierre de caja.
Funciona 100 % sin internet ni claves externas (datos de ejemplo en el navegador).

## 1. Requisitos
- **Node.js 20 o superior** → https://nodejs.org (descarga la versión LTS).

## 2. Correr la demo en tu computadora
```bash
cd atlaz-demo
npm install
npm run dev
```
Abre **http://localhost:3000** en el navegador.

Para verla en tu celular (misma red Wi-Fi):
```bash
npm run dev -- -H 0.0.0.0
```
y abre en el celular `http://IP-DE-TU-PC:3000` (la IP la ves con `ipconfig` en Windows).

Versión optimizada (más rápida para presentar):
```bash
npm run build
npm run start
```

## 3. Publicarla con un link (gratis)
1. Sube la carpeta a un repositorio de GitHub.
2. Entra a https://vercel.com, “Add New → Project”, elige el repositorio y pulsa **Deploy**.
3. Te da un link `https://tu-demo.vercel.app` para abrir en cualquier celular.

## 4. Guion rápido para la presentación
1. **Resumen del día** → ventas, Yape/Plin, alertas y acciones urgentes.
2. **Vender** → agrega productos, elige **Factura**, pulsa *Autocompletar ejemplo*, cobra con Yape → **Emitir** → comprobante con QR → **Enviar por WhatsApp**.
3. **Quita el internet** (botón verde *Online*) → vende igual → vuelve *Online* → **Sincronizar**.
4. **Cambia el rubro** (Ferretería / Gimnasio / Veterinaria) → todo cambia al instante.
5. **Gimnasio → Socios** → escribe `71234568` → socio vencido en rojo → **Renovar plan** → queda en verde.
6. **Rol Cajero** → se ocultan utilidades y márgenes; anular pide el **PIN del dueño: `1234`**.
7. **Cierre de Caja Hoy** → resumen por Efectivo, Yape, Plin y Tarjeta → copiar a WhatsApp.
8. **Comprobantes → Exportar CSV** para el contador.

El botón ↺ de la barra superior reinicia la demo con datos nuevos.

## 5. Estructura
```
app/
  layout.tsx            Metadatos, idioma es-PE
  page.tsx              Carga la demo solo en el navegador
  globals.css           Colores de marca (Tailwind v4) y estilos de impresión
  icon.svg              Favicon Atlaz
components/
  DemoApp.tsx           Estructura: barra superior, menú lateral / inferior
  TopBar.tsx            Rubro, rol, conexión/cola offline, cierre de caja
  Dashboard.tsx         KPIs, gráfico 7 días, acciones urgentes
  Pos.tsx               Punto de venta + boleta/factura + IGV
  ReceiptModal.tsx      Ticket electrónico con QR y envío por WhatsApp
  Clients.tsx           Check-in / consulta express, semáforo, recordatorios
  Inventory.tsx         Inventario, mermas y cuentas por cobrar
  History.tsx           Historial, anulación con PIN, exportar CSV
  CashClose.tsx         Cierre de caja
  PayModal.tsx, Qr.tsx, Logo.tsx, ui.tsx   Componentes reutilizables
lib/
  types.ts              Modelos de datos (Producto, Cliente, Comprobante…)
  seed.ts               Datos de ejemplo por rubro
  store.tsx             Estado global y TODAS las operaciones (emitir, anular, stock…)
  utils.ts              IGV, soles, fechas, WhatsApp, CSV
  numberToWords.ts      “SON: CIEN CON 00/100 SOLES”
  services/billing.ts   Proveedor de facturación (Demo ↔ PSE/OSE real)
  services/lookup.ts    Consulta DNI/RUC de prueba
```

## 6. Pasar a producción (siguiente fase)
**Supabase (base de datos y login):**
1. Crea las tablas `businesses`, `products`, `clients`, `receipts`, `receipt_items`, `abonos`, `mermas` con los mismos campos de `lib/types.ts`, y activa Row Level Security por `business_id`.
2. En `lib/store.tsx`, cada función (`emit`, `addStock`, `registerAbono`, etc.) ya concentra la lógica: agrega ahí la llamada a Supabase y carga los datos iniciales desde la base en lugar de `createSeed`.
3. Usa Supabase Auth para los roles Dueño / Cajero.

**Facturación electrónica real (PSE/OSE):**
1. Contrata un PSE/OSE autorizado por SUNAT y obtén su token de API.
2. Crea `app/api/billing/route.ts` que reciba el comprobante y lo envíe al PSE (el token va en variables de entorno del servidor, nunca en el navegador).
3. En `lib/services/billing.ts` implementa `PseBillingProvider` (ya hay un esqueleto comentado) y cámbialo en `billingProvider`.
4. Reemplaza el QR de demostración por el QR oficial con la librería `qrcode`.

> Esta es una **demo comercial**: los comprobantes son simulados y no tienen validez ante SUNAT.
