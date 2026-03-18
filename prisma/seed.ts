import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding IOI database...');

  // Create household
  const household = await prisma.household.create({
    data: {
      name: 'My Home',
    },
  });
  console.log(`Created household: ${household.name}`);

  // Create user
  const user = await prisma.user.create({
    data: {
      email: 'user@ioi.local',
      name: 'IOI User',
      householdId: household.id,
    },
  });
  console.log(`Created user: ${user.name}`);

  // Create zones
  const zones = await Promise.all([
    prisma.zone.create({
      data: { name: 'Front Door', type: 'DOORWAY', householdId: household.id },
    }),
    prisma.zone.create({
      data: { name: 'Mudroom', type: 'STORAGE', householdId: household.id },
    }),
    prisma.zone.create({
      data: { name: 'Closet', type: 'STORAGE', householdId: household.id },
    }),
    prisma.zone.create({
      data: { name: 'Backpack', type: 'PERSONAL', householdId: household.id },
    }),
    prisma.zone.create({
      data: { name: 'Pants', type: 'PERSONAL', householdId: household.id },
    }),
    prisma.zone.create({
      data: { name: 'Dresser', type: 'STORAGE', householdId: household.id },
    }),
    prisma.zone.create({
      data: { name: 'Garage', type: 'STORAGE', householdId: household.id },
    }),
  ]);

  const zoneMap = new Map(zones.map((z) => [z.name, z]));
  console.log(`Created ${zones.length} zones`);

  // Create readers
  const frontDoorZone = zoneMap.get('Front Door')!;
  const mudroomZone = zoneMap.get('Mudroom')!;
  const closetZone = zoneMap.get('Closet')!;

  const readers = await Promise.all([
    prisma.reader.create({
      data: {
        name: 'Front Door Portal',
        type: 'RFID_PORTAL',
        zoneId: frontDoorZone.id,
        householdId: household.id,
      },
    }),
    prisma.reader.create({
      data: {
        name: 'Mudroom Shelf Reader',
        type: 'RFID_ZONE',
        zoneId: mudroomZone.id,
        householdId: household.id,
      },
    }),
    prisma.reader.create({
      data: {
        name: 'Closet Reader',
        type: 'RFID_ZONE',
        zoneId: closetZone.id,
        householdId: household.id,
      },
    }),
  ]);
  console.log(`Created ${readers.length} readers`);

  // Create items with tags and initial states
  const pantsZone = zoneMap.get('Pants')!;
  const backpackZone = zoneMap.get('Backpack')!;
  const dresserZone = zoneMap.get('Dresser')!;

  const itemsData = [
    {
      name: 'Wallet',
      priority: 'ESSENTIAL' as const,
      defaultZoneId: pantsZone.id,
      epc: '300833B2DDD9014000000001',
    },
    {
      name: 'Keys',
      priority: 'ESSENTIAL' as const,
      defaultZoneId: mudroomZone.id,
      epc: '300833B2DDD9014000000002',
    },
    {
      name: 'Backpack',
      priority: 'NORMAL' as const,
      defaultZoneId: closetZone.id,
      epc: '300833B2DDD9014000000003',
    },
    {
      name: 'Laptop',
      priority: 'HIGH' as const,
      defaultZoneId: backpackZone.id,
      epc: '300833B2DDD9014000000004',
    },
    {
      name: 'Work Badge',
      priority: 'HIGH' as const,
      defaultZoneId: dresserZone.id,
      epc: '300833B2DDD9014000000005',
    },
    {
      name: 'Jacket',
      priority: 'LOW' as const,
      defaultZoneId: closetZone.id,
      epc: '300833B2DDD9014000000006',
    },
  ];

  const items = [];
  for (const itemData of itemsData) {
    const item = await prisma.item.create({
      data: {
        name: itemData.name,
        priority: itemData.priority,
        householdId: household.id,
        defaultZoneId: itemData.defaultZoneId,
        tags: {
          create: { epc: itemData.epc },
        },
        state: {
          create: {
            status: 'HOME',
            currentZoneId: itemData.defaultZoneId,
            changedFromDefault: false,
            lastSeenAt: new Date(),
          },
        },
      },
    });
    items.push(item);
  }
  console.log(`Created ${items.length} items with tags and states`);

  // Create kits
  const walletItem = items.find((i) => i.name === 'Wallet')!;
  const keysItem = items.find((i) => i.name === 'Keys')!;
  const laptopItem = items.find((i) => i.name === 'Laptop')!;
  const workBadgeItem = items.find((i) => i.name === 'Work Badge')!;

  await prisma.kit.create({
    data: {
      name: 'Everyday Carry',
      householdId: household.id,
      kitItems: {
        create: [{ itemId: walletItem.id }, { itemId: keysItem.id }],
      },
    },
  });

  await prisma.kit.create({
    data: {
      name: 'Work Bag',
      householdId: household.id,
      kitItems: {
        create: [{ itemId: laptopItem.id }, { itemId: workBadgeItem.id }],
      },
    },
  });
  console.log('Created 2 kits: Everyday Carry, Work Bag');

  // Create default alert rules
  await prisma.alertRule.createMany({
    data: [
      {
        name: 'Missing Essential',
        severity: 'CRITICAL',
        description: 'Alert when an essential item leaves home without other essentials',
      },
      {
        name: 'Misplaced Item',
        severity: 'WARNING',
        description: 'Alert when an item is not in its default zone',
      },
      {
        name: 'Item Returned',
        severity: 'INFO',
        description: 'Alert when an item returns home',
      },
    ],
  });
  console.log('Created 3 alert rules');

  console.log('\nSeed complete!');
  console.log(`Front Door Reader ID: ${readers[0].id}`);
  console.log(`Wallet EPC: 300833B2DDD9014000000001`);
  console.log(`Keys EPC: 300833B2DDD9014000000002`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
