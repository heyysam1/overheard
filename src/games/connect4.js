// Connect Four, server-authoritative. Board is 6 rows x 7 columns,
// row 0 at the top. Cells: null, 'a' (first player), 'b' (second).

export const C4_ROWS = 6;
export const C4_COLS = 7;

export function emptyBoard() {
  return Array.from({ length: C4_ROWS }, () => new Array(C4_COLS).fill(null));
}

export function legalColumns(board) {
  const cols = [];
  for (let c = 0; c < C4_COLS; c += 1) {
    if (!board[0][c]) cols.push(c);
  }
  return cols;
}

// Returns { board, row } with a NEW board, or null if the column is
// full or out of range. Input board is never mutated.
export function drop(board, column, mark) {
  if (!Number.isInteger(column) || column < 0 || column >= C4_COLS) return null;
  if (mark !== 'a' && mark !== 'b') return null;
  for (let r = C4_ROWS - 1; r >= 0; r -= 1) {
    if (!board[r][column]) {
      const next = board.map((row) => row.slice());
      next[r][column] = mark;
      return { board: next, row: r };
    }
  }
  return null;
}

// Winning line through (row, col) for mark, or null. Returns the four
// [row, col] cells so the UI can highlight them.
export function winningLine(board, row, col, mark) {
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (const [dr, dc] of dirs) {
    const cells = [[row, col]];
    for (const sign of [1, -1]) {
      let r = row + dr * sign;
      let c = col + dc * sign;
      while (r >= 0 && r < C4_ROWS && c >= 0 && c < C4_COLS && board[r][c] === mark) {
        cells.push([r, c]);
        r += dr * sign;
        c += dc * sign;
      }
    }
    if (cells.length >= 4) return cells.slice(0, 4).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  }
  return null;
}

export function boardFull(board) {
  return board[0].every(Boolean);
}
