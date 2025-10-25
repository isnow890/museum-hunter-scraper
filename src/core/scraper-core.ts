import {
  chromium,
  Browser,
  BrowserContext,
  Page,
  devices,
} from '@playwright/test';
import { CommonReturnType } from '../types/common-return.types';

export abstract class ScraperCore {
  protected browser!: Browser;
  protected context!: BrowserContext;
  protected page!: Page;

  async init(mobile: boolean = false): Promise<void> {
    //http 사용가능하게끔
    let contextOptions = { ignoreHTTPSErrors: true } as Record<string, unknown>;
    if (mobile) {
      const iPhone = devices['iPhone 12'];
      contextOptions = { ...contextOptions, ...iPhone };
    }
    // this.browser = await chromium.launch({ headless: false });
    this.browser = await chromium.launch({ headless: true });
    this.context = await this.browser.newContext(contextOptions);
    this.page = await this.context.newPage();
  }

  async close(): Promise<void> {
    try {
      if (this.page && typeof this.page.close === 'function') {
        await this.page.close();
        this.page = null as any;
      }
      if (this.context && typeof this.context.close === 'function') {
        await this.context.close();
        this.context = null as any;
      }
      if (this.browser && typeof this.browser.close === 'function') {
        await this.browser.close();
        this.browser = null as any;
      }
    } catch (error) {
      // 필요시 logger.error로 에러 로깅
    }
  }
  abstract scrape(): Promise<CommonReturnType[]>;
}
