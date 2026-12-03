import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const python = process.env.TISA_E2E_PYTHON || 'python';
const cwd = new URL('../../backend/', import.meta.url);
const directory = mkdtempSync(join(tmpdir(), 'tisa-e2e-'));
const env = { ...process.env, TISA_E2E: '1', TISA_E2E_DB: join(directory, 'db.sqlite3') };
process.on('exit', () => rmSync(directory, { recursive: true, force: true }));
for (const args of [['migrate', '--noinput'], ['seed_e2e']]) {
  const result = spawnSync(python, ['manage.py', ...args, '--settings=config.setting.test'], { cwd, env, stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status || 1);
}
const server = spawn(python, ['manage.py', 'runserver', '127.0.0.1:8099', '--settings=config.setting.test', '--noreload'], { cwd, env, stdio: 'inherit' });
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.kill(signal));
server.on('exit', code => process.exit(code || 0));
