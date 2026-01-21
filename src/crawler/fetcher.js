const axios = require('axios');
const { chromium } = require('playwright');
const robotsParser = require('robots-parser');
const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'crawler.log' })
  ]
});

class Fetcher {
  constructor() {
    this.browser = null;
  }

  async initBrowser() {
    if (!this.browser) {
      this.browser = await chromium.launch({ headless: true });
    }
  }

  async closeBrowser() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }

  async isCrawlAllowed(url) {
    try {
      const robotsUrl = new URL('/robots.txt', url).toString();
      const robotsTxt = await axios.get(robotsUrl).catch(() => null);
      if (!robotsTxt || robotsTxt.status !== 200) return true; // Default to allow if no robots.txt

      const robots = robotsParser(robotsUrl, robotsTxt.data);
      return robots.isAllowed(url, 'JobIndexBot') || robots.isAllowed(url, '*');
    } catch (error) {
      logger.error(`Error checking robots.txt for ${url}: ${error.message}`);
      return true; // Default to allow on error
    }
  }

  // Tier 1: Fast fetch using Axios
  async fetchStatic(url) {
    if (!await this.isCrawlAllowed(url)) {
      logger.warn(`Crawling disallowed for ${url}`);
      return null;
    }

    try {
      const response = await axios.get(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' },
        timeout: 10000
      });
      return { html: response.data, type: 'static' };
    } catch (error) {
      logger.error(`Static fetch failed for ${url}: ${error.message}`);
      return null;
    }
  }

  // Tier 2: Dynamic fetch using Playwright
  async fetchDynamic(url) {
    if (!await this.isCrawlAllowed(url)) {
      logger.warn(`Crawling disallowed for ${url}`);
      return null;
    }

    await this.initBrowser();
    const context = await this.browser.newContext({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' });
    const page = await context.newPage();

    try {
      await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
      const html = await page.content();
      await page.close();
      return { html, type: 'dynamic' };
    } catch (error) {
      logger.error(`Dynamic fetch failed for ${url}: ${error.message}`);
      await page.close();
      return null;
    }
  }
}

module.exports = new Fetcher();
