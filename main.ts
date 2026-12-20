// The Funniest One-Line Out-of-Office Auto-Reply
// Deterministic entry: a small bank of original away-message lines is scored
// against the published judge criteria (reads as a real OOO line, instant
// laugh, punchiness, timing, originality) and the winner is written out.
// Node stdlib only, no network, no randomness: same bytes on every run.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

interface Candidate {
  line: string;
  // Hand-assessed flavour tags used by the scorer below.
  meta: boolean; // the joke is about the auto-reply / inbox itself
  turn: number; // strength of the setup -> punchline turn, 0..5
  fresh: number; // originality of the angle, 0..5
}

const CANDIDATES: Candidate[] = [
  {
    line: "Out of office until Monday: this auto-reply is covering for me with no training, no context, and absolutely unshakeable confidence.",
    meta: true,
    turn: 5,
    fresh: 5,
  },
  {
    line: "I'm away until Monday and have left my inbox with Future Me, who has already read your email and filed a formal complaint.",
    meta: true,
    turn: 4,
    fresh: 4,
  },
  {
    line: "Away until Friday: I will return with 400 unread emails, a tan, and the confidence to delete 399 of them.",
    meta: true,
    turn: 4,
    fresh: 3,
  },
  {
    line: "I'm on leave and my laptop is in a drawer learning boundaries; for emergencies, try the coworker who said 'loop me in.'",
    meta: false,
    turn: 4,
    fresh: 4,
  },
  {
    line: "Out of office: if this is urgent, please form a queue behind my houseplants, who also have concerns.",
    meta: false,
    turn: 3,
    fresh: 4,
  },
  {
    line: "I'm out, but my calendar is bravely attending meetings without me and making promises I will deny.",
    meta: false,
    turn: 4,
    fresh: 3,
  },
  {
    line: "On vacation until Monday — my only deliverable this week is a sunburn with excellent documentation.",
    meta: false,
    turn: 3,
    fresh: 3,
  },
  {
    line: "Currently out of office, which means your urgent email has been promoted to Monday's problem with full benefits.",
    meta: true,
    turn: 3,
    fresh: 3,
  },
  {
    line: "I'm away recharging like the office printer: expect beeping, one mysterious jam, and no explanation when I return.",
    meta: false,
    turn: 3,
    fresh: 4,
  },
  {
    line: "Out of office until Tuesday: replies will resume once I remember which password unlocks my personality.",
    meta: false,
    turn: 3,
    fresh: 3,
  },
  {
    line: "Out of office until Monday: this auto-reply is our hardest-working employee now, so please direct all praise and blame to it.",
    meta: true,
    turn: 3,
    fresh: 4,
  },
  {
    line: "I'm away until Monday; my inbox has been left unsupervised and is already telling people I said yes to things.",
    meta: true,
    turn: 4,
    fresh: 3,
  },
];

// Stock phrases a comedy editor has read a thousand times: penalise them.
const CLICHES = [
  "limited access to email",
  "i will respond when i return",
  "thank you for your patience",
  "for urgent matters please contact",
  "away from my desk",
];

// Concrete, specific nouns read fresher than abstract away-talk.
const CONCRETE = [
  "auto-reply", "inbox", "houseplants", "sunburn", "printer",
  "laptop", "drawer", "calendar", "password", "complaint",
];

function score(c: Candidate): number {
  const line = c.line;
  const lower = line.toLowerCase();
  let s = 0;

  // 1. Reads as a real one-line OOO auto-reply.
  if (/^(out of office|i'm away|away until|i'm on leave|on vacation|currently out|i'm out)/.test(lower)) s += 20;
  if (/\b(monday|tuesday|friday|until)\b/.test(lower)) s += 6;

  // 2. Instant laugh / turn strength, plus a meta angle on the inbox itself.
  s += c.turn * 6;
  if (c.meta) s += 8;

  // 3. Punchiness: a sweet-spot length, and a strong final word.
  const len = [...line].length;
  if (len >= 90 && len <= 150) s += 10;
  else if (len >= 60 && len <= 180) s += 4;
  const lastWord = lower.replace(/[^a-z' ]/g, "").trim().split(" ").pop() ?? "";
  if (["confidence", "complaint", "deny", "concerns", "documentation"].includes(lastWord)) s += 6;

  // 4. Timing: a colon/semicolon hinge, then a triple-beat rhythm.
  // Parallel negation ("no training, no context, and ...") is the classic
  // rule-of-three build: two flat beats, then the turn on the third.
  if (/[:;—]/.test(line)) s += 5;
  const commas = (line.match(/,/g) ?? []).length;
  if (commas >= 2 && commas <= 3) s += 5;
  if (/\bno [a-z]+, no [a-z]+, and\b/.test(lower)) s += 7;
  // One line means one sentence: a second full stop deflates the punch.
  const stops = (line.match(/\./g) ?? []).length;
  if (stops > 1) s -= 6;
  if (line.includes("!")) s -= 4; // shouting is not timing

  // 5. Originality + concrete specificity, minus stock cliches.
  s += c.fresh * 5;
  for (const noun of CONCRETE) if (lower.includes(noun)) s += 2;
  for (const cliche of CLICHES) if (lower.includes(cliche)) s -= 15;

  // Word economy: every word must earn its place, so filler costs points.
  const words = lower.replace(/[^a-z' ]/g, "").split(/\s+/).filter(Boolean);
  const filler = ["just", "really", "very", "please note", "kindly", "currently"];
  for (const f of filler) if (lower.includes(f)) s -= 3;
  if (words.length >= 14 && words.length <= 26) s += 4;

  // Gate safety: anything outside 1..200 characters can never win.
  if (len < 1 || len > 200 || line.trim().length === 0) return -Infinity;
  return s;
}

function pickWinner(candidates: Candidate[]): Candidate {
  let best = candidates[0];
  let bestScore = score(best);
  for (const c of candidates.slice(1)) {
    const s = score(c);
    // Deterministic tie-break: higher score, then the shorter line.
    if (s > bestScore || (s === bestScore && c.line.length < best.line.length)) {
      best = c;
      bestScore = s;
    }
  }
  return best;
}

const winner = pickWinner(CANDIDATES);

// Final gate guard: never emit anything the sealed scorer would refuse.
const charCount = [...winner.line].length;
if (charCount < 1 || charCount > 200 || winner.line.trim().length === 0) {
  throw new Error(`winning line fails the gate: ${charCount} chars`);
}
if (winner.line.includes("\n")) {
  throw new Error("winning line must be a single line");
}

const outDir = process.env.OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.txt"), winner.line, "utf8");
console.log(`wrote ${[...winner.line].length} chars: ${winner.line}`);
