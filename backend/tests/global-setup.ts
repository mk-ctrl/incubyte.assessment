import { execSync } from 'node:child_process';

/** Brings the test database schema up to date once, before any test file runs. */
export default function setup(): void {
  execSync('npx prisma migrate deploy', {
    stdio: 'ignore',
    env: {
      ...process.env,
      DATABASE_URL:
        process.env.TEST_DATABASE_URL ?? 'postgresql://tickets:tickets@localhost:5433/tickets_test',
    },
  });
}
