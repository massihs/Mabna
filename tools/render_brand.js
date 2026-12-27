// Rasterise SVG and HTML files with Playwright. Called by tools/make_brand.py.
const { chromium } = require('playwright');
(async () => {
  const jobs = JSON.parse(process.argv[2]);
  const browser = await chromium.launch();
  for (const j of jobs) {
    const page = await browser.newPage({ viewport: { width: j.w, height: j.h } });
    if (j.svg) {
      const svg = require('fs').readFileSync(j.svg, 'utf8');
      await page.setContent(`<html><body style="margin:0;background:transparent">${svg.replace('<svg ', `<svg width="${j.w}" height="${j.h}" `)}</body></html>`);
    } else {
      await page.goto('file://' + j.html, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
    }
    const jpg = j.out.endsWith('.jpg');
    await page.screenshot({ path: j.out, type: jpg ? 'jpeg' : 'png', quality: jpg ? 88 : undefined, omitBackground: !jpg });
    console.log('wrote', j.out.split('/assets/')[1] ? 'assets/' + j.out.split('/assets/')[1] : j.out);
    await page.close();
  }
  await browser.close();
})();
