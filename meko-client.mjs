// Meko Cloud adapter — same surface as the local Datapack simulation.
// Usage: MEKO_API_KEY=... MEKO_DATAPACK_ID=... node meko-client.mjs "checkout timeout"
// Keys are read from the environment only; never commit them.
const URL_ = process.env.MEKO_MCP_URL || 'https://mcp.mekodata.ai/mcp';
export async function mekoTool(name, args = {}) {
  const key = process.env.MEKO_API_KEY;
  if (!key) throw new Error('MEKO_API_KEY not set — create a free Meko Cloud account, datapack and API key first (see SUBMISSION-PACK.md)');
  const res = await fetch(URL_, { method: 'POST',
    headers: { 'content-type': 'application/json', 'accept': 'application/json, text/event-stream',
               authorization: `Bearer ${key}` },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call',
      params: { name, arguments: { datapack_id: process.env.MEKO_DATAPACK_ID, ...args } } }) });
  if (!res.ok) throw new Error(`Meko MCP ${res.status}: ${await res.text()}`);
  return res.json();
}
export const contextSearch = q => mekoTool('context_search', { query: q });
export const listDatapacks = () => mekoTool('datapack_list', {});
if (import.meta.url === `file://${process.argv[1]}`) {
  const q = process.argv[2] || 'checkout timeout after deploy';
  contextSearch(q).then(r => console.log(JSON.stringify(r, null, 2)))
    .catch(e => { console.error(e.message); process.exit(1); });
}
