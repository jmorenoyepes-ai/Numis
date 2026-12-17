import type { NumisData } from './tools';

/** GET /api/v1/mcp/data with the personal token. Messages in Spanish because Claude shows them. */
export async function fetchNumisData(apiUrl: string, token: string, fetcher: typeof fetch = fetch): Promise<NumisData> {
  let response: Response;
  try {
    response = await fetcher(`${apiUrl}/api/v1/mcp/data`, { headers: { authorization: `Bearer ${token}` } });
  } catch {
    throw new Error(`No pude conectarme con Numis en ${apiUrl}. Revisa tu internet.`);
  }
  if (response.status === 401) throw new Error('El token de Numis no sirve o fue revocado. Crea otro en la web.');
  if (response.status === 429) throw new Error('Demasiados intentos. Espera un minuto.');
  if (!response.ok) throw new Error(`Numis respondió ${response.status}. Intenta más tarde.`);
  const body = (await response.json()) as Partial<NumisData>;
  return {
    pockets: body.pockets ?? [],
    categories: body.categories ?? [],
    goals: body.goals ?? [],
    transactions: body.transactions ?? [],
  };
}
