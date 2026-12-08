// Compiles and runs every demo sample on the local JDK and records the real test results.
// The demo page shows these recorded results; it never runs code itself.
import {spawnSync} from 'node:child_process';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const samples = path.join(root, 'samples');
export const PROBLEM_IDS = ['average-score', 'count-word', 'second-largest'];

function run(cmd, args) {
  const r = spawnSync(cmd, args, {encoding: 'utf8'});
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(' ')}\n${r.stderr || r.stdout}`);
  return r;
}

const version = spawnSync('java', ['-version'], {encoding: 'utf8'}).stderr.match(/version "([^"]+)"/)?.[1];
if (!version || Number(version.split('.')[0]) < 25) throw new Error('JDK 25 or newer is required, found ' + version);

const results = {jdk: version, problems: {}};
for (const id of PROBLEM_IDS) {
  results.problems[id] = {};
  for (const variant of ['attempt', 'fixed']) {
    const out = mkdtempSync(path.join(tmpdir(), 'forge-demo-'));
    try {
      run('javac', ['-encoding', 'UTF-8', '-d', out,
        path.join(samples, 'Report.java'), path.join(samples, id, 'Tests.java'), path.join(samples, id, variant, 'Solution.java')]);
      const rows = JSON.parse(run('java', ['-cp', out, 'Tests']).stdout);
      results.problems[id][variant] = rows;
      const passed = rows.filter(r => r.passed).length;
      console.log(`${id} ${variant}: ${passed}/${rows.length} passed`);
      for (const r of rows) if (!r.passed) console.log(`  x ${r.name}: expected ${r.expected}, actual ${r.actual}`);
    } finally {
      rmSync(out, {recursive: true, force: true});
    }
  }
  const {attempt, fixed} = results.problems[id];
  if (!fixed.every(r => r.passed)) throw new Error(id + ': the fixed sample must pass every test');
  if (attempt.every(r => r.passed)) throw new Error(id + ': the attempt must fail at least one test');
  if (attempt.map(r => r.name).join() !== fixed.map(r => r.name).join()) throw new Error(id + ': test lists differ');
}
writeFileSync(path.join(samples, 'results.json'), JSON.stringify(results, null, 2) + '\n');
console.log('JDK ' + version + ' · samples/results.json written');
