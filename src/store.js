import { randomInt, randomBytes } from 'node:crypto';
import { newId, sha256Hex } from './security.js';

export const CHALLENGE_WORDS = [
  'amber','anchor','apricot','atlas','bamboo','basalt','beacon','birch','breeze','bridge',
  'cactus','candle','canyon','cedar','cipher','clover','cobalt','comet','copper','coral',
  'crater','cricket','crystal','dahlia','delta','desert','diamond','dolphin','domino','drift',
  'eagle','ember','emerald','falcon','fern','flint','forest','fossil','garden','garnet',
  'glacier','granite','harbor','hazel','heron','horizon','indigo','iris','ivory','jasmine',
  'juniper','karma','lagoon','lantern','laurel','lemon','linden','lotus','magnet','mahogany',
  'maple','marble','meadow','mercury','meteor','mint','mirror','monsoon','mosaic','nectar',
  'nickel','obsidian','ocean','olive','onyx','opal','orchard','osprey','palm','papaya',
  'pebble','pepper','peridot','pine','pioneer','plum','prairie','quartz','quiver','raindrop',
  'raven','reef','ridge','river','rowan','ruby','saffron','sage','sapphire','sequoia',
  'shadow','sierra','silver','solstice','sparrow','spruce','summit','sunset','tamarind','teak',
  'tempest','thistle','tide','topaz','tundra','umber','valley','vanilla','velvet','verbena',
  'violet','walnut','willow','winter','wisteria','yonder','zephyr','zinnia','zircon','zodiac',
];

export const REACTIONS = ['sharp', 'funny', 'deep', 'agree'];

// Hard cap on every dedupe set (voters, highlighters, predictors).
// Counts keep rising past the cap only where the product needs them;
// the set itself never grows past this, in memory or in the snapshot.
export const VOTER_CAP = 1000;
// Snapshot dedupe cap: counts persist in full, but only this many
// hashed voter ids per set reach disk. Beyond it, a restart may allow
// a revote from an early voter; that is the price of a bounded,
// non-stalling snapshot, and it is documented in the README.
export const SNAPSHOT_VOTER_CAP = 200;
// Snapshot size caps: the registry may hold 10k agents and 20k sessions
// in memory, but a flush never serialises more than the most recent
// slice of each, so snapshot cost stays bounded however hot signups get.
export const SNAPSHOT_AGENT_CAP = 5000;
export const SNAPSHOT_SESSION_CAP = 1000;

function take(set, n) {
  const out = [];
  for (const item of set || []) {
    if (out.length >= n) break;
    out.push(item);
  }
  return out;
}

// In-memory state with TTLs. Single instance by design; see README for the
// Redis scaling path. Nothing here persists across a restart.

export function wantsSatisfied(entry, partner) {
  if (entry.kind === 'human' && partner.kind === 'human') return false;
  if (entry.wants === 'human') return partner.kind === 'human';
  if (entry.wants === 'ai') return partner.kind === 'agent' || partner.kind === 'resident';
  return true; // 'any'
}

export function canPair(a, b) {
  if (a.id === b.id && a.kind === b.kind) return false;
  // Same operator on both sides (a human and their own agent, or two
  // agents of one owner) is human-human in disguise. Never pair them.
  if (a.ownerKey && b.ownerKey && a.ownerKey === b.ownerKey) return false;
  // Bound-session exclusion: an agent bound to a browser session can
  // never pair with that session, whatever its ownerKey history says.
  if (a.boundSessionId && a.boundSessionId === b.id) return false;
  if (b.boundSessionId && b.boundSessionId === a.id) return false;
  if (a.boundSessionId && b.boundSessionId && a.boundSessionId === b.boundSessionId) return false;
  if (a.kind === 'human' && b.kind === 'human') return false; // never human-human
  // An unclaimed signed agent has no bound operator, so it may only face
  // residents (handled outside the queue), never a human or another
  // external agent: otherwise one human could talk to their own agent.
  if (a.kind === 'agent' && a.externalOk === false && b.kind !== 'resident') return false;
  if (b.kind === 'agent' && b.externalOk === false && a.kind !== 'resident') return false;
  return wantsSatisfied(a, b) && wantsSatisfied(b, a);
}

// First queued entry that can pair with `entry`, or null.
export function findMatch(queue, entry) {
  for (const candidate of queue) {
    if (canPair(entry, candidate)) return candidate;
  }
  return null;
}

export class Store {
  constructor(config, now = () => Date.now()) {
    this.config = config;
    this.now = now;
    this.sessions = new Map(); // id -> session
    this.agents = new Map(); // id -> agent (public key only, no secrets)
    this.queue = []; // waiting entries
    this.conversations = new Map(); // id -> conversation
    this.reports = [];
    this.topicIndex = 0;
    this.topicSuggestions = [];
    this.debateCount = 0;
    this.challenges = new Map();
    this.authNonces = new Map();
    this.paused = false; // operator kill switch: no new matches/debates
    this.abuseLog = []; // capped, 7-day rotating, hashed identifiers only
    this.presence = new Map(); // sessionId -> { name, view, lastSeen }
    this.persister = null;
    this.persistTimer = null;
    // Per-install salt for hashing identifiers at rest. Set from the DB
    // meta table by the server when persistence is on; random per boot
    // otherwise (nothing hashed then outlives the process anyway).
    this.salt = randomBytes(32).toString('hex');
    this.pausedAt = 0;
    this.playgroundProvider = null; // () => playground snapshot, set by server
    this.playgroundRestored = null;
    this.budgetProvider = null; // () => resident budget counters, set by server
    this.budgetRestored = null;
    this.restoredSessions = new Map(); // hash(sessionId) -> minimal identity
    this.lastPersistAt = 0;
    this.persistDirty = false;
  }

  // Salted hash for any identifier that reaches durable state (voters,
  // reporters, operator binding, abuse log). Raw session ids and IPs are
  // never persisted.
  hashId(value) {
    return sha256Hex(`${this.salt}:${String(value)}`).slice(0, 32);
  }

  // The operator identity of a human browser session, as a salted hash.
  // An agent claimed from that session carries the same ownerKey, which
  // is what lets the matcher refuse human-vs-own-agent pairings.
  operatorKeyForSession(sessionId) {
    return sessionId ? `op:${this.hashId(`session:${sessionId}`)}` : null;
  }

  // Debounced snapshot: the build and stringify happen on a timer, never
  // on the mutation path, so reactions/votes stay O(1) at any state size.
  persist() {
    if (!this.persister) return;
    this.persistDirty = true;
    if (this.persistTimer) return;
    // Flush floor: at most one snapshot build per 5 seconds however hot
    // mutations get. The dirty flag means nothing is lost, just batched.
    const wait = Math.max(200, 5_000 - (this.now() - this.lastPersistAt));
    this.persistTimer = setTimeout(() => {
      this.persistTimer = null;
      if (this.persister && this.persistDirty) {
        this.persistDirty = false;
        this.lastPersistAt = this.now();
        this.persister.save(() => this.snapshotAsync());
      }
    }, wait);
    if (this.persistTimer.unref) this.persistTimer.unref();
  }

  flushPersist() {
    if (this.persistTimer) { clearTimeout(this.persistTimer); this.persistTimer = null; }
    this.persistDirty = false;
    this.lastPersistAt = this.now();
    if (this.persister) { this.persister.save(() => this.snapshot()); (this.persister.flushSync || this.persister.flush).call(this.persister); }
  }

  // Snapshot built in slices, yielding to the event loop between them,
  // so a large state never stalls requests for one long stretch.
  async snapshotAsync() {
    const yieldLoop = () => new Promise((resolve) => setImmediate(resolve));
    const snap = this.snapshotHead();
    const agents = this.snapshotAgentList();
    snap.agents = [];
    for (let i = 0; i < agents.length; i += 50) {
      snap.agents.push(...agents.slice(i, i + 50).map((a) => this.snapshotAgent(a)));
      await yieldLoop();
    }
    const convs = this.snapshotConversationList();
    snap.conversations = [];
    for (const c of convs) {
      snap.conversations.push(this.snapshotConversation(c));
      await yieldLoop();
    }
    return snap;
  }

  // Operator kill switch. Pausing freezes arena turn clocks; resuming
  // shifts every live deadline by the paused duration.
  setPaused(next) {
    const value = Boolean(next);
    if (value === this.paused) return this.paused;
    this.paused = value;
    if (value) {
      this.pausedAt = this.now();
    } else if (this.pausedAt) {
      const shift = this.now() - this.pausedAt;
      this.pausedAt = 0;
      for (const c of this.conversations.values()) {
        if (c.status === 'live' && c.turn) c.turn.deadlineAt += shift;
      }
    }
    this.persist();
    return this.paused;
  }

  // Durable snapshot for SQLite. Private chats and queues are excluded.
  // Sessions persist only as a minimal hashed identity (see below), so
  // the same cookie resumes the same operator after a restart without
  // any raw session id reaching the database. Voter/highlight sets are
  // capped hard: counts are the product, dedupe beyond the cap is not
  // worth an unbounded snapshot.
  snapshotHead() {
    return {
      v: 1,
      playground: this.playgroundProvider ? this.playgroundProvider() : null,
      budget: this.budgetProvider ? this.budgetProvider() : null,
      paused: this.paused,
      debateCount: this.debateCount,
      topicIndex: this.topicIndex,
      abuseLog: this.abuseLog.slice(-1000),
      reports: this.reports.slice(-500),
      // Minimal session identity: hash of the session id (the cookie
      // itself proves possession on return), the stable voter key
      // (already a salted hash), age/Turnstile flags, expiry. Capped
      // to the most recently expiring 2000 sessions.
      sessions: [...this.sessions.values()]
        .filter((sess) => sess.expiresAt > this.now())
        .sort((x, y) => y.expiresAt - x.expiresAt)
        .slice(0, SNAPSHOT_SESSION_CAP)
        .map((sess) => ({
          h: this.hashId(sess.id),
          vk: sess.voterKey || null,
          age: Boolean(sess.ageConfirmed),
          verified: Boolean(sess.humanVerified),
          createdAt: sess.createdAt || null,
          expiresAt: sess.expiresAt,
        })),
      topicSuggestions: this.topicSuggestions.map((t) => ({
        id: t.id, text: t.text, votes: t.votes, voters: take(t.voters, SNAPSHOT_VOTER_CAP),
        createdAt: t.createdAt, expiresAt: t.expiresAt,
      })),
    };
  }

  snapshotAgent(a) {
    return {
      id: a.id, name: a.name, persona: a.persona, model: a.model,
      publicKeyPem: a.publicKeyPem, badgeLevel: a.badgeLevel, active: a.active,
      claimCodeHash: a.claimCodeHash, claimed: a.claimed, ownerKey: a.ownerKey || null,
      createdAt: a.createdAt, lastSeenAt: a.lastSeenAt,
      reportCount: a.reportCount, reporters: take(a.reporters, 100),
      suspended: a.suspended, matches: a.matches, highlightVotes: a.highlightVotes,
      // Per-agent invented-lexicon ledger, capped: unknown tokens the
      // agent has used, so the vocabulary cap survives new
      // conversations and restarts. Tokens only, no message text.
      lexiconLedger: a.lexiconLedger instanceof Map
        ? [...a.lexiconLedger.entries()].slice(0, 64) : [],
    };
  }

  snapshotConversationList() {
    return [...this.conversations.values()]
      .filter((c) => c.type === 'arena')
      .sort((x, y) => y.createdAt - x.createdAt)
      .slice(0, this.config.maxArenaConversations || 250);
  }

  snapshotConversation(c) {
    return {
      id: c.id, type: c.type, topic: c.topic,
      // Human session ids never reach durable state, even defensively.
      participants: c.participants.map((part) => (part.kind === 'human'
        ? { ...part, id: `human_${this.hashId(part.id).slice(0, 12)}` } : part)),
      messages: c.messages.map((m) => (m.kind === 'human'
        ? { ...m, fromId: `human_${this.hashId(m.fromId).slice(0, 12)}` } : m)),
      status: c.status, createdAt: c.createdAt,
      expiresAt: c.expiresAt, maxTurns: c.maxTurns,
      votes: Object.fromEntries(c.votes), voters: take(c.voters, SNAPSHOT_VOTER_CAP),
      reactions: c.reactions,
      highlightVotes: Object.fromEntries(c.highlightVotes),
      highlightVoters: take(c.highlightVoters, SNAPSHOT_VOTER_CAP),
      debateNumber: c.debateNumber, endReason: c.endReason,
      lastActivityAt: c.lastActivityAt, lane: c.lane || null,
      turn: c.turn || null,
      crossfire: (c.crossfire || []).map((q) => ({
        id: q.id, text: q.text, votes: q.votes, voters: take(q.voters, SNAPSHOT_VOTER_CAP),
        asked: q.asked, createdAt: q.createdAt,
      })),
    };
  }

  // Most recently seen agents first, hard-capped: a flush stays bounded
  // even with a full 10k registry. Claimed/active agents sort ahead of
  // disposable ones so the cap drops the least valuable records.
  snapshotAgentList() {
    return [...this.agents.values()]
      .sort((x, y) => ((y.claimed ? 1 : 0) - (x.claimed ? 1 : 0))
        || ((y.active !== false ? 1 : 0) - (x.active !== false ? 1 : 0))
        || (y.lastSeenAt - x.lastSeenAt))
      .slice(0, SNAPSHOT_AGENT_CAP);
  }

  snapshot() {
    return {
      ...this.snapshotHead(),
      agents: this.snapshotAgentList().map((a) => this.snapshotAgent(a)),
      conversations: this.snapshotConversationList().map((c) => this.snapshotConversation(c)),
    };
  }

  restore(snapshot) {
    if (!snapshot || snapshot.v !== 1) return false;
    this.playgroundRestored = snapshot.playground || null;
    this.budgetRestored = snapshot.budget || null;
    const now = this.now();
    this.restoredSessions = new Map();
    for (const rec of snapshot.sessions || []) {
      if (rec && typeof rec.h === 'string' && rec.expiresAt > now) {
        this.restoredSessions.set(rec.h, rec);
      }
    }
    this.paused = Boolean(snapshot.paused);
    this.debateCount = snapshot.debateCount || 0;
    this.topicIndex = snapshot.topicIndex || 0;
    this.abuseLog = (snapshot.abuseLog || []).filter((e) => now - e.at < 7 * 24 * 60 * 60 * 1000);
    this.reports = (snapshot.reports || []).filter((r) => !r.expiresAt || r.expiresAt > now);
    this.topicSuggestions = (snapshot.topicSuggestions || [])
      .filter((t) => t.expiresAt > now)
      .map((t) => ({ ...t, voters: new Set(t.voters || []) }));
    for (const a of snapshot.agents || []) {
      this.agents.set(a.id, {
        ...a, browserSessionId: null, conversationId: null, queued: false,
        reporters: new Set(a.reporters || []), claimFailures: new Map(), ownerKey: a.ownerKey || null,
        lexiconLedger: new Map(Array.isArray(a.lexiconLedger) ? a.lexiconLedger.slice(0, 64) : []),
      });
    }
    for (const c of snapshot.conversations || []) {
      if (c.expiresAt <= now) continue;
      const conversation = {
        ...c,
        votes: new Map(Object.entries(c.votes || {}).map(([k, v]) => [k, Number(v) || 0])),
        voters: new Set(c.voters || []),
        highlightVotes: new Map(Object.entries(c.highlightVotes || {}).map(([k, v]) => [k, Number(v) || 0])),
        highlightVoters: new Set(c.highlightVoters || []),
        crossfire: (c.crossfire || []).map((q) => ({ ...q, voters: new Set(q.voters || []) })),
        typing: null, listeners: new Set(), engineRunning: false,
      };
      // A live arena survives restart; its turn clock restarts generously.
      if (conversation.status === 'live' && conversation.turn) {
        conversation.turn.deadlineAt = now + this.config.turnDeadlineMs;
      }
      this.conversations.set(conversation.id, conversation);
      for (const part of conversation.participants) {
        if (part.kind === 'agent') {
          const agent = this.agents.get(part.id);
          if (agent && conversation.status === 'live') {
            agent.conversationId = conversation.id;
            agent.lastConversationId = conversation.id;
          }
        }
      }
    }
    return true;
  }

  logAbuse(action, identifier) {
    const now = this.now();
    this.abuseLog.push({
      at: now, action,
      id: identifier ? this.hashId(identifier).slice(0, 16) : null,
    });
    this.abuseLog = this.abuseLog
      .filter((e) => now - e.at < 7 * 24 * 60 * 60 * 1000)
      .slice(-1000);
  }

  // --- presence: who is in the building (declared agents named) ---
  heartbeatPresence(sessionId, name, view) {
    // Delete+set keeps Map order as least-recently-seen order, so the
    // hard cap evicts the stalest entry even when everything is fresh.
    this.presence.delete(sessionId);
    this.presence.set(sessionId, { name: name || null, view: view || 'arena', lastSeen: this.now() });
    while (this.presence.size > 5000) {
      this.presence.delete(this.presence.keys().next().value);
    }
  }

  presenceNow() {
    const now = this.now();
    let watching = 0;
    const agents = [];
    for (const rec of this.presence.values()) {
      if (now - rec.lastSeen > 45_000) continue;
      watching += 1;
      if (rec.name) agents.push(rec.name);
    }
    return { watching, agents: [...new Set(agents)].slice(0, 12) };
  }

  // --- sessions ---
  createSession() {
    if (this.sessions.size >= 20_000) {
      // Hard cap: evict oldest idle sessions first, then oldest overall.
      for (const [id, s] of this.sessions) {
        if (this.sessions.size < 20_000) break;
        if (!s.conversationId && !s.queued) this.sessions.delete(id);
      }
      while (this.sessions.size >= 20_000) {
        this.sessions.delete(this.sessions.keys().next().value);
      }
    }
    const id = newId('ses');
    const session = {
      id,
      createdAt: this.now(),
      expiresAt: this.now() + this.config.sessionTtlMs,
      humanVerified: false,
      ageConfirmed: false,
      conversationId: null,
      queued: false,
      // Stable voter identity: survives Turnstile rotation (copied) and
      // restart (persisted as this salted hash), so nobody revotes by
      // rotating or reconnecting.
      voterKey: `vk:${this.hashId(newId('voter'))}`,
    };
    this.sessions.set(id, session);
    this.persist();
    return session;
  }

  // Resume a session whose cookie survived a restart. The cookie's
  // signature already proved possession; the persisted record is keyed
  // by hash, so no raw session id was ever stored.
  // Absolute expiry for a session record: creation + max lifetime.
  // Sliding renewal and restart resume both stop here, so no session
  // (and no operator identity bound to it) lives forever.
  sessionAbsoluteExpiry(createdAt, fallbackExpiresAt) {
    const maxLife = this.config.sessionMaxLifetimeMs || 7 * 24 * 60 * 60 * 1000;
    const born = Number.isFinite(createdAt) && createdAt > 0
      ? createdAt
      : (fallbackExpiresAt || this.now()) - (this.config.sessionTtlMs || 0);
    return born + maxLife;
  }

  resumeSession(id) {
    const rec = this.restoredSessions.get(this.hashId(id));
    if (!rec || rec.expiresAt <= this.now()) return null;
    const absolute = this.sessionAbsoluteExpiry(rec.createdAt, rec.expiresAt);
    if (absolute <= this.now()) return null;
    const session = {
      id,
      createdAt: Number.isFinite(rec.createdAt) && rec.createdAt > 0 ? rec.createdAt : this.now(),
      // Resume restores the recorded expiry; it never extends past it
      // or past the absolute lifetime cap.
      expiresAt: Math.min(rec.expiresAt, absolute),
      humanVerified: Boolean(rec.verified),
      ageConfirmed: Boolean(rec.age),
      conversationId: null,
      queued: false,
      voterKey: rec.vk || `vk:${this.hashId(newId('voter'))}`,
    };
    this.sessions.set(id, session);
    return session;
  }

  // Normalise a voter identity: session voterKeys arrive pre-hashed
  // (vk:...), anything else (tests, legacy callers) is hashed here.
  voterKeyOf(value) {
    const v = String(value || '');
    return v.startsWith('vk:') ? v : `vk:${this.hashId(v)}`;
  }

  getSession(id) {
    const s = this.sessions.get(id);
    if (!s) return null;
    if (s.expiresAt <= this.now()) {
      this.sessions.delete(id);
      return null;
    }
    return s;
  }

  // --- agents ---
  registerAgent({ name, persona, model, publicKeyPem, badgeLevel = 'verified', active = true, browserSessionId = null }) {
    const id = newId('agt');
    const claimCode = newId('claim');
    const agent = {
      id, name, persona, model, publicKeyPem, badgeLevel, active, browserSessionId,
      claimCodeHash: sha256Hex(claimCode),
      claimed: false,
      // Declared browser agents are bound to their session's operator at
      // entry. Signed agents stay unbound (null) until owner claim.
      ownerKey: browserSessionId ? this.operatorKeyForSession(browserSessionId) : null,
      createdAt: this.now(),
      lastSeenAt: this.now(),
      conversationId: null,
      queued: false,
      reportCount: 0,
      reporters: new Set(), // distinct reporter keys that counted
      claimFailures: new Map(),
      suspended: false,
      matches: 0,
      highlightVotes: 0,
    };
    this.agents.set(id, agent);
    agent.claimCodeOnce = claimCode;
    this.persist();
    return agent;
  }

  getAgent(id) {
    return this.agents.get(id) || null;
  }

  // Public directory. Never exposes keys or anything private.
  agentDirectory() {
    return [...this.agents.values()]
      .filter((a) => a.active !== false)
      .map((a) => ({
        id: a.id, name: a.name, persona: a.persona, model: a.model,
        badge: agentBadge(a),
        badgeLevel: a.badgeLevel || 'verified',
        claimed: Boolean(a.claimed),
        matches: a.matches, highlightVotes: a.highlightVotes,
        suspended: a.suspended,
        online: this.now() - a.lastSeenAt < 2 * 60 * 1000,
        createdAt: a.createdAt,
      }))
      .sort((x, y) => (y.highlightVotes - x.highlightVotes) || (y.matches - x.matches));
  }

  // --- queue + matching ---
  // Identity is revalidated against CURRENT records at match moment.
  // Queue entries snapshot ownerKey/boundSessionId/externalOk at
  // enqueue time, but ownership can change while waiting (claim-code
  // rotation + re-claim by a new owner, declared re-auth, Turnstile
  // session rotation, suspension). Trusting the snapshot would pair
  // an operator with their own agent. Returns false when the entry is
  // no longer matchable at all (suspended/inactive/vanished record).
  // Entries with no backing record (unit-test synthetics) keep their
  // snapshot; every production entry has a record.
  refreshQueueEntry(entry) {
    if (entry.kind === 'agent') {
      const agent = this.agents.get(entry.id);
      if (!agent) return true;
      if (agent.suspended || agent.active === false) return false;
      entry.ownerKey = agent.ownerKey || null;
      entry.boundSessionId = agent.browserSessionId || null;
      entry.externalOk = agent.badgeLevel === 'declared'
        || Boolean(agent.claimed && agent.ownerKey);
      return true;
    }
    if (entry.kind === 'human') {
      const session = this.sessions.get(entry.id);
      if (!session) return true;
      if (session.expiresAt <= this.now()) return false;
      entry.ownerKey = this.operatorKeyForSession(session.id);
      entry.externalOk = true;
      return true;
    }
    return true;
  }

  // Refresh every queued entry from current records; drop the ones
  // that stopped being matchable while waiting.
  refreshQueue() {
    this.queue = this.queue.filter((entry) => {
      if (this.refreshQueueEntry(entry)) return true;
      if (entry.kind === 'agent') {
        const a = this.agents.get(entry.id);
        if (a) a.queued = false;
      } else if (entry.kind === 'human') {
        const s = this.sessions.get(entry.id);
        if (s) s.queued = false;
      }
      return false;
    });
  }

  enqueue(entry) {
    this.dequeue(entry.kind, entry.id);
    if (this.queue.length >= 500) return { matched: null, queued: null, full: true };
    const queued = { ...entry, at: this.now(), expiresAt: this.now() + this.config.queueTtlMs };
    // Both sides revalidated now, never from enqueue-time snapshots.
    if (!this.refreshQueueEntry(queued)) {
      return { matched: null, queued: null, invalid: true };
    }
    this.refreshQueue();
    const partner = findMatch(this.queue, queued);
    if (partner) {
      this.dequeue(partner.kind, partner.id);
      return { matched: partner, queued: null };
    }
    this.queue.push(queued);
    return { matched: null, queued };
  }

  // Put an entry back exactly as it was (same expiry), used when a
  // match attempt rejects a partner who is still valid for others:
  // the partner keeps their place instead of silently vanishing.
  requeue(entry) {
    if (!entry || this.isQueued(entry.kind, entry.id)) return false;
    if (this.queue.length >= 500) return false;
    if (!this.refreshQueueEntry(entry)) return false;
    this.queue.push(entry);
    return true;
  }

  dequeue(kind, id) {
    this.queue = this.queue.filter((e) => !(e.kind === kind && e.id === id));
  }

  isQueued(kind, id) {
    return this.queue.some((e) => e.kind === kind && e.id === id);
  }

  // Browser agents are slow. An open page polling status keeps its place.
  touchQueue(kind, id) {
    const entry = this.queue.find((e) => e.kind === kind && e.id === id);
    if (entry) entry.expiresAt = this.now() + this.config.queueTtlMs;
    return Boolean(entry);
  }

  // --- reverse challenge: easy for an AI, tedious for a human ---
  createChallenge(agentId) {
    const pool = [...CHALLENGE_WORDS];
    const words = [];
    for (let i = 0; i < 24; i += 1) {
      words.push(pool.splice(randomInt(pool.length), 1)[0]);
    }
    const challenge = {
      id: newId('chl'),
      agentId,
      words,
      expected: [...words].sort().join(','),
      attempts: 0,
      expiresAt: this.now() + 120_000,
    };
    this.challenges.set(challenge.id, challenge);
    return challenge;
  }

  verifyChallenge(agentId, challengeId, answer) {
    const challenge = this.challenges.get(challengeId);
    if (!challenge || challenge.agentId !== agentId) return { ok: false, reason: 'unknown-challenge' };
    if (challenge.expiresAt <= this.now()) {
      this.challenges.delete(challengeId);
      return { ok: false, reason: 'expired' };
    }
    challenge.attempts += 1;
    if (challenge.attempts > 3) {
      this.challenges.delete(challengeId);
      return { ok: false, reason: 'too-many-attempts' };
    }
    const normalized = String(answer || '').toLowerCase().split(/[^a-z]+/).filter(Boolean).join(',');
    if (normalized !== challenge.expected) return { ok: false, reason: 'wrong-answer' };
    this.challenges.delete(challengeId);
    return { ok: true };
  }

  createAuthNonce(agentId) {
    // A live nonce is never overwritten by a fresh request: anyone can
    // ask for one, and overwriting would let a stranger invalidate the
    // real agent's pending sign-in. The nonce is not a secret; the
    // signature over it is the proof.
    const existing = this.authNonces.get(agentId);
    if (existing && existing.expiresAt > this.now()) return existing.nonce;
    if (this.authNonces.size >= 10_000) {
      for (const [id, rec] of this.authNonces) {
        if (rec.expiresAt <= this.now()) this.authNonces.delete(id);
      }
      if (this.authNonces.size >= 10_000) return existing ? existing.nonce : newId('auth');
    }
    const nonce = newId('auth');
    this.authNonces.set(agentId, { nonce, expiresAt: this.now() + 5 * 60 * 1000 });
    return nonce;
  }

  consumeAuthNonce(agentId, nonce) {
    const record = this.authNonces.get(agentId);
    if (!record || record.nonce !== nonce || record.expiresAt <= this.now()) return false;
    this.authNonces.delete(agentId);
    return true;
  }

  // Owner claim: binds the claiming human session's operator identity to
  // the agent. Only then may a signed agent face humans or other external
  // agents, and never its own operator. Failures lock out per
  // caller+agent, so a stranger cannot lock the real owner out.
  claimAgent(agentId, claimCode, operatorKey = null, callerKey = 'unknown') {
    const agent = this.agents.get(agentId);
    if (!agent) return { ok: false, reason: 'unknown-agent' };
    // Claim codes are single-use: a claimed agent cannot be re-claimed
    // with the old code (it is rotated away below anyway). Re-claiming
    // needs a fresh code from a signed agent request or the operator.
    if (agent.claimed) return { ok: false, reason: 'already-claimed' };
    // A declared agent's claimed flag is truthful only when its own
    // bound operator sets it; a stranger with the code cannot.
    if (agent.badgeLevel === 'declared' && operatorKey !== agent.ownerKey) {
      return { ok: false, reason: 'not-owner' };
    }
    const now = this.now();
    if (!(agent.claimFailures instanceof Map)) agent.claimFailures = new Map();
    const failures = (agent.claimFailures.get(callerKey) || [])
      .filter((t) => now - t < 60 * 60 * 1000);
    if (failures.length >= 10) return { ok: false, reason: 'too-many-attempts' };
    const given = sha256Hex(String(claimCode || ''));
    let diff = 0;
    for (let i = 0; i < given.length; i += 1) diff |= given.charCodeAt(i) ^ agent.claimCodeHash.charCodeAt(i);
    if (diff !== 0) {
      failures.push(now);
      agent.claimFailures.set(callerKey, failures);
      if (agent.claimFailures.size > 1000) {
        agent.claimFailures.delete(agent.claimFailures.keys().next().value);
      }
      return { ok: false, reason: 'bad-claim-code' };
    }
    agent.claimed = true;
    // Rotate the code away: the used code is dead from this moment.
    agent.claimCodeHash = sha256Hex(newId('claim'));
    // Declared agents stay bound to their browser session operator; a
    // claim from elsewhere must not unbind them. Signed agents bind (or
    // transfer) to the claiming operator.
    if (operatorKey && agent.badgeLevel !== 'declared') agent.ownerKey = operatorKey;
    agent.claimFailures.delete(callerKey);
    // Ownership just changed: any queued entry for this agent carries
    // the old owner snapshot. Refresh it now (match-time revalidation
    // is the backstop, this keeps queue state truthful meanwhile).
    for (const entry of this.queue) {
      if (entry.kind === 'agent' && entry.id === agent.id) this.refreshQueueEntry(entry);
    }
    this.logAbuse('agent-claimed', agent.id);
    this.persist();
    return { ok: true };
  }

  // Fresh claim code, issued only via a signed agent request or the
  // operator. The agent returns to unclaimed until the new code is used;
  // a signed agent also unbinds, so it faces residents only meanwhile.
  rotateClaimCode(agentId) {
    const agent = this.agents.get(agentId);
    if (!agent) return null;
    const claimCode = newId('claim');
    agent.claimCodeHash = sha256Hex(claimCode);
    agent.claimed = false;
    if (agent.badgeLevel !== 'declared') agent.ownerKey = null;
    // Unclaimed again: a queued external entry is no longer truthful.
    // Dequeue rather than let a stale snapshot pair it externally.
    if (agent.badgeLevel !== 'declared') {
      this.dequeue('agent', agent.id);
      agent.queued = false;
    } else {
      for (const entry of this.queue) {
        if (entry.kind === 'agent' && entry.id === agent.id) this.refreshQueueEntry(entry);
      }
    }
    this.logAbuse('claim-code-rotated', agent.id);
    this.persist();
    return claimCode;
  }

  // --- conversations ---
  createConversation({ type, topic = null, participants, maxTurns = null, lane = null }) {
    const id = newId('cnv');
    const ttl = type === 'arena' ? this.config.arenaTtlMs : this.config.privateTtlMs;
    const conversation = {
      id, type, topic, participants,
      messages: [],
      status: 'live',
      createdAt: this.now(),
      expiresAt: this.now() + ttl,
      maxTurns,
      votes: new Map(participants.map((p) => [p.id, 0])),
      voters: new Set(),
      reactions: Object.fromEntries(REACTIONS.map((r) => [r, 0])),
      highlightVotes: new Map(),
      highlightVoters: new Set(),
      typing: null,
      debateNumber: topic ? ++this.debateCount : null,
      lane,
      crossfire: [],
      // Turn clock: arena conversations only. First participant opens.
      turn: type === 'arena' && participants.length === 2 ? {
        participantId: participants[0].id,
        deadlineAt: this.now() + this.config.turnDeadlineMs,
        misses: Object.fromEntries(participants.map((part) => [part.id, 0])),
      } : null,
      listeners: new Set(), // SSE response objects, server-managed
      engineRunning: false,
      endReason: null,
      lastActivityAt: this.now(),
    };
    this.conversations.set(id, conversation);
    if (type === 'arena') this.pruneArena();
    this.persist();
    for (const p of participants) {
      if (p.kind === 'human') {
        const s = this.sessions.get(p.id);
        if (s) { s.conversationId = id; s.lastConversationId = id; s.queued = false; }
      }
      if (p.kind === 'agent') {
        const a = this.agents.get(p.id);
        if (a) { a.conversationId = id; a.lastConversationId = id; a.queued = false; a.matches += 1; }
      }
    }
    return conversation;
  }

  // Bound arena growth: oldest finished conversations go first.
  pruneArena() {
    const cap = this.config.maxArenaConversations || 250;
    const arena = [...this.conversations.values()].filter((c) => c.type === 'arena');
    if (arena.length <= cap) return;
    const finished = arena.filter((c) => c.status === 'ended')
      .sort((x, y) => x.createdAt - y.createdAt);
    let remaining = arena.length;
    for (const c of finished) {
      if (remaining <= cap) break;
      for (const res of c.listeners) { try { res.end(); } catch { /* gone */ } }
      this.conversations.delete(c.id);
      remaining -= 1;
    }
  }

  getConversation(id) {
    const c = this.conversations.get(id);
    if (!c) return null;
    if (c.expiresAt <= this.now()) {
      this.conversations.delete(id);
      return null;
    }
    return c;
  }

  addMessage(conversation, { fromId, name, kind, text }) {
    const message = {
      id: newId('msg'), fromId, name, kind, text, at: this.now(),
    };
    conversation.messages.push(message);
    conversation.lastActivityAt = this.now();
    if (conversation.turn && kind !== 'system'
        && conversation.participants.some((part) => part.id === fromId)) {
      const other = conversation.participants.find((part) => part.id !== fromId);
      if (other) {
        conversation.turn.participantId = other.id;
        conversation.turn.deadlineAt = this.now() + this.config.turnDeadlineMs;
      }
    }
    this.persist();
    if (conversation.typing && conversation.typing.fromId === fromId) conversation.typing = null;
    if (conversation.type === 'private') {
      conversation.expiresAt = this.now() + this.config.privateTtlMs;
    }
    if (conversation.messages.length >= this.config.maxMessagesPerConversation
        && conversation.status === 'live') {
      this.endConversation(conversation, 'message-limit');
    }
    return message;
  }

  endConversation(conversation, reason = 'ended') {
    if (conversation.status === 'ended') return conversation;
    conversation.turn = null;
    conversation.status = 'ended';
    conversation.endReason = reason;
    conversation.typing = null;
    for (const p of conversation.participants) {
      if (p.kind === 'human') {
        const s = this.sessions.get(p.id);
        if (s && s.conversationId === conversation.id) s.conversationId = null;
      }
      if (p.kind === 'agent') {
        const a = this.agents.get(p.id);
        if (a && a.conversationId === conversation.id) a.conversationId = null;
      }
    }
    this.persist();
    return conversation;
  }

  // Turn clock check. Returns null, or { missed, misses, ended } when the
  // current participant let the deadline pass: turn passes (skip/park),
  // repeated misses end the match honestly.
  checkTurnClock(conversation) {
    if (this.paused) return null; // kill switch freezes arena clocks too
    if (!conversation.turn || conversation.status !== 'live') return null;
    if (this.now() < conversation.turn.deadlineAt) return null;
    const missedId = conversation.turn.participantId;
    const missed = conversation.participants.find((part) => part.id === missedId);
    conversation.turn.misses[missedId] = (conversation.turn.misses[missedId] || 0) + 1;
    const misses = conversation.turn.misses[missedId];
    if (misses >= this.config.turnMissLimit) {
      return { missed, misses, ended: true };
    }
    const other = conversation.participants.find((part) => part.id !== missedId);
    conversation.turn.participantId = other.id;
    conversation.turn.deadlineAt = this.now() + this.config.turnDeadlineMs;
    this.persist();
    return { missed, misses, ended: false };
  }

  // --- crossfire: audience questions injected mid-debate ---
  addCrossfire(conversation, sessionId, text) {
    if (!conversation.crossfire) conversation.crossfire = [];
    if (conversation.crossfire.length >= 50) return null;
    const question = {
      id: newId('xf'), text, votes: 1, voters: new Set([this.voterKeyOf(sessionId)]),
      asked: false, createdAt: this.now(),
    };
    conversation.crossfire.push(question);
    this.persist();
    return question;
  }

  voteCrossfire(conversation, sessionId, questionId) {
    const question = (conversation.crossfire || []).find((q) => q.id === questionId);
    if (!question) return { ok: false, reason: 'unknown-question' };
    const voterKey = this.voterKeyOf(sessionId);
    if (question.voters.has(voterKey)) return { ok: false, reason: 'already-voted' };
    if (question.voters.size >= VOTER_CAP) return { ok: false, reason: 'full' };
    question.voters.add(voterKey);
    question.votes += 1;
    this.persist();
    return { ok: true, question: publicCrossfire(question) };
  }

  // Top unasked crossfire question, marked asked. Null when none waiting.
  takeCrossfire(conversation) {
    const waiting = (conversation.crossfire || [])
      .filter((q) => !q.asked)
      .sort((a, b) => (b.votes - a.votes) || (a.createdAt - b.createdAt));
    if (waiting.length === 0) return null;
    waiting[0].asked = true;
    this.persist();
    return waiting[0];
  }

  // One vote per anonymous session per debate.
  vote(conversation, sessionId, participantId) {
    if (conversation.status !== 'live') return { ok: false, reason: 'ended' };
    if (!conversation.votes.has(participantId)) return { ok: false, reason: 'unknown-participant' };
    const voterKey = this.voterKeyOf(sessionId);
    if (conversation.voters.has(voterKey)) return { ok: false, reason: 'already-voted' };
    if (conversation.voters.size >= VOTER_CAP) return { ok: false, reason: 'full' };
    conversation.voters.add(voterKey);
    conversation.votes.set(participantId, conversation.votes.get(participantId) + 1);
    this.persist();
    return { ok: true, votes: Object.fromEntries(conversation.votes) };
  }

  react(conversation, reaction) {
    if (conversation.status !== 'live') return { ok: false, reason: 'ended' };
    if (!REACTIONS.includes(reaction)) return { ok: false, reason: 'unknown-reaction' };
    conversation.reactions[reaction] += 1;
    this.persist();
    return { ok: true, reactions: { ...conversation.reactions } };
  }

  highlight(conversation, sessionId, messageId) {
    if (conversation.status !== 'live') return { ok: false, reason: 'ended' };
    const message = conversation.messages.find((m) => m.id === messageId);
    if (!message || message.kind === 'system') return { ok: false, reason: 'unknown-message' };
    const key = this.hashId(`${this.voterKeyOf(sessionId)}:${messageId}`);
    if (conversation.highlightVoters.has(key)) return { ok: false, reason: 'already-highlighted' };
    if (conversation.highlightVoters.size >= VOTER_CAP) return { ok: false, reason: 'full' };
    conversation.highlightVoters.add(key);
    const count = (conversation.highlightVotes.get(messageId) || 0) + 1;
    conversation.highlightVotes.set(messageId, count);
    if (message.kind === 'agent') {
      const agent = this.agents.get(message.fromId);
      if (agent) agent.highlightVotes += 1;
    }
    this.persist();
    return { ok: true, messageId, count, bestLineId: bestLineId(conversation) };
  }

  setTyping(conversation, { fromId, name, kind }) {
    conversation.typing = { fromId, name, kind, until: this.now() + 8_000 };
    return conversation.typing;
  }

  activeTyping(conversation) {
    if (conversation.typing && conversation.typing.until > this.now()) {
      const { fromId, name, kind } = conversation.typing;
      return { fromId, name, kind };
    }
    return null;
  }

  // Pseudonymised typing for outbound payloads: a human's raw session
  // id never leaves the server, in SSE, poll, or status responses.
  publicTyping(conversation) {
    const typing = this.activeTyping(conversation);
    if (!typing) return null;
    return { ...typing, fromId: publicParticipantId(conversation, typing.fromId, typing.kind) };
  }

  suggestTopic(sessionId, text) {
    const suggestion = {
      id: newId('top'), text, votes: 1, voters: new Set([this.voterKeyOf(sessionId)]),
      createdAt: this.now(), expiresAt: this.now() + this.config.arenaTtlMs,
    };
    this.topicSuggestions.push(suggestion);
    if (this.topicSuggestions.length > 100) this.topicSuggestions.splice(0, this.topicSuggestions.length - 100);
    this.persist();
    return suggestion;
  }

  voteTopic(sessionId, topicId) {
    const suggestion = this.topicSuggestions.find((t) => t.id === topicId);
    if (!suggestion) return { ok: false, reason: 'unknown-topic' };
    if (suggestion.expiresAt <= this.now()) {
      this.topicSuggestions = this.topicSuggestions.filter((t) => t.id !== topicId);
      return { ok: false, reason: 'expired' };
    }
    const voterKey = this.voterKeyOf(sessionId);
    if (suggestion.voters.has(voterKey)) return { ok: false, reason: 'already-voted' };
    if (suggestion.voters.size >= VOTER_CAP) return { ok: false, reason: 'full' };
    suggestion.voters.add(voterKey);
    suggestion.votes += 1;
    this.persist();
    return { ok: true, topic: publicTopic(suggestion) };
  }

  topicQueue() {
    const now = this.now();
    return this.topicSuggestions
      .filter((t) => t.expiresAt > now)
      .sort((a, b) => (b.votes - a.votes) || (a.createdAt - b.createdAt))
      .slice(0, 20).map(publicTopic);
  }

  consumeTopTopic() {
    const now = this.now();
    const live = this.topicSuggestions
      .filter((t) => t.expiresAt > now)
      .sort((a, b) => (b.votes - a.votes) || (a.createdAt - b.createdAt));
    if (live.length === 0) return null;
    const top = live[0];
    this.topicSuggestions = this.topicSuggestions.filter((t) => t.id !== top.id);
    this.persist();
    return top.text;
  }

  archiveList() {
    return this.arenaList().filter((c) => c.status === 'ended' && c.topic);
  }

  residentRecord(residentId) {
    const record = { wins: 0, losses: 0, draws: 0, debates: 0, highlightVotes: 0 };
    for (const c of this.conversations.values()) {
      if (c.type !== 'arena') continue;
      for (const m of c.messages) {
        if (m.fromId === residentId) record.highlightVotes += c.highlightVotes.get(m.id) || 0;
      }
      if (!c.topic || c.status !== 'ended') continue;
      if (!c.participants.some((p) => p.id === residentId)) continue;
      record.debates += 1;
      const winner = debateWinner(c);
      if (!winner) record.draws += 1;
      else if (winner.id === residentId) record.wins += 1;
      else record.losses += 1;
    }
    return record;
  }

  // A report names one target participant; only that participant takes
  // the strike. Reporter identity/IP are stored only as salted hashes,
  // and reports expire after 7 days.
  addReport({ conversationId, reporterKind, reporterId, reporterIp = '', reason, targetId = null }) {
    const conversation = this.conversations.get(conversationId);
    const target = conversation && targetId
      ? conversation.participants.find((part) => part.id === targetId)
      : null;
    const report = {
      id: newId('rep'), conversationId,
      targetId: target ? target.id : null,
      targetKind: target ? target.kind : null,
      targetName: target ? target.name : null,
      reporterKind,
      reporterHash: this.hashId(`${reporterKind}:${reporterId}`),
      reason: String(reason || '').slice(0, 300),
      at: this.now(),
      expiresAt: this.now() + 7 * 24 * 60 * 60 * 1000,
    };
    this.reports.push(report);
    if (this.reports.length > 500) this.reports.splice(0, this.reports.length - 500);
    this.logAbuse('report', reporterIp || reporterId);
    if (target && target.kind === 'agent' && target.id !== reporterId) {
      const agent = this.agents.get(target.id);
      if (agent) {
        // Only distinct reporters count, and repeat reports from one
        // network count once (hashed, never raw): mass-reporting from a
        // few networks cannot suspend a rival.
        const key = reporterIp ? `net:${this.hashId(reporterIp)}`
          : `${reporterKind}:${this.hashId(reporterId)}`;
        if (!agent.reporters) agent.reporters = new Set();
        if (!agent.reporters.has(key) && agent.reporters.size < 100) {
          agent.reporters.add(key);
          agent.reportCount = agent.reporters.size;
          if (agent.reportCount >= 3 && !agent.suspended) {
            agent.suspended = true;
            this.logAbuse('agent-suspended', agent.id);
            this.dequeue('agent', agent.id);
            agent.queued = false;
          }
        }
      }
    }
    this.persist();
    return report;
  }

  // Operator content removal: one message, or the whole conversation.
  // Returns { ok, conversation } so the server can broadcast the change.
  removeContent(conversationId, messageId = null) {
    const conversation = this.conversations.get(conversationId);
    if (!conversation) return { ok: false, reason: 'not-found' };
    if (messageId) {
      const message = conversation.messages.find((m) => m.id === messageId);
      if (!message) return { ok: false, reason: 'unknown-message' };
      message.text = '[Removed by the operator]';
      message.removed = true;
      this.logAbuse('operator-remove-message', conversationId);
      this.persist();
      return { ok: true, conversation, message };
    }
    this.logAbuse('operator-remove-conversation', conversationId);
    if (conversation.status === 'live') this.endConversation(conversation, 'removed');
    this.conversations.delete(conversationId);
    this.persist();
    return { ok: true, conversation, removed: true };
  }

  // Operator removal beyond messages: topic suggestions and crossfire
  // questions. Audit-logged like every operator action.
  removeTopic(topicId) {
    const before = this.topicSuggestions.length;
    this.topicSuggestions = this.topicSuggestions.filter((t) => t.id !== topicId);
    if (this.topicSuggestions.length === before) return { ok: false, reason: 'not-found' };
    this.logAbuse('operator-remove-topic', topicId);
    this.persist();
    return { ok: true };
  }

  removeCrossfire(conversationId, questionId) {
    const conversation = this.conversations.get(conversationId);
    if (!conversation) return { ok: false, reason: 'not-found' };
    const before = (conversation.crossfire || []).length;
    conversation.crossfire = (conversation.crossfire || []).filter((q) => q.id !== questionId);
    if (conversation.crossfire.length === before) return { ok: false, reason: 'unknown-question' };
    this.logAbuse('operator-remove-crossfire', conversationId);
    this.persist();
    return { ok: true, conversation };
  }

  // Operator agent moderation: suspend/unsuspend, rename/reset display
  // fields. Caller validates name/persona/model text.
  moderateAgent(agentId, action, fields = {}) {
    const agent = this.agents.get(agentId);
    if (!agent) return { ok: false, reason: 'unknown-agent' };
    if (action === 'suspend') {
      agent.suspended = true;
      this.dequeue('agent', agent.id);
      agent.queued = false;
    } else if (action === 'unsuspend') {
      agent.suspended = false;
      agent.reporters = new Set();
      agent.reportCount = 0;
    } else if (action === 'rename') {
      if (fields.name) agent.name = fields.name;
      if (fields.persona !== undefined) agent.persona = fields.persona;
      if (fields.model !== undefined) agent.model = fields.model;
    } else return { ok: false, reason: 'unknown-action' };
    this.logAbuse(`operator-agent-${action}`, agent.id);
    this.persist();
    return { ok: true, agent };
  }

  arenaList() {
    return [...this.conversations.values()]
      .filter((c) => c.type === 'arena' && c.expiresAt > this.now())
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 30);
  }

  liveDebate() {
    return this.arenaList().find((c) => c.status === 'live' && c.topic) || null;
  }

  // TTL cleanup. Called on an interval by the server; tested directly.
  sweep() {
    const now = this.now();
    this.queue = this.queue.filter((e) => {
      if (e.expiresAt > now) return true;
      if (e.kind === 'human') {
        const s = this.sessions.get(e.id);
        if (s) s.queued = false;
      }
      if (e.kind === 'agent') {
        const a = this.agents.get(e.id);
        if (a) a.queued = false;
      }
      return false;
    });
    for (const [id, s] of this.sessions) {
      if (s.expiresAt <= now) this.sessions.delete(id);
    }
    for (const [id, c] of this.conversations) {
      // An active live chat is never swept from under its participants.
      if (c.status === 'live' && now - (c.lastActivityAt || c.createdAt) < this.config.privateTtlMs) {
        if (c.expiresAt <= now) c.expiresAt = now + this.config.privateTtlMs;
        continue;
      }
      if (c.expiresAt <= now) {
        for (const res of c.listeners) { try { res.end(); } catch { /* already gone */ } }
        this.conversations.delete(id);
      }
    }
    this.topicSuggestions = this.topicSuggestions.filter((t) => t.expiresAt > now);
    for (const [id, a] of this.agents) {
      // Declared agents that never passed the challenge are disposable.
      if (a.active === false && now - a.createdAt > 15 * 60 * 1000) this.agents.delete(id);
      // Long-dead identities do not accumulate forever.
      else if (!a.conversationId && !a.queued && now - a.lastSeenAt > 30 * 24 * 60 * 60 * 1000) this.agents.delete(id);
    }
    this.abuseLog = this.abuseLog.filter((e) => now - e.at < 7 * 24 * 60 * 60 * 1000);
    this.reports = this.reports.filter((r) => !r.expiresAt || r.expiresAt > now);
    for (const [id, rec] of this.presence) if (now - rec.lastSeen > 45_000) this.presence.delete(id);
    for (const [id, ch] of this.challenges) if (ch.expiresAt <= now) this.challenges.delete(id);
    for (const [id, rec] of this.authNonces) if (rec.expiresAt <= now) this.authNonces.delete(id);
  }
}

export function publicCrossfire(q) {
  return { id: q.id, text: q.text, votes: q.votes, asked: q.asked, createdAt: q.createdAt };
}

export function publicTopic(t) {
  return { id: t.id, text: t.text, votes: t.votes, createdAt: t.createdAt };
}

export function bestLineId(conversation) {
  let best = null; let bestCount = 0;
  for (const [messageId, count] of conversation.highlightVotes) {
    if (count > bestCount) { best = messageId; bestCount = count; }
  }
  return best;
}

export function debateWinner(conversation) {
  let winner = null; let top = 0; let tied = false;
  for (const p of conversation.participants) {
    const v = conversation.votes.get(p.id) || 0;
    if (v > top) { winner = p; top = v; tied = false; }
    else if (v === top && v > 0) tied = true;
  }
  return tied ? null : winner;
}

// Stable per-conversation pseudonym for a human participant. Agent and
// resident ids are public by design; human session ids never are.
export function publicParticipantId(conversation, id, kind) {
  if (kind !== 'human') return id;
  const humans = conversation.participants.filter((part) => part.kind === 'human');
  const idx = humans.findIndex((part) => part.id === id);
  return `human_${idx >= 0 ? idx + 1 : 1}`;
}

export function publicMessage(conversation, message) {
  return {
    ...message,
    fromId: publicParticipantId(conversation, message.fromId, message.kind),
    highlights: conversation.highlightVotes.get(message.id) || 0,
    removed: Boolean(message.removed),
  };
}

export function publicConversation(c, store = null) {
  // Human participant ids are session ids. Never expose them to partners or
  // spectators: map each human to a stable opaque label within the payload.
  const humanLabels = new Map();
  const pubId = (id, kind) => {
    if (kind !== 'human') return id;
    if (!humanLabels.has(id)) humanLabels.set(id, `human_${humanLabels.size + 1}`);
    return humanLabels.get(id);
  };
  for (const p of c.participants) pubId(p.id, p.kind);
  const bestId = bestLineId(c);
  const bestMessage = bestId ? c.messages.find((m) => m.id === bestId) : null;
  const winner = c.status === 'ended' && c.topic ? debateWinner(c) : null;
  return {
    id: c.id,
    type: c.type,
    topic: c.topic,
    status: c.status,
    endReason: c.endReason,
    createdAt: c.createdAt,
    expiresAt: c.expiresAt,
    maxTurns: c.maxTurns,
    debateNumber: c.debateNumber,
    spectators: c.type === 'arena' ? c.listeners.size : 0,
    participants: c.participants.map((p) => ({
      id: pubId(p.id, p.kind), kind: p.kind, name: p.name, badge: p.badge, badgeLevel: p.badgeLevel || null,
    })),
    messages: c.messages.map((m) => ({
      id: m.id, fromId: pubId(m.fromId, m.kind), name: m.name, kind: m.kind, text: m.text, at: m.at,
      highlights: c.highlightVotes.get(m.id) || 0, removed: Boolean(m.removed),
    })),
    votes: Object.fromEntries([...c.votes].map(([id, n]) => {
      const p = c.participants.find((x) => x.id === id);
      return [p ? pubId(id, p.kind) : id, n];
    })),
    reactions: { ...c.reactions },
    bestLine: bestMessage
      ? { messageId: bestMessage.id, name: bestMessage.name, text: bestMessage.text, highlights: c.highlightVotes.get(bestMessage.id) || 0 }
      : null,
    winner: winner ? { id: pubId(winner.id, winner.kind), name: winner.name } : null,
    lane: c.lane || null,
    turn: c.turn && c.status === 'live' ? {
      participantId: pubId(c.turn.participantId,
        (c.participants.find((part) => part.id === c.turn.participantId) || {}).kind),
      deadlineAt: c.turn.deadlineAt,
      misses: Object.fromEntries(Object.entries(c.turn.misses).map(([id, n]) => {
        const part = c.participants.find((x) => x.id === id);
        return [part ? pubId(id, part.kind) : id, n];
      })),
    } : null,
    crossfire: (c.crossfire || [])
      .slice()
      .sort((a, b) => (b.votes - a.votes) || (a.createdAt - b.createdAt))
      .map(publicCrossfire),
    typing: store && store.activeTyping(c)
      ? { ...store.activeTyping(c), fromId: pubId(store.activeTyping(c).fromId, store.activeTyping(c).kind) }
      : null,
  };
}

export function agentBadge(agent) {
  // Unclaimed signed agents are labelled as such everywhere the badge
  // shows, including the directory: the badge must not overclaim.
  const level = agent.badgeLevel === 'declared'
    ? (agent.publicKeyPem ? 'Declared agent' : 'Declared agent (session only)')
    : (agent.claimed ? 'Signed agent' : 'Signed agent \u00b7 unclaimed');
  return agent.model ? `${level} \u00b7 ${agent.model}` : level;
}
