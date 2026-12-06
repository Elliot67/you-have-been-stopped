/**
 * Prepares a release: sets the version, commits and tags, then optionally pushes (the push starts the GitHub
 * `Release` workflow). Node built-ins only, run with `npm run release -- <x.y.z | patch | minor | major>`.
 * Guide: specs/technical/09-build-and-release.md.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';

const BUMPS = ['patch', 'minor', 'major'] as const;
type Bump = (typeof BUMPS)[number];

function fail(message: string): never {
  console.error(`\n✖ ${message}`);
  process.exit(1);
}

/** Runs a command and returns its trimmed output. */
function run(command: string, args: string[]): string {
  return execFileSync(command, args, { encoding: 'utf8' }).trim();
}

/** Runs a command with its output shown in the terminal. */
function runVisible(command: string, args: string[]): void {
  try {
    execFileSync(command, args, { stdio: 'inherit' });
  } catch {
    fail(`"${[command, ...args].join(' ')}" failed. Nothing was changed by the release.`);
  }
}

function parseVersion(version: string): [number, number, number] | null {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : null;
}

function nextVersion(current: string, input: string): string {
  if (!BUMPS.includes(input as Bump)) {
    if (!parseVersion(input)) fail(`"${input}" is not a version (x.y.z) nor one of ${BUMPS.join(', ')}.`);
    return input;
  }
  const parts = parseVersion(current) ?? fail(`Current version "${current}" is not x.y.z.`);
  const [major, minor, patch] = parts;
  if (input === 'major') return `${major + 1}.0.0`;
  if (input === 'minor') return `${major}.${minor + 1}.0`;
  return `${major}.${minor}.${patch + 1}`;
}

function isGreater(a: string, b: string): boolean {
  const pa = parseVersion(a)!;
  const pb = parseVersion(b)!;
  for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return pa[i]! > pb[i]!;
  return false;
}

/** Sets `version` in a JSON file (also `packages[""].version` for the lockfile), keeping npm's formatting. */
function setJsonVersion(file: string, version: string): void {
  const json = JSON.parse(readFileSync(file, 'utf8'));
  json.version = version;
  if (json.packages?.['']) json.packages[''].version = version;
  writeFileSync(file, `${JSON.stringify(json, null, 2)}\n`);
}

async function ask(question: string): Promise<boolean> {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question(`${question} (y/N) `);
  rl.close();
  return answer.trim().toLowerCase() === 'y';
}

// ---- Arguments ----

const input = process.argv[2];
if (!input) fail(`Usage: npm run release -- <x.y.z | ${BUMPS.join(' | ')}>`);

const current = JSON.parse(readFileSync('package.json', 'utf8')).version as string;
const version = nextVersion(current, input);
const tag = `v${version}`;
if (parseVersion(current) && !isGreater(version, current)) fail(`${version} is not greater than ${current}.`);

// ---- Git checks ----

if (run('git', ['branch', '--show-current']) !== 'main') fail('Releases are made from the main branch.');
if (run('git', ['status', '--porcelain'])) fail('The working tree is not clean: commit or stash your changes.');
run('git', ['fetch', '--tags', 'origin', 'main']);
if (run('git', ['rev-parse', 'HEAD']) !== run('git', ['rev-parse', 'origin/main'])) {
  fail('main is not up to date with origin/main: pull or push first.');
}
if (run('git', ['tag', '--list', tag])) fail(`Tag ${tag} already exists.`);

// ---- Code checks (same as the workflow, E2E excluded) ----

console.log(`\nRelease ${current} → ${version}\n`);
for (const script of ['compile', 'format:check', 'test']) runVisible('npm', ['run', script]);

// ---- Bump, commit, tag ----

setJsonVersion('package.json', version);
setJsonVersion('package-lock.json', version);
runVisible('git', ['commit', '--quiet', '-m', `chore: release ${tag}`, 'package.json', 'package-lock.json']);
// Annotated tag: `git push --follow-tags` only pushes annotated tags.
runVisible('git', ['tag', '-a', tag, '-m', tag]);
console.log(`\n✔ Commit "chore: release ${tag}" and tag ${tag} created.`);

if (await ask(`Push main and ${tag} to origin now? This starts the GitHub release.`)) {
  runVisible('git', ['push', '--follow-tags', 'origin', 'main']);
  console.log(`\n✔ Pushed. Follow the workflow in the GitHub "Actions" tab.`);
} else {
  console.log('\nNot pushed. When ready: git push --follow-tags origin main');
  console.log(`To cancel: git tag -d ${tag} && git reset --hard HEAD~1`);
}
