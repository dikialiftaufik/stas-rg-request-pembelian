import { existsSync, readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

const raw = process.env.TEST_DATABASE_URL;
if (!raw) throw new Error('Set TEST_DATABASE_URL to a disposable database ending in _test.');
const target = new URL(raw);
if (!['postgres:', 'postgresql:'].includes(target.protocol) || !target.pathname.endsWith('_test'))
  throw new Error('Integration database must end in _test.');
const local = (
  existsSync(new URL('./.env', import.meta.url))
    ? readFileSync(new URL('./.env', import.meta.url), 'utf8')
    : ''
).match(/^DATABASE_URL\s*=\s*["']?([^\r\n"']+)/m)?.[1];
for (const candidate of [process.env.DATABASE_URL, local]) {
  if (!candidate) continue;
  const production = new URL(candidate);
  if (
    production.hostname === target.hostname &&
    (production.port || '5432') === (target.port || '5432') &&
    production.pathname === target.pathname
  )
    throw new Error('Refusing integration tests on the working database.');
}
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.integration.spec.ts'],
    fileParallelism: false,
    maxWorkers: 1,
    testTimeout: 60000,
    hookTimeout: 60000,
    env: {
      DATABASE_URL: raw,
      NODE_ENV: 'test',
      JWT_SECRET: 'isolated-test-secret-never-used-in-production',
      COOKIE_SECURE: 'false',
    },
  },
});
