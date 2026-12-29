/* Starts the real Worker with its own empty storage and the given settings. */
import { spawn } from 'node:child_process';

export async function startWorker({ port, store, vars }) {
  const child = spawn('npx', ['wrangler', 'dev', '--local', '--port', String(port), '--inspector-port', String(port + 5000), '--persist-to', store, ...Object.entries(vars).flatMap(([k, v]) => ['--var', `${k}:${v}`])], { stdio: 'pipe', detached: true });
  const worker = { log: '' };
  for (const s of [child.stdout, child.stderr]) s.on('data', d => { worker.log += d; });
  const over = new Promise(done => child.on('exit', done));
  worker.stop = () => { try { process.kill(-child.pid); } catch { /* already gone */ } return over; };
  for (let i = 0; i < 80; i++) { if (await fetch(`http://localhost:${port}/api/health`).then(r => r.ok, () => false)) return worker; await new Promise(r => setTimeout(r, 400)); }
  throw new Error(`the Worker did not start: ${worker.log.slice(-600)}`);
}
