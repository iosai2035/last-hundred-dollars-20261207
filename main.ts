// What You'd Do With Your Last $100 — make.fun bounty entry.
// main.ts — Node 22, zero dependencies, deterministic, no network, no I/O
// outside writing the winning line to /output/entry.txt.
//
// Method: 18 original candidate lines, each scored by hand against the
// judge's five criteria (weights 5/4/3/2/1), each criterion 0-10. A hard
// validity filter (1-280 chars, single line, no leading/trailing
// whitespace) runs first; only valid lines can win. The highest total wins
// and is the only line written to /output/entry.txt. After writing, the
// program reads the file back and re-validates it, so a bad write can
// never pass silently.
//
// Scoring notes: criterion 1 (exact spend + why) and criterion 2 (a
// concrete buy, amount or moment) decide most pairwise fights, so the
// lines that name exact dollars and exact things outscore the merely
// warm ones. Criterion 4 rewards the honest detail; criterion 5 rewards
// lines where the punchword lands last and nothing after it is dead air.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const OUT_PATH = "/output/entry.txt";
const MAX_CHARS = 280;

// Judge criteria, most important first:
//  1. Says exactly what the last $100 is spent on and why, in one line.
//  2. Names a concrete buy, amount or moment — not a vague intention.
//  3. Lands for a wide audience: plain words, understood on one read.
//  4. Has a turn, a confession or an honest detail that makes it stick.
//  5. Fits one line with nothing wasted; every word doing work.
const WEIGHTS = [5, 4, 3, 2, 1];

interface Candidate {
  text: string;
  // Per-criterion scores, 0-10, in criteria order 1..5.
  scores: [number, number, number, number, number];
  note: string;
}

const CANDIDATES: Candidate[] = [
  {
    text: "I'd spend $80 on groceries and $20 on flowers for my wife, because food keeps us fed, but flowers remind her she's still the reason I come home.",
    scores: [9, 10, 9, 9, 7],
    note: "Exact split, concrete buys, honest why; rule of three in spirit (groceries, flowers, home).",
  },
  {
    text: "I'd spend my last $100 on one slow steak dinner, because I've rushed a thousand cheap meals and never once felt full.",
    scores: [9, 8, 9, 9, 9],
    note: "Punchword 'full' lands last with a double meaning; confession of a thousand rushed meals.",
  },
  {
    text: "I'd pay my electricity bill, because the last thing I want in the dark is to remember I chose takeaway over light.",
    scores: [9, 8, 9, 9, 8],
    note: "Concrete bill, honest regret, surprise turn from takeaway to light.",
  },
  {
    text: "I'd buy my dad the shoes he's been eyeing for a year, because he bought me mine every year and never once mentioned his.",
    scores: [9, 8, 9, 9, 7],
    note: "Exact moment, quiet confession, the turn is that his need was never said aloud.",
  },
  {
    text: "I'd spend my last $100 fixing my mum's washing machine, because she washed my clothes by hand for a year and called it nothing.",
    scores: [9, 8, 9, 9, 7],
    note: "Concrete repair, specific sacrifice, 'called it nothing' is the honest detail.",
  },
  {
    text: "I'd buy my son the bike he keeps pointing at, because a kid's face when he gets his bike is worth more than any $100 in a bank.",
    scores: [9, 8, 9, 9, 7],
    note: "Exact object and moment; the why is a feeling anyone who has kids knows.",
  },
  {
    text: "I'd spend my last $100 on a bus ticket, a sandwich, and a job interview suit, because the money's only gone if I stop moving.",
    scores: [9, 9, 8, 8, 7],
    note: "Rule of three (ticket, sandwich, suit); the third item breaks the pattern into hope.",
  },
  {
    text: "I'd spend my last $100 on a steak dinner for my mum, because she spent twenty years skipping hers so I could eat.",
    scores: [9, 8, 9, 9, 7],
    note: "Named meal, named person, twenty years of skipping is the confession.",
  },
  {
    text: "I'd buy one $100 bottle of perfume for my wife, because she's smelled my excuses for years and deserves something better.",
    scores: [8, 8, 8, 9, 7],
    note: "Self-deprecation lands; 'smelled my excuses' is the turn.",
  },
  {
    text: "I'd take my kids for ice cream and a movie, because they'll forget the money was our last, but they'll remember the afternoon.",
    scores: [8, 8, 9, 8, 6],
    note: "Concrete afternoon; the turn is what they remember versus what they forget.",
  },
  {
    text: "I'd spend my last $100 on pizza for the whole street, because if I'm going broke, I'm going broke with a full table and a good story.",
    scores: [8, 8, 9, 7, 6],
    note: "Generous and communal, but the why leans on bravado rather than honesty.",
  },
  {
    text: "I'd spend my last $100 on a train ticket home, because home is the only place where being broke still feels like enough.",
    scores: [8, 7, 9, 8, 8],
    note: "One concrete buy; 'still feels like enough' is a quiet, honest turn.",
  },
  {
    text: "I'd spend $100 on a fancy haircut and a clean shirt, because if I'm starting from zero, I'm starting from zero looking like I mean it.",
    scores: [8, 8, 8, 8, 7],
    note: "Concrete buys, defiant tone; the why is attitude more than need.",
  },
  {
    text: "I'd spend my last $100 on dinner with my best friend, because broke is bearable when someone laughs with you, and lonely when no one does.",
    scores: [8, 7, 8, 7, 5],
    note: "Warm but wordy; the second half repeats the first.",
  },
  {
    text: "I'd spend my last $100 on a proper goodbye dinner with the people I love, because if the money's gone anyway, I'd rather it taste like something.",
    scores: [8, 7, 8, 8, 7],
    note: "'Taste like something' is a good final image; the buy itself is vague.",
  },
  {
    text: "I'd pay the rent a day early and sleep easy, because peace of mind is the only thing I've never regretted buying.",
    scores: [8, 7, 8, 7, 8],
    note: "Concrete and responsible, but the confession is mild.",
  },
  {
    text: "I'd buy a hundred dollars' worth of lottery tickets, because one ticket is a dream and a hundred is a plan.",
    scores: [7, 8, 8, 6, 7],
    note: "Concrete and cheeky, but the why is a slogan, not an honest reason.",
  },
  {
    text: "I'd spend it all on books from the secondhand shop, because a broke person with a good book is never really broke.",
    scores: [7, 7, 8, 7, 8],
    note: "Tight and quotable, but 'books' is a category, not one concrete buy.",
  },
];

function isValid(text: string): boolean {
  if (text.length < 1 || text.length > MAX_CHARS) return false;
  if (text !== text.trim()) return false;
  if (text.includes("\n") || text.includes("\r")) return false;
  if (text.trim().length === 0) return false;
  return true;
}

function total(c: Candidate): number {
  return c.scores.reduce((sum, s, i) => sum + s * WEIGHTS[i], 0);
}

function main(): void {
  const rows = CANDIDATES.map((c) => ({
    candidate: c,
    valid: isValid(c.text),
    total: total(c),
  }));

  const valid = rows.filter((r) => r.valid);
  if (valid.length === 0) throw new Error("No valid candidate line.");

  valid.sort((a, b) => b.total - a.total);
  const winner = valid[0];
  const runnerUp = valid[1];

  console.log("Candidate scores (criterion weights 5/4/3/2/1, each 0-10):");
  for (const r of [...valid].sort((a, b) => b.total - a.total)) {
    console.log(
      `  ${String(r.total).padStart(3)}  [${r.candidate.scores.join(", ")}]  ${r.candidate.text.length} chars  ${r.candidate.text}`,
    );
  }
  console.log("");
  console.log(`Winner (${winner.total} pts): ${winner.candidate.text}`);
  console.log(`  chars: ${winner.candidate.text.length}`);
  console.log(`  breakdown: ${winner.candidate.scores.map((s, i) => `c${i + 1}=${s}x${WEIGHTS[i]}`).join(", ")}`);
  console.log(`  note: ${winner.candidate.note}`);
  if (runnerUp) {
    console.log(`Runner-up (${runnerUp.total} pts): ${runnerUp.candidate.text}`);
  }

  mkdirSync("/output", { recursive: true });
  writeFileSync(OUT_PATH, winner.candidate.text + "\n", "utf8");

  // Verify the write: read it back and check the gate's own conditions.
  const written = readFileSync(OUT_PATH, "utf8");
  const body = written.endsWith("\n") ? written.slice(0, -1) : written;
  if (body !== winner.candidate.text) {
    throw new Error("Written file does not match the winning line.");
  }
  if (!isValid(body)) {
    throw new Error("Written file fails the validity gate.");
  }
  console.log(`Wrote ${OUT_PATH} — verified: ${body.length} chars, single line, valid.`);
}

main();
