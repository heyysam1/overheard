// SQLite snapshot persistence via node:sqlite (built in, zero dependencies).
// The durable state (agents, arena conversations, topics, reports, abuse
// log, counters, pause flag, minimal hashed session identities) is a
// JSON snapshot split into section rows (head, agent chunks,
// conversation chunks) written with event-loop yields between them, so
// no single stringify or SQLite write stalls requests. Private chats
// are never persisted.
//
// Voter/reporter/operator identifiers are stored only as salted hashes.
// Preferred: the salt is derived from SESSION_SECRET (env, never stored),
// so a database leak alone cannot candidate-test the hashes. Only when
// SESSION_SECRET is unset does a generated salt live in a separate meta
// table; then whoever holds the DB can candidate-test hashes, which the
// README states plainly.
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { randomBytes, createHash } from 'node:crypto';

export function createPersister(dbPath, sessionSecret = '') {
  if (!dbPath) return null;
  let DatabaseSync;
  try {
    ({ DatabaseSync } = requireNodeSqlite());
  } catch (err) {
    console.warn(`SQLite unavailable (${err.message}). Running in-memory only; state will not survive restart.`);
    return null;
  }
  try {
    mkdirSync(dirname(dbPath), { recursive: true });
    const db = new DatabaseSync(dbPath);
    db.exec('PRAGMA journal_mode=WAL;'
      + ' CREATE TABLE IF NOT EXISTS state (id INTEGER PRIMARY KEY CHECK (id=1), json TEXT NOT NULL, saved_at INTEGER NOT NULL);'
      + ' CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);'
      + ' CREATE TABLE IF NOT EXISTS sections (key TEXT PRIMARY KEY, json TEXT NOT NULL, saved_at INTEGER NOT NULL)');
    const read = db.prepare('SELECT json FROM state WHERE id=1');
    const writeSection = db.prepare('INSERT INTO sections (key, json, saved_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET json=excluded.json, saved_at=excluded.saved_at');
    const readSections = db.prepare('SELECT key, json FROM sections');
    const deleteSection = db.prepare('DELETE FROM sections WHERE key=?');
    // Split a snapshot into bounded section rows.
    const sectionsOf = (snapshot) => {
      if (!snapshot || typeof snapshot !== 'object' || !('agents' in snapshot)) {
        return [['head', snapshot]];
      }
      const { agents = [], conversations = [], ...head } = snapshot;
      const sections = [['head', head]];
      // Small rows: no single SQLite write is a long block, and the
      // whole generation lands in one transaction (see writeAll).
      for (let i = 0; i < agents.length; i += 25) {
        sections.push([`agents:${i / 25}`, agents.slice(i, i + 25)]);
      }
      for (let i = 0; i < conversations.length; i += 1) {
        sections.push([`conv:${i}`, conversations.slice(i, i + 1)]);
      }
      return sections;
    };
    const readMeta = db.prepare('SELECT value FROM meta WHERE key=?');
    const writeMeta = db.prepare('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value');
    let timer = null;
    let pending = null; // snapshot object or () => snapshot/Promise; not built yet
    let generation = 0; // a sync flush supersedes any async one in flight
    // Chunked JSON assembly: arrays stringify in slices with event-loop
    // yields between them, so even a multi-megabyte snapshot never
    // blocks requests for one long stretch.
    const stringifyChunked = async (value) => {
      const yieldLoop = () => new Promise((resolve) => setImmediate(resolve));
      if (Array.isArray(value)) {
        const parts = [];
        // Primitive arrays (voter hashes) stringify in big slices;
        // object arrays go item by item so no slice is a long block.
        const primitive = value.every((item) => item === null || typeof item !== 'object');
        if (primitive) {
          for (let i = 0; i < value.length; i += 500) {
            parts.push(JSON.stringify(value.slice(i, i + 500)).slice(1, -1));
            await yieldLoop();
          }
          return `[${parts.filter(Boolean).join(',')}]`;
        }
        for (let i = 0; i < value.length; i += 5) {
          for (const item of value.slice(i, i + 5)) {
            parts.push(await stringifyChunked(item));
          }
          await yieldLoop();
        }
        return `[${parts.join(',')}]`;
      }
      if (value && typeof value === 'object') {
        const parts = [];
        let n = 0;
        for (const [key, val] of Object.entries(value)) {
          if (val === undefined) continue;
          parts.push(`${JSON.stringify(key)}:${await stringifyChunked(val)}`);
          n += 1;
          if (n % 20 === 0) await yieldLoop();
        }
        return `{${parts.join(',')}}`;
      }
      return JSON.stringify(value) ?? 'null';
    };
    // One generation, one transaction: section rows, stale-row
    // deletion and the generation marker commit together or not at
    // all. A kill mid-flush leaves either the whole old generation or
    // the whole new one on disk, never a mix (SQLite rolls the open
    // transaction back). Stringifying happens before BEGIN, chunked
    // with yields; row writes inside the transaction are also chunked
    // with yields between groups, so no stretch blocks requests.
    let savedGeneration = 0;
    let txOpen = false;
    const beginTx = () => { db.exec('BEGIN IMMEDIATE'); txOpen = true; };
    const endTx = (commit) => {
      try { db.exec(commit ? 'COMMIT' : 'ROLLBACK'); } catch { /* already closed */ }
      txOpen = false;
    };
    const writeRowsSync = (rows) => {
      const keep = new Set(rows.map(([key]) => key));
      const savedAt = Date.now();
      beginTx();
      try {
        for (const [key, json] of rows) writeSection.run(key, json, savedAt);
        for (const row of readSections.all()) {
          if (!keep.has(row.key)) deleteSection.run(row.key);
        }
        savedGeneration += 1;
        writeMeta.run('generation', String(savedGeneration));
        endTx(true);
      } catch (err) {
        endTx(false);
        throw err;
      }
    };
    // Flushes are serialised through one drain loop. A flush call
    // while another is in flight does NOT start a second writer
    // (that raced BEGIN against BEGIN and could land an older
    // generation last); it returns the in-flight promise, and the
    // loop picks up whatever `pending` holds next, so the newest
    // generation is never dropped and the returned promise resolves
    // only after it is on disk.
    let flushPromise = null;
    let inFlightJob = null; // job the drain loop has taken but not landed
    let inFlightSnapshot = null; // its built snapshot, once available
    let closed = false;
    const flush = () => {
      if (timer) { clearTimeout(timer); timer = null; }
      if (flushPromise) return flushPromise;
      if (pending === null) return Promise.resolve();
      flushPromise = (async () => {
        try {
          while (pending !== null) {
            const job = pending;
            pending = null;
            inFlightJob = job;
            const gen = generation;
            try {
              const snapshot = typeof job === 'function' ? await job() : job;
              inFlightSnapshot = snapshot;
              const sections = sectionsOf(snapshot);
              const rows = [];
              let superseded = false;
              for (const [key, value] of sections) {
                if (gen !== generation) { superseded = true; break; }
                rows.push([key, await stringifyChunked(value)]);
                await new Promise((resolve) => setImmediate(resolve));
              }
              // Generation check immediately before the write: a sync
              // flush that landed while we stringified wins, and this
              // older generation must not overwrite it.
              if (superseded || gen !== generation) { inFlightJob = null; inFlightSnapshot = null; continue; }
              const keep = new Set(rows.map(([key]) => key));
              const savedAt = Date.now();
              beginTx();
              try {
                let bytes = 0;
                for (const [key, json] of rows) {
                  if (gen !== generation) { superseded = true; break; }
                  writeSection.run(key, json, savedAt);
                  bytes += json.length;
                  if (bytes >= 262_144) {
                    bytes = 0;
                    await new Promise((resolve) => setImmediate(resolve));
                  }
                }
                if (superseded || gen !== generation) {
                  if (txOpen) endTx(false);
                  inFlightJob = null;
                  inFlightSnapshot = null;
                  continue;
                }
                for (const row of readSections.all()) {
                  if (!keep.has(row.key)) deleteSection.run(row.key);
                }
                savedGeneration += 1;
                writeMeta.run('generation', String(savedGeneration));
                endTx(true);
                inFlightJob = null;
                inFlightSnapshot = null;
              } catch (err) {
                if (txOpen) endTx(false);
                throw err;
              }
            } catch (err) {
              // One failed generation must not strand a newer pending
              // one: log and let the loop take the next.
              console.warn('SQLite save failed:', err.message);
            }
          }
        } finally {
          flushPromise = null;
          // A save that arrived after the loop drained but before
          // this finally ran still needs its writer.
          if (pending !== null && !timer) {
            timer = setTimeout(flush, 0);
            if (timer.unref) timer.unref();
          }
        }
      })();
      return flushPromise;
    };
    // Synchronous final flush for shutdown: build + stringify now.
    const flushSync = () => {
      generation += 1; // any async flush in flight is superseded
      if (timer) { clearTimeout(timer); timer = null; }
      // An async flush may hold an open transaction between chunk
      // yields. Roll it back; the sync generation below replaces it.
      if (txOpen) endTx(false);
      // The newest generation may be the one the async drain loop has
      // already taken (pending is null while it stringifies). Closing
      // must land that generation, not drop it: fall back to the
      // in-flight job when nothing newer is pending.
      if (pending === null && inFlightJob === null) return;
      const job = pending !== null ? pending : inFlightJob;
      const built = pending === null ? inFlightSnapshot : null;
      pending = null;
      inFlightJob = null;
      inFlightSnapshot = null;
      try {
        const snapshot = built !== null ? built
          : (typeof job === 'function' ? job() : job);
        if (snapshot && typeof snapshot.then === 'function') {
          // Async snapshot still building: return the promise so
          // close() can land this generation before closing the db
          // instead of dropping it.
          return snapshot.then((snap) => {
            writeRowsSync(sectionsOf(snap).map(([key, value]) => [key, JSON.stringify(value)]));
          }).catch((err) => { console.warn('SQLite save failed:', err.message); });
        }
        writeRowsSync(sectionsOf(snapshot).map(([key, value]) => [key, JSON.stringify(value)]));
      } catch (err) { console.warn('SQLite save failed:', err.message); }
    };
    return {
      // Stable per-install salt for hashing identifiers at rest.
      salt() {
        if (sessionSecret) {
          return createHash('sha256').update(`overheard-salt:${sessionSecret}`).digest('hex');
        }
        try {
          const row = readMeta.get('salt');
          if (row && row.value) return row.value;
          const value = randomBytes(32).toString('hex');
          writeMeta.run('salt', value);
          return value;
        } catch (err) {
          console.warn('SQLite salt unavailable:', err.message);
          return randomBytes(32).toString('hex');
        }
      },
      load() {
        try {
          const rows = readSections.all();
          if (rows.length) {
            const byKey = new Map(rows.map((r) => [r.key, JSON.parse(r.json)]));
            const head = byKey.get('head');
            if (!head || typeof head !== 'object') return head ?? null;
            const collect = (prefix) => [...byKey.entries()]
              .filter(([key]) => key.startsWith(prefix))
              .sort((a, b) => Number(a[0].slice(prefix.length)) - Number(b[0].slice(prefix.length)))
              .flatMap(([, value]) => value);
            return { ...head, agents: collect('agents:'), conversations: collect('conv:') };
          }
          const row = read.get(); // legacy single-row snapshot
          return row ? JSON.parse(row.json) : null;
        } catch (err) {
          console.warn('SQLite load failed, starting fresh:', err.message);
          return null;
        }
      },
      // Debounced all the way down: neither the snapshot build (when a
      // function is passed) nor the JSON stringify runs on the mutation
      // path, so a reaction stays O(1) however large the state grows.
      save(snapshotOrFn) {
        if (closed) return;
        pending = snapshotOrFn;
        if (!timer) {
          timer = setTimeout(flush, 250);
          if (timer.unref) timer.unref();
        }
      },
      flush,
      flushSync,
      close() {
        if (closed) return Promise.resolve();
        closed = true;
        const landed = flushSync();
        const finish = () => { try { db.close(); } catch { /* already closed */ } };
        if (landed && typeof landed.then === 'function') return landed.then(finish);
        finish();
        return Promise.resolve();
      },
    };
  } catch (err) {
    console.warn(`SQLite open failed (${err.message}). Running in-memory only; state will not survive restart.`);
    return null;
  }
}

function requireNodeSqlite() {
  // Synchronous builtin access without a top-level import, so older Node
  // versions without node:sqlite degrade to in-memory instead of crashing.
  return process.getBuiltinModule ? process.getBuiltinModule('node:sqlite') : (() => { throw new Error('node:sqlite not available'); })();
}
