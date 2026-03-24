#!/usr/bin/env tsx

/**
 * IOI Quick Test — fires a single read event to verify the pipeline.
 * Usage: tsx scripts/quick-test.ts [--base-url URL]
 */

const args = process.argv.slice(2);
const idx = args.indexOf('--base-url');
const BASE_URL = idx !== -1 && args[idx + 1] ? args[idx + 1] : 'http://localhost:3000';

const C = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  cyan: '\x1b[36m',
  dim: '\x1b[2m',
};

interface Item {
  id: string;
  name: string;
  tags?: Array<{ epc: string }>;
}

interface Reader {
  id: string;
  name: string;
  type: string;
  zoneId: string;
}

async function main() {
  console.log(`${C.bold}${C.cyan}IOI Quick Test${C.reset} → ${BASE_URL}\n`);

  // Fetch items and readers
  console.log(`${C.dim}Fetching items...${C.reset}`);
  const itemsRes = await fetch(`${BASE_URL}/api/v1/items`);
  if (!itemsRes.ok) {
    console.error(`${C.red}Failed to fetch items: ${itemsRes.status}${C.reset}`);
    process.exit(1);
  }
  const items = (await itemsRes.json()) as Item[];

  console.log(`${C.dim}Fetching readers...${C.reset}`);
  const readersRes = await fetch(`${BASE_URL}/api/v1/readers`);
  if (!readersRes.ok) {
    console.error(`${C.red}Failed to fetch readers: ${readersRes.status}${C.reset}`);
    process.exit(1);
  }
  const readers = (await readersRes.json()) as Reader[];

  // Pick first item with a tag and first portal reader
  const item = items.find((i) => i.tags && i.tags.length > 0);
  const reader = readers.find((r) => r.type === 'RFID_PORTAL') || readers[0];

  if (!item || !item.tags || item.tags.length === 0) {
    console.error(`${C.red}No items with tags found. Run db:seed first.${C.reset}`);
    process.exit(1);
  }
  if (!reader) {
    console.error(`${C.red}No readers found. Run db:seed first.${C.reset}`);
    process.exit(1);
  }

  const epc = item.tags[0].epc;
  console.log(`${C.green}Using item:${C.reset}   ${item.name} (epc=${epc})`);
  console.log(`${C.green}Using reader:${C.reset} ${reader.name} (id=${reader.id})`);

  // Fire a single OUT event
  const body = {
    readerId: reader.id,
    epc,
    antennaPort: 1,
    rssi: -47,
    phase: 182.4,
    directionHint: 'out',
    timestamp: new Date().toISOString(),
  };

  console.log(`\n${C.cyan}Sending read event (OUT)...${C.reset}`);
  console.log(`${C.dim}POST /api/v1/read-events${C.reset}`);
  console.log(`${C.dim}${JSON.stringify(body, null, 2)}${C.reset}\n`);

  const res = await fetch(`${BASE_URL}/api/v1/read-events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = await res.json();

  if (res.ok) {
    console.log(`${C.green}${C.bold}✓ Pipeline responded ${res.status}${C.reset}`);
    console.log(JSON.stringify(data, null, 2));
  } else {
    console.log(`${C.red}${C.bold}✗ Pipeline error ${res.status}${C.reset}`);
    console.log(JSON.stringify(data, null, 2));
  }
}

main().catch((err) => {
  console.error(`${C.red}Error: ${err}${C.reset}`);
  process.exit(1);
});
