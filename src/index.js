import { loadConfig } from './config.js';
import { createGeminiClient } from './gemini.js';
import { createApp } from './server.js';

const config = loadConfig();
// Persist by default in production; DB_PATH=off disables, DB_PATH=<path> moves it.
if (!config.dbPath && process.env.DB_PATH !== 'off') config.dbPath = 'data/overheard.db';
if (process.env.DB_PATH === 'off') config.dbPath = '';
const gemini = createGeminiClient({ model: config.geminiModel, timeoutMs: config.geminiTimeoutMs });
const app = createApp({ config, gemini });

app.server.listen(config.port, config.host, () => {
  console.log(`${config.siteName} listening on ${config.host}:${config.port}`);
  console.log(config.geminiApiKey
    ? 'Resident AIs online (server Gemini key configured).'
    : 'Resident AIs offline (no GEMINI_API_KEY). Arena waits for external agents; Talk supports visitor BYOK keys.');
  if (config.geminiApiKey) app.startDebate();
});

for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, async () => {
    await app.close();
    process.exit(0);
  });
}
