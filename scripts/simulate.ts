#!/usr/bin/env tsx

/**
 * IOI Simulation Script
 * Fires realistic event sequences against the running IOI API.
 * Usage: tsx scripts/simulate.ts [--base-url URL] [--speed N] [--interactive]
 */

const BASE_URL_DEFAULT = 'http://localhost:3000';

// --- CLI Arg Parsing ---
const args = process.argv.slice(2);
function getArg(name: string, fallback: string): string {
  const idx = args.indexOf(`--${name}`);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : fallback;
}
const BASE_URL = getArg('base-url', BASE_URL_DEFAULT);
const SPEED = parseFloat(getArg('speed', '1'));
const INTERACTIVE = args.includes('--interactive');

// --- Colors ---
const C = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
  bgRed: '\x1b[41m',
  bgGreen: '\x1b[42m',
  bgYellow: '\x1b[43m',
  bgBlue: '\x1b[44m',
};

function log(color: string, prefix: string, msg: string) {
  console.log(`${color}${C.bold}[${prefix}]${C.reset} ${msg}`);
}

function header(text: string) {
  console.log(`\n${C.bgBlue}${C.white}${C.bold} ━━━ ${text} ━━━ ${C.reset}\n`);
}

// --- Helpers ---
async function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms / SPEED));
}

async function waitForEnter() {
  if (!INTERACTIVE) return;
  process.stdout.write(`${C.yellow}${C.bold}  ⏎  Press Enter to continue...${C.reset}`);
  return new Promise<void>((resolve) => {
    process.stdin.setRawMode?.(false);
    process.stdin.resume();
    process.stdin.once('data', () => {
      process.stdin.pause();
      resolve();
    });
  });
}

interface Item {
  id: string;
  name: string;
  priority: string;
  tags?: Array<{ epc: string }>;
}

interface Zone {
  id: string;
  name: string;
  type: string;
}

interface Reader {
  id: string;
  name: string;
  type: string;
  zoneId: string;
}

let stats = { events: 0, movements: 0, alerts: 0 };

async function apiFetch<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`);
  if (!res.ok) throw new Error(`GET ${path} failed: ${res.status}`);
  return res.json() as Promise<T>;
}

async function fireRead(
  readerId: string,
  epc: string,
  direction: string,
  label: string,
) {
  stats.events++;
  const body = {
    readerId,
    epc,
    antennaPort: 1,
    rssi: -45 + Math.floor(Math.random() * 10),
    phase: Math.round(Math.random() * 360 * 10) / 10,
    directionHint: direction,
    timestamp: new Date().toISOString(),
  };

  log(C.cyan, 'READ', `${label} → direction=${direction}`);

  const res = await fetch(`${BASE_URL}/api/v1/read-events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = (await res.json()) as Record<string, unknown>;

  if (res.ok) {
    const movement = data.movement as Record<string, unknown> | undefined;
    const alertsArr = data.alerts as Array<Record<string, unknown>> | undefined;
    if (movement) {
      stats.movements++;
      log(C.green, 'MOVE', `${movement.type} → zone: ${(movement as Record<string, unknown>).toZoneName || 'outside'}`);
    }
    if (alertsArr && alertsArr.length > 0) {
      for (const a of alertsArr) {
        stats.alerts++;
        const sevColor = a.severity === 'CRITICAL' ? C.bgRed : a.severity === 'WARNING' ? C.bgYellow : C.bgGreen;
        log(sevColor, 'ALERT', `${a.severity}: ${a.message}`);
      }
    }
    if (!movement && (!alertsArr || alertsArr.length === 0)) {
      log(C.dim, 'OK', `status=${res.status}`);
    }
  } else {
    log(C.red, 'ERR', `status=${res.status} ${JSON.stringify(data)}`);
  }
}

async function fireZoneRead(
  readerId: string,
  epc: string,
  label: string,
) {
  stats.events++;
  const body = {
    readerId,
    epc,
    antennaPort: 1,
    rssi: -40 + Math.floor(Math.random() * 10),
    phase: Math.round(Math.random() * 360 * 10) / 10,
    timestamp: new Date().toISOString(),
  };

  log(C.cyan, 'READ', `${label} (zone read)`);

  const res = await fetch(`${BASE_URL}/api/v1/read-events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = (await res.json()) as Record<string, unknown>;

  if (res.ok) {
    const movement = data.movement as Record<string, unknown> | undefined;
    const alertsArr = data.alerts as Array<Record<string, unknown>> | undefined;
    if (movement) {
      stats.movements++;
      log(C.green, 'MOVE', `${movement.type} → zone: ${(movement as Record<string, unknown>).toZoneName || 'current'}`);
    }
    if (alertsArr && alertsArr.length > 0) {
      for (const a of alertsArr) {
        stats.alerts++;
        const sevColor = a.severity === 'CRITICAL' ? C.bgRed : a.severity === 'WARNING' ? C.bgYellow : C.bgGreen;
        log(sevColor, 'ALERT', `${a.severity}: ${a.message}`);
      }
    }
    if (!movement && (!alertsArr || alertsArr.length === 0)) {
      log(C.dim, 'OK', `status=${res.status}`);
    }
  } else {
    log(C.red, 'ERR', `status=${res.status} ${JSON.stringify(data)}`);
  }
}

// --- Main ---
async function main() {
  console.log(`
${C.bold}${C.magenta}╔══════════════════════════════════════════╗
║           IOI  S I M U L A T O R         ║
╚══════════════════════════════════════════╝${C.reset}
  Target:  ${BASE_URL}
  Speed:   ${SPEED}x
  Mode:    ${INTERACTIVE ? 'Interactive' : 'Automatic'}
`);

  // --- Fetch real data ---
  log(C.blue, 'INIT', 'Fetching items, zones, and readers from API...');

  let items: Item[];
  let zones: Zone[];
  let readers: Reader[];
  try {
    items = await apiFetch<Item[]>('/api/v1/items');
    zones = await apiFetch<Zone[]>('/api/v1/zones');
    readers = await apiFetch<Reader[]>('/api/v1/readers');
  } catch (e) {
    log(C.red, 'FAIL', `Could not reach API at ${BASE_URL}. Is the server running?`);
    log(C.red, 'FAIL', `${e}`);
    process.exit(1);
  }

  log(C.green, 'INIT', `Found ${items.length} items, ${zones.length} zones, ${readers.length} readers`);

  // Build lookup maps
  const itemByName = new Map<string, Item>();
  for (const item of items) {
    itemByName.set(item.name, item);
  }

  const zoneByName = new Map<string, Zone>();
  for (const zone of zones) {
    zoneByName.set(zone.name, zone);
  }

  // Find readers by zone name
  const readerByZoneName = new Map<string, Reader>();
  for (const reader of readers) {
    const zone = zones.find((z) => z.id === reader.zoneId);
    if (zone) readerByZoneName.set(zone.name, reader);
  }

  // Get EPCs
  function getEpc(name: string): string {
    const item = itemByName.get(name);
    if (!item || !item.tags || item.tags.length === 0) {
      throw new Error(`No tag/EPC found for item "${name}"`);
    }
    return item.tags[0].epc;
  }

  const frontDoorReader = readerByZoneName.get('Front Door');
  const mudroomReader = readerByZoneName.get('Mudroom');
  const closetReader = readerByZoneName.get('Closet');

  if (!frontDoorReader) throw new Error('No Front Door reader found');
  if (!mudroomReader) throw new Error('No Mudroom reader found');
  if (!closetReader) throw new Error('No Closet reader found');

  // Print found data
  for (const item of items) {
    const epc = item.tags?.[0]?.epc || 'no tag';
    log(C.dim, 'DATA', `  ${item.name} [${item.priority}] epc=${epc}`);
  }

  // ━━━ PHASE 1: Morning Prep ━━━
  header('Phase 1: Morning Prep');
  await waitForEnter();

  log(C.yellow, 'SCENARIO', 'Wallet moves from pants to backpack zone');
  await fireZoneRead(closetReader.id, getEpc('Wallet'), 'Wallet detected near closet/backpack area');
  await delay(2000);

  log(C.yellow, 'SCENARIO', 'Keys still in mudroom — no change');
  await fireZoneRead(mudroomReader.id, getEpc('Keys'), 'Keys detected in mudroom');
  await delay(2000);

  log(C.yellow, 'SCENARIO', 'Work Badge picked up — detected in closet area');
  await fireZoneRead(closetReader.id, getEpc('Work Badge'), 'Work Badge detected near closet');
  await delay(2000);

  log(C.yellow, 'SCENARIO', 'Laptop already in backpack — detected in closet area');
  await fireZoneRead(closetReader.id, getEpc('Laptop'), 'Laptop detected near closet');
  await delay(2000);

  // ━━━ PHASE 2: Leaving Home ━━━
  header('Phase 2: Leaving Home');
  await waitForEnter();

  const leaveItems = ['Wallet', 'Keys', 'Backpack', 'Laptop', 'Work Badge'];
  for (const name of leaveItems) {
    log(C.yellow, 'SCENARIO', `${name} passing through front door → OUT`);
    await fireRead(frontDoorReader.id, getEpc(name), 'out', `${name} at front door`);
    await delay(1500);
  }

  log(C.dim, 'SCENARIO', 'Jacket stays home — no event');
  await delay(2000);

  // ━━━ PHASE 3: Partial Leave (demonstrates alerts) ━━━
  header('Phase 3: Partial Leave — Keys Forgot Something');
  await waitForEnter();

  log(C.yellow, 'SCENARIO', 'Keys come back IN (forgot something)');
  await fireRead(frontDoorReader.id, getEpc('Keys'), 'in', 'Keys at front door');
  await delay(3000);

  log(C.yellow, 'SCENARIO', 'Keys leave again → OUT');
  log(C.dim, 'SCENARIO', '(Between return and re-leave, wallet OUT + keys HOME = potential alert)');
  await fireRead(frontDoorReader.id, getEpc('Keys'), 'out', 'Keys at front door');
  await delay(2000);

  // ━━━ PHASE 4: Coming Home ━━━
  header('Phase 4: Coming Home');
  await waitForEnter();

  const returnItems = ['Wallet', 'Keys', 'Backpack', 'Laptop', 'Work Badge'];
  for (const name of returnItems) {
    log(C.yellow, 'SCENARIO', `${name} returning through front door → IN`);
    await fireRead(frontDoorReader.id, getEpc(name), 'in', `${name} at front door`);
    await delay(1500);
  }

  await delay(2000);

  log(C.yellow, 'SCENARIO', 'Wallet placed back in mudroom (near default zone)');
  await fireZoneRead(mudroomReader.id, getEpc('Wallet'), 'Wallet in mudroom');
  await delay(1500);

  log(C.yellow, 'SCENARIO', 'Keys placed in mudroom (default zone)');
  await fireZoneRead(mudroomReader.id, getEpc('Keys'), 'Keys in mudroom');
  await delay(1500);

  log(C.yellow, 'SCENARIO', 'Backpack placed in closet (default zone)');
  await fireZoneRead(closetReader.id, getEpc('Backpack'), 'Backpack in closet');
  await delay(1500);

  // ━━━ PHASE 5: Evening Misplacement ━━━
  header('Phase 5: Evening Misplacement');
  await waitForEnter();

  log(C.yellow, 'SCENARIO', 'Wallet found in mudroom (default = pants → misplaced!)');
  await fireZoneRead(mudroomReader.id, getEpc('Wallet'), 'Wallet detected in mudroom');
  await delay(2000);

  log(C.yellow, 'SCENARIO', 'Keys found in closet (default = mudroom → misplaced!)');
  await fireZoneRead(closetReader.id, getEpc('Keys'), 'Keys detected in closet');
  await delay(2000);

  // ━━━ Summary ━━━
  console.log(`
${C.bold}${C.magenta}╔══════════════════════════════════════════╗
║            SIMULATION COMPLETE           ║
╠══════════════════════════════════════════╣
║  Total Events:     ${String(stats.events).padStart(4)}                  ║
║  Movements:        ${String(stats.movements).padStart(4)}                  ║
║  Alerts:           ${String(stats.alerts).padStart(4)}                  ║
╚══════════════════════════════════════════╝${C.reset}
`);
}

main().catch((err) => {
  log(C.red, 'FATAL', `${err}`);
  process.exit(1);
});
