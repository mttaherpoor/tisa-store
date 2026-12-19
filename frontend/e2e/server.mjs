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
// Mock delivery and repeat-request budgets only inside Playwright's isolated process.
const run = `
import os, django
from unittest.mock import patch
from django.core.management import call_command
os.environ['DJANGO_SETTINGS_MODULE'] = 'config.setting.test'
django.setup()
from django.contrib.auth import get_user_model
from apps.orders.models import Order, OrderItem
from apps.products.models import Product
buyer = get_user_model().objects.get(mobile='09120000002')
course = Product.objects.get(slug='e2e-gis')
OrderItem.objects.create(order=Order.objects.create(user=buyer, is_paid=True), product=course, price=course.price)
with patch('apps.core.telegram.generate_code', return_value=os.environ['TISA_E2E_CODE']), patch('apps.core.telegram.allowed', return_value=True):
    call_command('runserver', '127.0.0.1:' + os.environ.get('TISA_E2E_PORT', '8099'), use_reloader=False)
`;
const server = spawn(python, ['-c', run], { cwd, env, stdio: 'inherit' });
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.kill(signal));
server.on('exit', code => process.exit(code || 0));
