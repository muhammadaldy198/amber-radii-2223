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
// The scan is Manacher's algorithm split into its two radius arrays:
// odd[i] counts palindromes centred on byte i (longest 2*odd[i]-1) and
// even[i] counts palindromes centred in the gap before byte i (longest
// 2*even[i]). No separator or sentinel bytes are woven into the line, so
// input holding ^, # or $ cannot be mistaken for markers. Seeding each
// centre from its mirror inside the furthest-reaching palindrome, capped
// at that palindrome's edge, keeps the work linear per line even when a
// line is 5,000 copies of one character.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const inputs = readdirSync(inDir).filter((name) => name.endsWith('.in'));
if (inputs.length !== 1) {
  throw new Error(`want one .in file, saw ${inputs.length}`);
}
const stem = inputs[0].slice(0, -3);
const bytes = readFileSync(`${inDir}/${inputs[0]}`);

// Radius scratch space shared by every line; sized off the whole file so
// the longest line the grader can send always fits.
const odd = new Int32Array(Math.max(1, bytes.length));
const even = new Int32Array(Math.max(1, bytes.length));

function longestPalindrome(start: number, n: number): number {
  if (n === 0) return 0;
  if (n === 1) return 1;
  if (n === 2) return bytes[start] === bytes[start + 1] ? 2 : 1;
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
    if (best === n) break;
  }
  if (best === n) return best;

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
