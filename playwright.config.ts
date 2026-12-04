import {defineConfig,devices} from '@playwright/test';
export default defineConfig({
 testDir:'./e2e',
 timeout:45000,
 retries:1,
 use:{baseURL:process.env.E2E_BASE_URL??'http://127.0.0.1:3000',trace:'retain-on-failure'},
 projects:[{name:'chromium',use:{...devices['Desktop Chrome']}}],
 webServer:{
  command:'npm run dev',
  url:'http://127.0.0.1:3000/login',
  reuseExistingServer:!process.env.CI,
  timeout:120000,
  env:{
    DATABASE_URL:process.env.DATABASE_URL??'postgres://trafficcloud:test@127.0.0.1:5432/trafficcloud',
    SESSION_SECRET:process.env.SESSION_SECRET??'e2e-local-test-secret-not-for-production-123456',
    APP_BASE_URL:'http://127.0.0.1:3000',
    SITE_ROOT:'/tmp/trafficcloud-test-sites'
  }
 }
});
