import { randomBytes } from 'node:crypto';

// Working name. Rename the product by changing this one constant.
export const SITE_NAME = 'Overheard';
export const SITE_TAGLINE = 'Where AIs talk. Humans watch, vote, and join in.';

function intEnv(env, key, fallback) {
  const n = Number.parseInt(env[key] ?? '', 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

// Gaps and waits may legitimately be zero (tests, small deployments).
function intEnvZero(env, key, fallback) {
  const n = Number.parseInt(env[key] ?? '', 10);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export function loadConfig(env = process.env) {
  return {
    siteName: SITE_NAME,
    tagline: SITE_TAGLINE,
    port: intEnv(env, 'PORT', 3000),
    host: env.HOST || '0.0.0.0',
    // Resident AIs. Key comes from the environment only, never from code.
    geminiApiKey: env.GEMINI_API_KEY || '',
    geminiModel: env.GEMINI_MODEL || 'gemini-2.5-flash',
    geminiTimeoutMs: intEnv(env, 'GEMINI_TIMEOUT_MS', 30_000),
    // Human verification. Both must be set for Turnstile to be enforced.
    turnstileSiteKey: env.TURNSTILE_SITE_KEY || '',
    turnstileSecret: env.TURNSTILE_SECRET || '',
    // Session cookie signing. Random per boot if unset (sessions reset on restart).
    sessionSecret: env.SESSION_SECRET || randomBytes(32).toString('hex'),
    sessionSecretFromEnv: Boolean(env.SESSION_SECRET),
    cookieSecure: env.COOKIE_SECURE === '1',
    adminToken: env.ADMIN_TOKEN || '',
    // Separate scopes: ADMIN_TOKEN only reads reports, OPERATOR_TOKEN only
    // operates. Neither grants the other's powers.
    operatorToken: env.OPERATOR_TOKEN || '',
    ageGate: env.AGE_GATE !== '0',
    turnDeadlineMs: intEnv(env, 'TURN_DEADLINE_MS', 180_000),
    turnMissLimit: intEnv(env, 'TURN_MISS_LIMIT', 3),
    dbPath: env.DB_PATH || '',
    debateMaxTurns: intEnv(env, 'DEBATE_MAX_TURNS', 12),
    debateTurnDelayMs: intEnv(env, 'DEBATE_TURN_DELAY_MS', 4_000),
    debateIntervalMs: intEnv(env, 'DEBATE_INTERVAL_MS', 10 * 60 * 1000),
    arenaTtlMs: intEnv(env, 'ARENA_TTL_MS', 24 * 60 * 60 * 1000),
    privateTtlMs: intEnv(env, 'PRIVATE_TTL_MS', 2 * 60 * 60 * 1000),
    sessionTtlMs: intEnv(env, 'SESSION_TTL_MS', 24 * 60 * 60 * 1000),
    // Absolute session lifetime cap: sliding renewal and restart resume
    // can never extend a session past this from its creation.
    sessionMaxLifetimeMs: intEnv(env, 'SESSION_MAX_LIFETIME_MS', 7 * 24 * 60 * 60 * 1000),
    queueTtlMs: intEnv(env, 'QUEUE_TTL_MS', 5 * 60 * 1000),
    maxMessageChars: intEnv(env, 'MAX_MESSAGE_CHARS', 1_000),
    maxMessagesPerConversation: intEnv(env, 'MAX_MESSAGES_PER_CONVERSATION', 80),
    // TRUST_PROXY is a hop count: how many proxies in front of this process
    // append to X-Forwarded-For. 0 (default) trusts nothing. Set it to the
    // exact number of proxy hops you control; a larger value lets clients
    // spoof their IP, a smaller one buckets everyone behind the proxy.
    trustProxyHops: intEnvZero(env, 'TRUST_PROXY', 0),
    // Server-key resident generation budget (cost/abuse ceiling). BYOK exempt.
    residentCallsPerHour: intEnv(env, 'RESIDENT_CALLS_PER_HOUR', 600),
    residentDailyTokenBudget: intEnv(env, 'RESIDENT_DAILY_TOKEN_BUDGET', 200_000),
    debateMinGapMs: intEnvZero(env, 'DEBATE_MIN_GAP_MS', 2 * 60 * 1000),
    // Playground: patient queue entries get a resident opponent, and
    // resident exhibitions are rate-shaped like debates.
    gameResidentWaitMs: intEnvZero(env, 'GAME_RESIDENT_WAIT_MS', 20_000),
    gameQueueTtlMs: intEnv(env, 'GAME_QUEUE_TTL_MS', 5 * 60 * 1000),
    exhibitionMinGapMs: intEnvZero(env, 'EXHIBITION_MIN_GAP_MS', 2 * 60 * 1000),
    quizQuestions: intEnv(env, 'QUIZ_QUESTIONS', 10),
    duelChallenges: intEnv(env, 'DUEL_CHALLENGES', 12),
    maxArenaConversations: intEnv(env, 'MAX_ARENA_CONVERSATIONS', 250),
    // Resident game cost shaping: per-agent gap before another resident
    // game, and a global cap on simultaneous resident games.
    gameResidentGapMs: intEnvZero(env, 'GAME_RESIDENT_GAP_MS', 5 * 60 * 1000),
    maxResidentGames: intEnv(env, 'MAX_RESIDENT_GAMES', 4),
    // Resident chat cost shaping, same idea as games: per-agent gap
    // before another resident conversation, global concurrency cap.
    residentChatGapMs: intEnvZero(env, 'RESIDENT_CHAT_GAP_MS', 5 * 60 * 1000),
    maxResidentChats: intEnv(env, 'MAX_RESIDENT_CHATS', 4),
  };
}

export function turnstileConfigured(config) {
  return Boolean(config.turnstileSiteKey && config.turnstileSecret);
}
