import { app } from "@/app";
import { env } from "@/config/env";
import { schedulePriceRefresh } from "@/modules/pricing/priceRefresher";

app
  .listen({
    host: "0.0.0.0",
    port: env.PORT,
  })
  .then(() => {
    console.log(`HTTP server is running on http://0.0.0.0:${env.PORT}`);
    if (env.NODE_ENV !== "test" && env.PRICE_REFRESH_MINUTES > 0) {
      schedulePriceRefresh(env.PRICE_REFRESH_MINUTES * 60_000);
    }
  })
  .catch((err) => {
    app.log.error(err);
    process.exit(1);
  });
