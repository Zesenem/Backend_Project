import { prisma } from "../src/infra/db/prismaClient";
import { refreshPrices } from "../src/modules/pricing/priceRefresher";

async function main() {
  const result = await refreshPrices();
  console.log(
    `[prices] fetched ${result.totalPrices} prices from bulk endpoint; updated ${result.updated} tradeable items`,
  );
  await prisma.$disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
