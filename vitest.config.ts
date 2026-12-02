import { defineConfig } from 'vitest/config';
import { WxtVitest } from 'wxt/testing/vitest-plugin';

// Fixed timezone with DST, so period computations are deterministic.
process.env.TZ = 'Europe/Paris';

export default defineConfig({
  // 127.0.0.1 instead of "localhost": the Claude Code sandbox cannot resolve "localhost".
  plugins: [WxtVitest({ dev: { server: { host: '127.0.0.1' } } })],
  test: {
    include: ['**/*.test.ts'],
    exclude: ['node_modules/**', '.output/**', '.wxt/**', 'tests/e2e/**'],
  },
});
