import {defineConfig,devices} from '@playwright/test';
export default defineConfig({testDir:'./tests',timeout:30000,use:{baseURL:'http://localhost:3000'},projects:[{name:'desktop',use:{...devices['Desktop Chrome']}},{name:'mobile',use:{...devices['iPhone 13'],browserName:'chromium'}}],webServer:{command:'npm run dev',url:'http://localhost:3000',reuseExistingServer:true,timeout:120000}});
