# Cafetería Cool · Venta Rápida (Solana Actions & Blinks)

Proyecto práctico del Taller 5 de WayLearn (*Acciones y parpadeos de Solana · Venta rápida*) en **Solana Devnet**.

## Flujo de operación
1. **GET (`/api/actions/venta-rapida`)**: Describe la Action y devuelve los metadatos de la tarjeta (ícono, título, descripción y opciones de venta rápida).
2. **POST (`/api/actions/venta-rapida`)**: Recibe la llave pública del firmante (`account`), construye la transacción con las instrucciones de transferencia y registro (`Memo`), y la devuelve serializada en Base64 sin firmar.
3. **Firma y ejecución**: La wallet (Solflare o Phantom) firma y envía la transacción en Devnet; luego se verifica en Solana Explorer y en el historial de la app.
4. **Descubrimiento (`public/actions.json`)**: Define las rutas públicas habilitadas como Action sin conceder permisos de escritura por el simple hecho de compartir el enlace.

## Ejecución local
```bash
npm install
npm run dev:server
npm run dev:client
