// For every line of the input case, write the length of the longest
// palindromic substring of that line.
//
// The grader mounts a single case: <id>.in is the only file in the input
// directory and the answers belong in <id>.out in the output directory.
// Under grade-local those directories arrive as MAKEFUN_INPUT_DIR and
// MAKEFUN_OUTPUT_DIR; on the server they are /input and /output.
//
// Bytes are compared exactly. Case, spaces and punctuation are ordinary
// characters, nothing is folded, trimmed or dropped, and an empty line
// answers 0. Lines end with LF, including the last one, so the piece
// after the final LF is not another line.
//
// Two mechanisms share the work. Most lines are settled by expanding
// around each centre, which is fast when palindromes are short. A work
// budget caps that expansion: lines built from repeats or short periods
// would make expansion quadratic, so when the budget runs out the line
// falls back to Manacher's algorithm in odd/even radius form over the
// raw bytes, with no separator or sentinel characters that input bytes
// could collide with. Either way the worst case stays linear per line.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const inputs = readdirSync(inDir).filter((name) => name.endsWith('.in'));
if (inputs.length !== 1) {
  throw new Error(`want one .in file, saw ${inputs.length}`);
}
const stem = inputs[0].slice(0, -3);
const bytes = readFileSync(`${inDir}/${inputs[0]}`);

const odd = new Int32Array(Math.max(1, bytes.length));
const even = new Int32Array(Math.max(1, bytes.length));

function manacher(start: number, n: number): number {
  let best = 1;
  let edgeLeft = 0;
  let edgeRight = -1;
  for (let i = 0; i < n; i++) {
    let r = i > edgeRight ? 1 : Math.min(odd[edgeLeft + edgeRight - i], edgeRight - i + 1);
    while (i - r >= 0 && i + r < n && bytes[start + i - r] === bytes[start + i + r]) r++;
    odd[i] = r;
    if (i + r - 1 > edgeRight) {
      edgeLeft = i - r + 1;
      edgeRight = i + r - 1;
    }
    if (2 * r - 1 > best) best = 2 * r - 1;
    if (best === n) return best;
  }
  edgeLeft = 0;
  edgeRight = -1;
  for (let i = 0; i < n; i++) {
    let r = i > edgeRight ? 0 : Math.min(even[edgeLeft + edgeRight - i + 1], edgeRight - i + 1);
    while (i - r - 1 >= 0 && i + r < n && bytes[start + i - r - 1] === bytes[start + i + r]) r++;
    even[i] = r;
    if (i + r - 1 > edgeRight) {
      edgeLeft = i - r;
      edgeRight = i + r - 1;
    }
    if (2 * r > best) best = 2 * r;
    if (best === n) break;
  }
  return best;
}

function longestPalindrome(start: number, n: number): number {
  if (n === 0) return 0;
  if (n === 1) return 1;
  if (n === 2) return bytes[start] === bytes[start + 1] ? 2 : 1;
  let best = 1;
  let budget = n <= 32 ? n * n + 64 : 4 * n + 64;
  for (let c = 0; c < n; c++) {
    let lo = c;
    let hi = c;
    while (lo >= 0 && hi < n && bytes[start + lo] === bytes[start + hi]) {
      if (--budget < 0) return manacher(start, n);
      if (hi - lo + 1 > best) best = hi - lo + 1;
      lo--;
      hi++;
    }
    lo = c - 1;
    hi = c;
    while (lo >= 0 && hi < n && bytes[start + lo] === bytes[start + hi]) {
      if (--budget < 0) return manacher(start, n);
      if (hi - lo + 1 > best) best = hi - lo + 1;
      lo--;
      hi++;
    }
    if (best === n) break;
  }
  return best;
}

const out: string[] = [];
let begin = 0;
for (let i = 0; i < bytes.length; i++) {
  if (bytes[i] === 10) {
    out.push(String(longestPalindrome(begin, i - begin)));
    begin = i + 1;
  }
}
if (begin < bytes.length) {
  out.push(String(longestPalindrome(begin, bytes.length - begin)));
}

mkdirSync(outDir, { recursive: true });
writeFileSync(`${outDir}/${stem}.out`, out.length ? out.join('\n') + '\n' : '');
