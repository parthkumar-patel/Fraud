const { chromium, devices } = require('@playwright/test');

async function clickIfVisible(page, locator) {
  try {
    if (await locator.isVisible({ timeout: 800 })) {
      await locator.click({ force: true });
      await page.waitForTimeout(900);
      return true;
    }
  } catch {
    return false;
  }

  return false;
}

async function main() {
  const browser = await chromium.launch({
    executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
  });

  const context = await browser.newContext({
    ...devices['iPhone 13'],
  });
  const page = await context.newPage();

  await page.goto('http://127.0.0.1:8081', {
    waitUntil: 'domcontentloaded',
    timeout: 120000,
  });
  await page.waitForTimeout(2000);

  await clickIfVisible(page, page.getByText(/already a member\? log in/i));
  await clickIfVisible(page, page.getByText(/^sign in with email$/i));
  await clickIfVisible(page, page.getByText(/^sign in$/i));
  await page.goto('http://127.0.0.1:8081/welcome-checklist', {
    waitUntil: 'domcontentloaded',
    timeout: 120000,
  });
  await page.waitForTimeout(1500);
  await clickIfVisible(page, page.getByText(/enter dashboard/i));
  await page.waitForTimeout(2200);

  await page.screenshot({ path: '/tmp/fraud-mobile-home-3.png', fullPage: true });

  await page.getByText(/^ranks$/i).click({ force: true });
  await page.waitForTimeout(2200);
  await page.screenshot({ path: '/tmp/fraud-mobile-ranks-3.png', fullPage: true });

  await page.getByText(/^me$/i).click({ force: true });
  await page.waitForTimeout(4200);
  await page.screenshot({ path: '/tmp/fraud-mobile-me-3.png', fullPage: true });

  await page.getByText(/^hub$/i).click({ force: true });
  await page.waitForTimeout(2200);
  await page.screenshot({ path: '/tmp/fraud-mobile-hub-3.png', fullPage: true });

  await browser.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
