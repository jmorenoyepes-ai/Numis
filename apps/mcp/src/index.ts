#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { fetchNumisData } from './api';
import { balances, goalsState, periodSummary, searchMovements, type NumisData } from './tools';

/*
 * Numis MCP server (HU-81, docs/15 › B1). Runs on the user's computer over stdio, so Claude
 * Desktop or Claude Code can ask about their finances. Read only: it uses a personal token
 * created in the web panel (NUMIS_TOKEN) and never writes.
 */

const token = process.env.NUMIS_TOKEN ?? '';
const apiUrl = (process.env.NUMIS_API_URL ?? 'https://numis-drab.vercel.app').replace(/\/+$/, '');

if (!token.startsWith('nmx_')) {
  console.error('Falta NUMIS_TOKEN. Créalo en la web de Numis › Conectar con Claude y ponlo en la configuración del servidor MCP.');
  process.exit(1);
}

// One download per minute at most: Claude often calls several tools in a row.
let cache: { at: number; data: NumisData } | null = null;
async function data(): Promise<NumisData> {
  if (cache && Date.now() - cache.at < 60_000) return cache.data;
  cache = { at: Date.now(), data: await fetchNumisData(apiUrl, token) };
  return cache.data;
}

const reply = (value: unknown) => ({ content: [{ type: 'text' as const, text: JSON.stringify(value, null, 2) }] });
const fail = (error: unknown) => ({
  isError: true,
  content: [{ type: 'text' as const, text: error instanceof Error ? error.message : 'Error desconocido' }],
});
const run = (fn: (d: NumisData) => unknown) => async () => {
  try {
    return reply(fn(await data()));
  } catch (error) {
    return fail(error);
  }
};

const fecha = z.string().regex(/^\d{4}-\d{2}(-\d{2})?$/).optional();
const server = new McpServer({ name: 'numis', version: '0.1.0' });
const readOnly = { readOnlyHint: true, openWorldHint: false };

server.registerTool(
  'resumen_periodo',
  {
    title: 'Resumen de un periodo',
    description:
      'Ingresos, gastos, neto, promedio diario, top 5 categorías de gasto y comparación con el periodo anterior. Montos en pesos colombianos enteros.',
    inputSchema: {
      periodo: z.enum(['day', 'week', 'month']).describe('day, week o month'),
      fecha: fecha.describe('Un día dentro del periodo: AAAA-MM-DD, o AAAA-MM para un mes. Vacío = hoy.'),
    },
    annotations: readOnly,
  },
  async ({ periodo, fecha: at }) => run((d) => periodSummary(d, periodo, at, new Date()))(),
);

server.registerTool(
  'buscar_movimientos',
  {
    title: 'Buscar movimientos',
    description:
      'Busca gastos e ingresos por texto de la nota, categoría, tipo y fechas. Devuelve cuántos hay, la suma neta y los más recientes.',
    inputSchema: {
      texto: z.string().max(60).optional().describe('Palabra en la nota o la categoría, p. ej. "empanadas"'),
      categoria: z.string().max(40).optional().describe('Nombre de la categoría, p. ej. "Comida"'),
      tipo: z.enum(['gasto', 'ingreso']).optional(),
      desde: fecha.describe('AAAA-MM-DD o AAAA-MM (incluido)'),
      hasta: fecha.describe('AAAA-MM-DD o AAAA-MM (incluido)'),
      limite: z.number().int().min(1).max(100).optional().describe('Máximo de movimientos a listar (20 si no se dice)'),
    },
    annotations: readOnly,
  },
  async (args) => run((d) => searchMovements(d, args, new Date()))(),
);

server.registerTool(
  'estado_metas',
  {
    title: 'Estado de las metas',
    description: 'Progreso, lo que falta y cuánto ahorrar por día, semana o mes para cada meta de ahorro.',
    annotations: readOnly,
  },
  run((d) => goalsState(d, new Date())),
);

server.registerTool(
  'saldos',
  {
    title: 'Saldos de los bolsillos',
    description: 'Saldo actual de cada bolsillo (efectivo, cuentas, Nequi…) y el total.',
    annotations: readOnly,
  },
  run((d) => balances(d)),
);

await server.connect(new StdioServerTransport());
