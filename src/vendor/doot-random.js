// Adapted from Doot Games, packages/games/src/games/quiz-or-die/logic.ts
// Copyright (c) 2026 the Doot contributors. MIT, see doot-LICENSE.txt.
// Keep the Mulberry32 cursor in the match so reloading preserves the next roll.
// Gameplay only. Never use for room credentials or controller tokens.
function nextGameRandom(match) {
  if (match.randomState === undefined)
    match.randomState = Math.floor(Math.random() * 4294967296);
  const a = match.randomState = (match.randomState + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
