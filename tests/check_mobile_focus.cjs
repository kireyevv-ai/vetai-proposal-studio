const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function checkMobileFocus() {
  const browser = await chromium.launch({
    executablePath: process.env.VETAI_BROWSER_EXECUTABLE,
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    await page.goto(process.argv[2] || 'http://127.0.0.1:8501');
    await page.getByRole('button', { name: 'Сохранить бриф' }).waitFor();
    assert.equal(await page.evaluate(() => window.innerWidth), 390);

    const skip = page.getByRole('link', { name: 'Skip to main content' });
    const opener = page.getByRole('button', { name: 'Expand sidebar' });
    const isFocused = locator => locator.evaluate(element => element === document.activeElement);
    await page.keyboard.press('Tab');
    assert.ok(await isFocused(skip), 'First Tab reaches the skip link');
    await page.keyboard.press('Tab');
    assert.ok(await isFocused(opener), 'Second Tab skips the collapsed sidebar');

    await page.keyboard.press('Enter');
    await page.getByRole('button', { name: 'Collapse sidebar' }).waitFor();
    await page.waitForFunction(() =>
      document.querySelector('[data-testid="stSidebar"]').getBoundingClientRect().left >= 0);
    const brief = page.getByRole('radio', { name: 'Бриф', exact: true });
    // After the opener is removed, Tab can first cycle through the brief form.
    for (let i = 0; i < 40 && !await isFocused(brief); i++) {
      await page.keyboard.press('Tab');
    }
    assert.ok(await isFocused(brief), 'Tab can enter the open sidebar');
    await page.keyboard.press('ArrowDown');
    await page.getByRole('heading', { name: 'Коммерческое предложение', exact: true }).waitFor();
    console.log('Mobile keyboard regression passed at 390 px');
  } finally {
    await browser.close();
  }
}

checkMobileFocus().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
