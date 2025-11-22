const fs = require('fs');
const path = require('path');
const axios = require('axios');
const puppeteer = require('puppeteer');

const TARGET = 'https://buydigitalcreatives.com/';
const OUTPUT_DIR = path.join(__dirname, '..', 'public');

function ensureDir(filePath) {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
}

function safeFilenameFromUrl(u) {
  // remove query and hash
  const parsed = new URL(u);
  let pathname = parsed.pathname;
  if (pathname.endsWith('/')) pathname += 'index.html';
  return pathname;
}

async function downloadBinary(url, destPath) {
  try {
    const res = await axios.get(url, { responseType: 'arraybuffer', timeout: 30000 });
    ensureDir(destPath);
    fs.writeFileSync(destPath, res.data);
    console.log('Saved', destPath);
  } catch (err) {
    console.warn('Failed to download', url, err.message);
  }
}

async function main() {
  if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto(TARGET, { waitUntil: 'networkidle2', timeout: 60000 });

  const html = await page.content();

  // Extract asset URLs from the page
  const assets = await page.evaluate(() => {
    const urls = new Set();
    const add = (u) => { if (u) urls.add(u); };
    document.querySelectorAll('link[rel="stylesheet"]').forEach(n => add(n.href));
    document.querySelectorAll('script[src]').forEach(n => add(n.src));
    document.querySelectorAll('img[src]').forEach(n => add(n.src));
    document.querySelectorAll('source[src]').forEach(n => add(n.src));
    // background images in inline styles
    document.querySelectorAll('*').forEach(n => {
      const cs = getComputedStyle(n);
      if (!cs) return;
      const bg = cs.getPropertyValue('background-image');
      if (bg && bg !== 'none') {
        const m = bg.match(/url\(["']?(.*?)["']?\)/);
        if (m && m[1]) add(m[1]);
      }
    });
    return Array.from(urls);
  });

  // Normalize and filter assets
  const absAssets = assets.map(a => {
    try { return new URL(a, TARGET).href; } catch { return null; }
  }).filter(Boolean);

  // Download assets
  for (const a of absAssets) {
    const pathname = safeFilenameFromUrl(a);
    const dest = path.join(OUTPUT_DIR, pathname);
    await downloadBinary(a, dest);
  }

  // Save the main HTML. Replace absolute URLs that we downloaded with local paths (pathname)
  let localHtml = html;
  for (const a of absAssets) {
    try {
      const parsed = new URL(a);
      const href = parsed.href;
      const localPath = parsed.pathname; // absolute path starting with /
      // replace occurrences of the full URL with the local absolute path
      localHtml = localHtml.split(href).join(localPath);
    } catch (e) {}
  }

  const indexPath = path.join(OUTPUT_DIR, 'index.html');
  fs.writeFileSync(indexPath, localHtml, 'utf8');
  console.log('Saved', indexPath);

  await browser.close();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
