# Never Twice — ContextCon entry
Theme 02 (Never Solve It Twice), also built for 07 (Show Your Work) and 08 (Fewer Tokens).
Three coding agents share one Meko datapack. Fixes start private, are promoted to shared
knowledge only after a passing regression test, and every later agent must
`context_search` before solving. Decision traces answer "why did the agent do that?"
in one click; the token benchmark is measured on real payloads in the demo.
## Run
Open `index.html` / GitHub Pages demo → Run the 3-agent demo → Run token benchmark.
Demo uses a local datapack simulation with the same surface as Meko MCP.
## Live Meko
1. Free account at cloud.mekodata.ai, create a datapack, API key in Settings > API Keys.
2. `MEKO_API_KEY=... MEKO_DATAPACK_ID=... node meko-client.mjs "checkout timeout"`
   (MCP endpoint https://mcp.mekodata.ai/mcp; keys via env only, never committed.)
## Meko usage (30% criterion)
Conversations recorded verbatim; memory private→shared with provenance; knowledge
hybrid-searched with memory; decision traces with relevance + tokens; versioned
artifacts (patch + regression test). Governance: promotion gate + decay flags.
## Benchmark method & caveats
Baseline stuffs full incident history (×12 corpus) into every prompt; Never Twice
sends only the context_search slice. Tokens ≈ chars/4, stated openly; same top hit
required on every query. Reproduce: `node test.mjs` prints saved %.
