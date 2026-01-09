const fs = require("fs");
const path = require("path");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

function readJson(file: string) {
  const p = path.join(process.cwd(), "data", "wiki", file);
  return JSON.parse(fs.readFileSync(p, "utf-8"));
}

async function main() {
  const items = readJson("items.json") as any[];
  const monsters = readJson("monsters.json") as any[];

  const equipables = items.filter((it: any) => it && it.id && it.equipment && it.equipment.slot);

  for (const it of equipables) {
    await prisma.item.upsert({
      where: { id: it.id },
      update: {
        name: it.name,
        slot: it.equipment.slot,
        isMembers: !!it.members,
        tradeable: !!it.tradeable,
        icon: it.icon ?? null,
        price: it.price ?? null,
        priceUpdatedAt: it.price ? new Date() : null,
        stats: it.equipment,
        requirements: it.requirements ?? null,
      },
      create: {
        id: it.id,
        name: it.name,
        slot: it.equipment.slot,
        isMembers: !!it.members,
        tradeable: !!it.tradeable,
        icon: it.icon ?? null,
        price: it.price ?? null,
        priceUpdatedAt: it.price ? new Date() : null,
        stats: it.equipment,
        requirements: it.requirements ?? null,
      },
    });
  }

  const attackables = monsters.filter((m: any) => m && m.id && m.name);

  for (const m of attackables) {
    await prisma.monster.upsert({
      where: { id: m.id },
      update: {
        name: m.name,
        combatLvl: m.combatLvl ?? m.combat_level ?? 0,
        stats: m.stats ?? m,
      },
      create: {
        id: m.id,
        name: m.name,
        combatLvl: m.combatLvl ?? m.combat_level ?? 0,
        stats: m.stats ?? m,
      },
    });
  }

  console.log(`Seeded ${equipables.length} equipable items and ${attackables.length} monsters.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
