import { spawn, spawnSync } from 'node:child_process';
const python = process.env.TISA_E2E_PYTHON || 'python';
const cwd = new URL('../../backend/', import.meta.url);
for (const args of [['migrate', '--noinput'], ['seed_e2e']]) {
  const result = spawnSync(python, ['manage.py', ...args, '--settings=config.e2e_settings'], { cwd, stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status || 1);
}
const server = spawn(python, ['manage.py', 'runserver', '127.0.0.1:8099', '--settings=config.e2e_settings', '--noreload'], { cwd, stdio: 'inherit' });
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.kill(signal));
server.on('exit', code => process.exit(code || 0));
