#!/usr/bin/env node
/**
 * fetch-screens.mjs — Pre-fetch Figma screens as static JSON.
 *
 * Usage:
 *   FIGMA_TOKEN=figd_xxx node scripts/fetch-screens.mjs "https://www.figma.com/design/abc123/My-File?node-id=0-1"
 *
 * Or with env file:
 *   echo "FIGMA_TOKEN=figd_xxx" > .env
 *   node scripts/fetch-screens.mjs "https://..."
 *
 * Output: public/screens.json
 */

import { writeFileSync, readFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = resolve(__dirname, '..');

// ── Load .env if present ──────────────────────────────────────────
function loadEnv() {
  const envPath = resolve(PROJECT_ROOT, '.env');
  if (existsSync(envPath)) {
    const lines = readFileSync(envPath, 'utf-8').split('\n');
    for (const line of lines) {
      const match = line.match(/^([^#=]+)=(.*)$/);
      if (match) {
        const key = match[1].trim();
        const val = match[2].trim().replace(/^["']|["']$/g, '');
        if (!process.env[key]) process.env[key] = val;
      }
    }
  }
}
loadEnv();

// ── Parse args ───────────────────────────────────────────────────
const figmaUrl = process.argv[2];
const token = process.env.FIGMA_TOKEN;

if (!figmaUrl) {
  console.error('Usage: node scripts/fetch-screens.mjs <figma-url>');
  console.error('Example: node scripts/fetch-screens.mjs "https://www.figma.com/design/abc123/My-File?node-id=0-1"');
  process.exit(1);
}

if (!token) {
  console.error('Error: FIGMA_TOKEN not set.');
  console.error('Set it via environment variable or .env file in the project root.');
  console.error('Get a token at: https://www.figma.com/developers/api#access-tokens');
  process.exit(1);
}

// ── Parse Figma URL ──────────────────────────────────────────────
function parseFigmaUrl(url) {
  try {
    const u = new URL(url);
    const match = u.pathname.match(/\/(design|file)\/([^/]+)/);
    if (!match) return null;
    const fileKey = match[2];
    const rawNodeId = u.searchParams.get('node-id');
    const nodeId = rawNodeId ? rawNodeId.replace('-', ':') : null;
    return { fileKey, nodeId };
  } catch {
    return null;
  }
}

const parsed = parseFigmaUrl(figmaUrl);
if (!parsed) {
  console.error('Error: Invalid Figma URL.');
  process.exit(1);
}

const { fileKey, nodeId } = parsed;
console.log(`\n🎨 Ash Feedback Lab — Screen Fetcher`);
console.log(`   File: ${fileKey}`);
console.log(`   Node: ${nodeId || '(entire file)'}\n`);

// ── Figma API helpers ────────────────────────────────────────────
const FIGMA_API = 'https://api.figma.com';

async function figmaFetch(path) {
  const res = await fetch(`${FIGMA_API}${path}`, {
    headers: { 'X-Figma-Token': token },
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Figma API ${res.status}: ${body.slice(0, 200)}`);
  }
  return res.json();
}

async function fetchImageAsBase64(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Image fetch failed: ${res.statusText}`);
  const buffer = Buffer.from(await res.arrayBuffer());
  return buffer.toString('base64');
}

// ── Main ─────────────────────────────────────────────────────────
async function main() {
  // Step 1: Discover frames
  console.log('📂 Discovering screens...');
  let children;

  if (nodeId) {
    const data = await figmaFetch(`/v1/files/${fileKey}/nodes?ids=${encodeURIComponent(nodeId)}`);
    const node = data.nodes?.[nodeId]?.document;
    if (!node) throw new Error(`Node ${nodeId} not found.`);
    children = node.children || [];
  } else {
    const data = await figmaFetch(`/v1/files/${fileKey}?depth=2`);
    const firstPage = data.document?.children?.[0];
    if (!firstPage) throw new Error('No pages found.');
    children = firstPage.children || [];
  }

  const frames = children.filter(
    c => c.type === 'FRAME' || c.type === 'COMPONENT' || c.type === 'COMPONENT_SET'
  );

  console.log(`   Found ${frames.length} frames\n`);

  if (frames.length === 0) {
    console.error('No frames found on this page.');
    process.exit(1);
  }

  // Step 2: Get rendered image URLs
  console.log('🖼️  Requesting renders from Figma...');
  const frameIds = frames.map(f => f.id);
  const idsParam = frameIds.map(id => encodeURIComponent(id)).join(',');
  const imagesData = await figmaFetch(
    `/v1/images/${fileKey}?ids=${idsParam}&format=png&scale=2`
  );
  const imageUrls = imagesData.images || {};

  // Step 3: Download each image as base64
  console.log('⬇️  Downloading images as base64...\n');
  const screens = [];

  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    const url = imageUrls[f.id];
    const label = `   [${i + 1}/${frames.length}] ${f.name}`;

    if (!url) {
      console.log(`${label} — ⚠️  no render URL, skipping`);
      continue;
    }

    try {
      const base64 = await fetchImageAsBase64(url);
      screens.push({
        id: f.id,
        name: f.name,
        type: f.type,
        width: Math.round(f.absoluteBoundingBox?.width || 0),
        height: Math.round(f.absoluteBoundingBox?.height || 0),
        imageBase64: base64,
      });
      const sizeKB = Math.round(base64.length * 0.75 / 1024);
      console.log(`${label} — ✅ ${sizeKB} KB`);
    } catch (err) {
      console.log(`${label} — ❌ ${err.message}`);
    }
  }

  // Step 4: Write to public/screens.json
  const outPath = resolve(PROJECT_ROOT, 'public', 'screens.json');
  const output = {
    fetchedAt: new Date().toISOString(),
    figmaUrl,
    fileKey,
    nodeId,
    screens,
  };

  writeFileSync(outPath, JSON.stringify(output));
  const sizeMB = (Buffer.byteLength(JSON.stringify(output)) / (1024 * 1024)).toFixed(1);

  console.log(`\n✅ Saved ${screens.length} screens to public/screens.json (${sizeMB} MB)`);
  console.log('   Run "npm run dev" to start the app — no Figma token needed at runtime.\n');
}

main().catch(err => {
  console.error(`\n❌ Fatal: ${err.message}`);
  process.exit(1);
});
