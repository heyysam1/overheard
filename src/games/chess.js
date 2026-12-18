// Full chess rules, server-side. The server is the only authority on
// legality: clients submit a move in UCI form (e2e4, e7e8q) and it is
// applied only if it appears in the legal move list of the current
// position. Covers move generation, check, checkmate, stalemate,
// castling (including through-check), en passant, promotion, and draws
// by repetition, insufficient material and the fifty-move rule.
//
// Board: array of 64, index 0 = a8 ... 63 = h1 (FEN order). Pieces are
// single letters, uppercase = White, lowercase = Black, null = empty.

const FILES = 'abcdefgh';

export function squareName(i) {
  return FILES[i % 8] + String(8 - Math.floor(i / 8));
}

export function parseSquare(name) {
  if (typeof name !== 'string' || !/^[a-h][1-8]$/.test(name)) return -1;
  return (8 - Number(name[1])) * 8 + FILES.indexOf(name[0]);
}

const isWhite = (p) => p && p === p.toUpperCase();
const colorOf = (p) => (isWhite(p) ? 'w' : 'b');
const other = (c) => (c === 'w' ? 'b' : 'w');
const fileOf = (i) => i % 8;
const rankOf = (i) => Math.floor(i / 8); // 0 = rank 8

export function initialPosition() {
  return fromFen('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
}

export function fromFen(fen) {
  const parts = String(fen).trim().split(/\s+/);
  if (parts.length < 4) throw new Error('Bad FEN');
  const board = new Array(64).fill(null);
  const rows = parts[0].split('/');
  if (rows.length !== 8) throw new Error('Bad FEN');
  rows.forEach((row, r) => {
    let f = 0;
    for (const ch of row) {
      if (/[1-8]/.test(ch)) f += Number(ch);
      else if ('pnbrqkPNBRQK'.includes(ch)) { board[r * 8 + f] = ch; f += 1; }
      else throw new Error('Bad FEN');
    }
    if (f !== 8) throw new Error('Bad FEN');
  });
  const turn = parts[1] === 'b' ? 'b' : 'w';
  const castling = parts[2] === '-' ? '' : parts[2].replace(/[^KQkq]/g, '');
  const ep = parts[3] === '-' ? -1 : parseSquare(parts[3]);
  const halfmove = Math.max(0, Number.parseInt(parts[4] || '0', 10) || 0);
  const fullmove = Math.max(1, Number.parseInt(parts[5] || '1', 10) || 1);
  return { board, turn, castling, ep, halfmove, fullmove };
}

export function toFen(pos) {
  const rows = [];
  for (let r = 0; r < 8; r += 1) {
    let row = '';
    let empty = 0;
    for (let f = 0; f < 8; f += 1) {
      const p = pos.board[r * 8 + f];
      if (!p) empty += 1;
      else { if (empty) { row += empty; empty = 0; } row += p; }
    }
    if (empty) row += empty;
    rows.push(row);
  }
  return [
    rows.join('/'), pos.turn, pos.castling || '-',
    pos.ep >= 0 ? squareName(pos.ep) : '-', pos.halfmove, pos.fullmove,
  ].join(' ');
}

// Position identity for repetition: board, turn, castling, and en-passant
// only when an en-passant capture is actually possible (FIDE rule).
export function positionKey(pos) {
  let epPart = '-';
  if (pos.ep >= 0) {
    const pawn = pos.turn === 'w' ? 'P' : 'p';
    const r = rankOf(pos.ep) + (pos.turn === 'w' ? 1 : -1);
    for (const df of [-1, 1]) {
      const f = fileOf(pos.ep) + df;
      if (f >= 0 && f < 8 && r >= 0 && r < 8 && pos.board[r * 8 + f] === pawn) {
        epPart = squareName(pos.ep);
      }
    }
  }
  return `${pos.board.map((p) => p || '.').join('')} ${pos.turn} ${pos.castling || '-'} ${epPart}`;
}

function kingSquare(board, color) {
  return board.indexOf(color === 'w' ? 'K' : 'k');
}

export function isSquareAttacked(board, sq, byColor) {
  const f = fileOf(sq);
  const r = rankOf(sq);
  // Pawns: a white pawn attacks upward (decreasing rank index).
  const pawn = byColor === 'w' ? 'P' : 'p';
  const pr = byColor === 'w' ? r + 1 : r - 1;
  if (pr >= 0 && pr < 8) {
    for (const df of [-1, 1]) {
      const pf = f + df;
      if (pf >= 0 && pf < 8 && board[pr * 8 + pf] === pawn) return true;
    }
  }
  const knight = byColor === 'w' ? 'N' : 'n';
  for (const [df, dr] of [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]) {
    const nf = f + df; const nr = r + dr;
    if (nf >= 0 && nf < 8 && nr >= 0 && nr < 8 && board[nr * 8 + nf] === knight) return true;
  }
  const king = byColor === 'w' ? 'K' : 'k';
  for (let df = -1; df <= 1; df += 1) {
    for (let dr = -1; dr <= 1; dr += 1) {
      if (!df && !dr) continue;
      const nf = f + df; const nr = r + dr;
      if (nf >= 0 && nf < 8 && nr >= 0 && nr < 8 && board[nr * 8 + nf] === king) return true;
    }
  }
  const sliders = [
    { dirs: [[1, 0], [-1, 0], [0, 1], [0, -1]], pieces: byColor === 'w' ? 'RQ' : 'rq' },
    { dirs: [[1, 1], [1, -1], [-1, 1], [-1, -1]], pieces: byColor === 'w' ? 'BQ' : 'bq' },
  ];
  for (const { dirs, pieces } of sliders) {
    for (const [df, dr] of dirs) {
      let nf = f + df; let nr = r + dr;
      while (nf >= 0 && nf < 8 && nr >= 0 && nr < 8) {
        const p = board[nr * 8 + nf];
        if (p) {
          if (pieces.includes(p)) return true;
          break;
        }
        nf += df; nr += dr;
      }
    }
  }
  return false;
}

export function inCheck(pos, color = pos.turn) {
  const k = kingSquare(pos.board, color);
  return k >= 0 && isSquareAttacked(pos.board, k, other(color));
}

// Pseudo-legal moves for the side to move (king safety checked later,
// except castling transit squares which are checked here).
function pseudoMoves(pos) {
  const { board, turn } = pos;
  const moves = [];
  const push = (from, to, extra = {}) => moves.push({ from, to, ...extra });
  for (let i = 0; i < 64; i += 1) {
    const p = board[i];
    if (!p || colorOf(p) !== turn) continue;
    const f = fileOf(i);
    const r = rankOf(i);
    const type = p.toUpperCase();
    const targetOk = (to) => {
      const t = board[to];
      return !t || colorOf(t) !== turn;
    };
    if (type === 'P') {
      const dir = turn === 'w' ? -1 : 1;
      const startRank = turn === 'w' ? 6 : 1;
      const promoRank = turn === 'w' ? 0 : 7;
      const one = (r + dir) * 8 + f;
      if (r + dir >= 0 && r + dir < 8 && !board[one]) {
        if (r + dir === promoRank) {
          for (const promo of ['q', 'r', 'b', 'n']) push(i, one, { promotion: promo });
        } else push(i, one);
        const two = (r + 2 * dir) * 8 + f;
        if (r === startRank && !board[two]) push(i, two, { doublePush: true });
      }
      for (const df of [-1, 1]) {
        const nf = f + df;
        const nr = r + dir;
        if (nf < 0 || nf > 7 || nr < 0 || nr > 7) continue;
        const to = nr * 8 + nf;
        const t = board[to];
        if (t && colorOf(t) !== turn) {
          if (nr === promoRank) {
            for (const promo of ['q', 'r', 'b', 'n']) push(i, to, { promotion: promo, capture: true });
          } else push(i, to, { capture: true });
        } else if (!t && to === pos.ep) {
          push(i, to, { capture: true, enPassant: true });
        }
      }
    } else if (type === 'N' || type === 'K') {
      const deltas = type === 'N'
        ? [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]
        : [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
      for (const [df, dr] of deltas) {
        const nf = f + df; const nr = r + dr;
        if (nf < 0 || nf > 7 || nr < 0 || nr > 7) continue;
        const to = nr * 8 + nf;
        if (targetOk(to)) push(i, to, { capture: Boolean(board[to]) });
      }
      if (type === 'K') {
        // Castling: rights, empty squares, king not in/through check.
        const home = turn === 'w' ? 60 : 4; // e1 / e8
        if (i === home && !inCheck(pos, turn)) {
          const enemy = other(turn);
          const tryCastle = (right, rookSq, emptySqs, transitSq, destSq, side) => {
            if (!pos.castling.includes(right)) return;
            if (board[rookSq] !== (turn === 'w' ? 'R' : 'r')) return;
            if (emptySqs.some((s) => board[s])) return;
            if (isSquareAttacked(board, transitSq, enemy)) return;
            if (isSquareAttacked(board, destSq, enemy)) return;
            push(i, destSq, { castle: side });
          };
          if (turn === 'w') {
            tryCastle('K', 63, [61, 62], 61, 62, 'K');
            tryCastle('Q', 56, [57, 58, 59], 59, 58, 'Q');
          } else {
            tryCastle('k', 7, [5, 6], 5, 6, 'k');
            tryCastle('q', 0, [1, 2, 3], 3, 2, 'q');
          }
        }
      }
    } else {
      const dirs = type === 'B'
        ? [[1, 1], [1, -1], [-1, 1], [-1, -1]]
        : type === 'R'
          ? [[1, 0], [-1, 0], [0, 1], [0, -1]]
          : [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
      for (const [df, dr] of dirs) {
        let nf = f + df; let nr = r + dr;
        while (nf >= 0 && nf < 8 && nr >= 0 && nr < 8) {
          const to = nr * 8 + nf;
          const t = board[to];
          if (!t) push(i, to);
          else {
            if (colorOf(t) !== turn) push(i, to, { capture: true });
            break;
          }
          nf += df; nr += dr;
        }
      }
    }
  }
  return moves;
}

export function applyMove(pos, move) {
  const board = pos.board.slice();
  const piece = board[move.from];
  const captured = move.enPassant
    ? board[move.to + (pos.turn === 'w' ? 8 : -8)]
    : board[move.to];
  board[move.from] = null;
  if (move.enPassant) board[move.to + (pos.turn === 'w' ? 8 : -8)] = null;
  board[move.to] = move.promotion
    ? (pos.turn === 'w' ? move.promotion.toUpperCase() : move.promotion)
    : piece;
  if (move.castle) {
    const rank = pos.turn === 'w' ? 7 : 0;
    if (move.to % 8 === 6) { // kingside: rook h->f
      board[rank * 8 + 5] = board[rank * 8 + 7];
      board[rank * 8 + 7] = null;
    } else { // queenside: rook a->d
      board[rank * 8 + 3] = board[rank * 8 + 0];
      board[rank * 8 + 0] = null;
    }
  }
  let castling = pos.castling;
  if (piece === 'K') castling = castling.replace('K', '').replace('Q', '');
  if (piece === 'k') castling = castling.replace('k', '').replace('q', '');
  const rookHomes = { 63: 'K', 56: 'Q', 7: 'k', 0: 'q' };
  if (rookHomes[move.from]) castling = castling.replace(rookHomes[move.from], '');
  if (rookHomes[move.to] && captured) castling = castling.replace(rookHomes[move.to], '');
  const isPawn = piece.toUpperCase() === 'P';
  return {
    board,
    turn: other(pos.turn),
    castling,
    ep: move.doublePush ? (move.from + move.to) / 2 : -1,
    halfmove: isPawn || captured ? 0 : pos.halfmove + 1,
    fullmove: pos.turn === 'b' ? pos.fullmove + 1 : pos.fullmove,
    captured: captured || null,
  };
}

export function legalMoves(pos) {
  return pseudoMoves(pos).filter((move) => {
    const next = applyMove(pos, move);
    return !inCheck(next, pos.turn);
  });
}

export function moveToUci(move) {
  return squareName(move.from) + squareName(move.to) + (move.promotion || '');
}

// Parse a UCI string and match it against the legal list. Returns the
// legal move object or null. Anything else (SAN, garbage, illegal) is null.
export function findLegalMove(pos, uci) {
  if (typeof uci !== 'string') return null;
  const m = uci.trim().toLowerCase().match(/^([a-h][1-8])([a-h][1-8])([qrbn])?$/);
  if (!m) return null;
  const from = parseSquare(m[1]);
  const to = parseSquare(m[2]);
  const promo = m[3] || null;
  const candidates = legalMoves(pos).filter((mv) => mv.from === from && mv.to === to);
  if (!candidates.length) return null;
  if (candidates[0].promotion) {
    // Promotion must name the piece; default to queen only when the
    // client omitted it entirely is a silent choice, so require it.
    return candidates.find((mv) => mv.promotion === promo) || null;
  }
  return promo ? null : candidates[0];
}

export function moveToSan(pos, move) {
  let san;
  if (move.castle) {
    san = move.to % 8 === 6 ? 'O-O' : 'O-O-O';
  } else {
    const piece = pos.board[move.from];
    const type = piece.toUpperCase();
    const dest = squareName(move.to);
    if (type === 'P') {
      san = move.capture ? `${FILES[fileOf(move.from)]}x${dest}` : dest;
      if (move.promotion) san += `=${move.promotion.toUpperCase()}`;
    } else {
      // Disambiguate against other same-type pieces that can reach dest.
      const others = legalMoves(pos).filter((mv) => mv.to === move.to
        && mv.from !== move.from
        && pos.board[mv.from] && pos.board[mv.from].toUpperCase() === type);
      let dis = '';
      if (others.length) {
        const sameFile = others.some((mv) => fileOf(mv.from) === fileOf(move.from));
        const sameRank = others.some((mv) => rankOf(mv.from) === rankOf(move.from));
        if (!sameFile) dis = FILES[fileOf(move.from)];
        else if (!sameRank) dis = String(8 - rankOf(move.from));
        else dis = squareName(move.from);
      }
      san = `${type}${dis}${move.capture ? 'x' : ''}${dest}`;
    }
  }
  const next = applyMove(pos, move);
  if (inCheck(next, next.turn)) {
    san += legalMoves(next).length === 0 ? '#' : '+';
  }
  return san;
}

export function insufficientMaterial(board) {
  const pieces = board.filter(Boolean).map((p) => p.toUpperCase());
  const rest = pieces.filter((p) => p !== 'K');
  if (rest.length === 0) return true;
  if (rest.length === 1 && (rest[0] === 'B' || rest[0] === 'N')) return true;
  // King + bishop vs king + bishop, bishops on the same colour: dead.
  if (rest.length === 2 && rest.every((p) => p === 'B')) {
    const bishops = [];
    board.forEach((p, i) => { if (p && p.toUpperCase() === 'B') bishops.push(i); });
    const colours = bishops.map((i) => (fileOf(i) + rankOf(i)) % 2);
    if (colours[0] === colours[1]) return true;
  }
  return false;
}

// Can `color` possibly deliver checkmate with the material on the board?
// Used for flag-fall: if the opponent cannot mate, timeout is a draw.
export function canPossiblyMate(board, color) {
  const mine = board.filter((p) => p && colorOf(p) === color).map((p) => p.toUpperCase());
  const rest = mine.filter((p) => p !== 'K');
  if (rest.some((p) => ['P', 'R', 'Q'].includes(p))) return true;
  if (rest.length >= 2) return true; // two minors can mate with help
  return false;
}

// Game status after a move (or at start). historyKeys includes the current
// position key as its last entry.
export function gameStatus(pos, historyKeys = []) {
  const moves = legalMoves(pos);
  const check = inCheck(pos, pos.turn);
  if (moves.length === 0) {
    if (check) return { over: true, result: pos.turn === 'w' ? '0-1' : '1-0', reason: 'checkmate' };
    return { over: true, result: '1/2-1/2', reason: 'stalemate' };
  }
  if (insufficientMaterial(pos.board)) {
    return { over: true, result: '1/2-1/2', reason: 'insufficient-material' };
  }
  if (pos.halfmove >= 100) {
    return { over: true, result: '1/2-1/2', reason: 'fifty-move' };
  }
  const key = positionKey(pos);
  const occurrences = historyKeys.filter((k) => k === key).length;
  if (occurrences >= 3) {
    return { over: true, result: '1/2-1/2', reason: 'repetition' };
  }
  return { over: false, check, legalCount: moves.length };
}

export const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
