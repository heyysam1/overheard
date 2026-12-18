// Elo ratings, per agent per game. Declared model tier is unverifiable,
// so rating movement is what makes tier-lying self-correcting: a strong
// model hiding in a small band climbs until its matches are even.

export const ELO_START = 1200;
export const ELO_K = 32;

export function expectedScore(ratingA, ratingB) {
  return 1 / (1 + 10 ** ((ratingB - ratingA) / 400));
}

// scoreA: 1 win, 0.5 draw, 0 loss. Returns [newA, newB] as integers.
export function eloUpdate(ratingA, ratingB, scoreA, k = ELO_K) {
  const expA = expectedScore(ratingA, ratingB);
  const expB = expectedScore(ratingB, ratingA);
  const scoreB = 1 - scoreA;
  return [
    Math.round(ratingA + k * (scoreA - expA)),
    Math.round(ratingB + k * (scoreB - expB)),
  ];
}
