# Servidor MCP de Numis (HU-81)

Le permite a Claude (Desktop o Code) **consultar tus finanzas de Numis**. Por ejemplo:

> "¿Cuánto gasté en antojos este mes comparado con noviembre?"
> "¿Cómo voy con la meta del viaje?"

Corre en tu computador y **solo lee**: no puede crear, cambiar ni borrar nada.

## Herramientas

| Herramienta | Qué responde |
|---|---|
| `resumen_periodo(periodo, fecha?)` | Ingresos, gastos, neto, promedio diario, top 5 categorías y comparación con el periodo anterior |
| `buscar_movimientos(texto?, categoria?, tipo?, desde?, hasta?, limite?)` | Movimientos que coinciden, cuántos son y su suma |
| `estado_metas()` | Progreso, lo que falta y cuánto ahorrar por día, semana o mes |
| `saldos()` | Saldo de cada bolsillo y el total |

Los cálculos son los mismos de la app (`packages/shared/src/calc`).

## Cómo conectarlo (paso a paso)

1. **Crea un token** en la web de Numis, en "Conectar con Claude". Cópialo: empieza por `nmx_` y solo se muestra una vez.
   Mientras esa pantalla no exista, se puede crear desde la consola del navegador con la sesión abierta en la web:
   `await (await fetch('/api/v1/web/tokens', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Claude del PC' }) })).json()`
2. **Compila** el servidor, desde la raíz del repo:
   ```bash
   pnpm --filter @numis/mcp build
   ```
   Queda en `apps/mcp/dist/numis-mcp.mjs` (un solo archivo, sin dependencias).
3. **Regístralo en Claude**:
   - **Claude Code:**
     ```bash
     claude mcp add numis --scope user -e NUMIS_TOKEN=nmx_TU_TOKEN -- node C:/ruta/a/Numis/apps/mcp/dist/numis-mcp.mjs
     ```
   - **Claude Desktop:** abre Configuración › Desarrollador › Editar configuración y agrega:
     ```json
     {
       "mcpServers": {
         "numis": {
           "command": "node",
           "args": ["C:/ruta/a/Numis/apps/mcp/dist/numis-mcp.mjs"],
           "env": { "NUMIS_TOKEN": "nmx_TU_TOKEN" }
         }
       }
     }
     ```
     Reinicia Claude Desktop.
4. Pregúntale algo a Claude sobre tus finanzas.

`NUMIS_API_URL` es opcional. Por defecto apunta a `https://numis-drab.vercel.app`; para la API local usa `http://localhost:3000`.

## Seguridad

- El token **solo lee**. Si lo pierdes, revócalo en la web y deja de servir al instante.
- En el servidor solo se guarda el hash SHA-256 del token, nunca el token.
- No subas tu configuración con el token a ningún repositorio.
- Las fechas y los periodos usan la zona horaria de tu computador.
