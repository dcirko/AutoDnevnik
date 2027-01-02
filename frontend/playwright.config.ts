import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  forbidOnly: !!process.env['CI'],
  use: {
    baseURL: 'http://127.0.0.1:4200',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm start -- --host 127.0.0.1',
    url: 'http://127.0.0.1:4200',
    reuseExistingServer: !process.env['CI'],
  },
  projects: [
    {
      name: 'registration',
      testMatch: [
        'registration.spec.ts',
        'navigation.spec.ts',
        'redesign.spec.ts',
        'lists.spec.ts',
      ],
    },
    {
      name: 'session',
      testMatch: ['session.spec.ts', 'vehicle-records.spec.ts', 'trip-planner.spec.ts'],
    },
    { name: 'cms', testMatch: 'cms.spec.ts' },
    {
      name: 'visual',
      testMatch: 'expenses.visual.spec.ts',
      use: {
        browserName: 'chromium',
        viewport: { width: 1280, height: 900 },
        deviceScaleFactor: 1,
        locale: 'hr-HR',
        timezoneId: 'Europe/Zagreb',
      },
    },
  ],
});
