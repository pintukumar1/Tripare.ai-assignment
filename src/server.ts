import { randomUUID } from "node:crypto";
import express from "express";
import { Client } from "@temporalio/client";
import { compareHotelOffers } from "./workflows";
import { getHotelsByPrice, redis } from "./redis";
import { getSupplierHotels } from "./suppliers";
import { connectToTemporalClient } from "./temporal";

const app = express();
const port = Number(process.env.PORT ?? 3000);
const taskQueue = process.env.TEMPORAL_TASK_QUEUE ?? "hotel-offers";
const supplierBaseUrl = process.env.SUPPLIER_BASE_URL ?? `http://localhost:${port}`;

function parsePrice(value: unknown, name: string): number | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${name} must be a non-negative number`);
  }
  const price = Number(value);
  if (!Number.isFinite(price) || price < 0) {
    throw new Error(`${name} must be a non-negative number`);
  }
  return price;
}

app.get("/supplierA/hotels", (req, res) => {
  res.json(getSupplierHotels("A", req.query.city as string | undefined));
});

app.get("/supplierB/hotels", (req, res) => {
  res.json(getSupplierHotels("B", req.query.city as string | undefined));
});

app.get("/api/hotels", async (req, res) => {
  const city = typeof req.query.city === "string" ? req.query.city.trim().toLowerCase() : "";
  if (!city) {
    res.status(400).json({ error: "city is required" });
    return;
  }

  let minPrice: number | undefined;
  let maxPrice: number | undefined;
  try {
    minPrice = parsePrice(req.query.minPrice, "minPrice");
    maxPrice = parsePrice(req.query.maxPrice, "maxPrice");
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : "Invalid price range" });
    return;
  }
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    res.status(400).json({ error: "minPrice must be less than or equal to maxPrice" });
    return;
  }

  try {
    await temporalClient.workflow.execute(compareHotelOffers, {
      taskQueue,
      workflowId: `hotel-offers-${city}-${randomUUID()}`,
      args: [city],
    });

    const hotels = await getHotelsByPrice(
      city,
      minPrice === undefined ? "-inf" : String(minPrice),
      maxPrice === undefined ? "+inf" : String(maxPrice),
    );
    res.json(hotels);
  } catch (error) {
    console.error("Could not get hotel offers:", error);
    res.status(503).json({ error: "Could not get hotel offers. Check Temporal and both suppliers." });
  }
});

app.get("/health", async (_req, res) => {
  const supplierStatus = await Promise.all(
    ["/supplierA/hotels", "/supplierB/hotels"].map(async (path) => {
      try {
        const response = await fetch(`${supplierBaseUrl}${path}?city=delhi`);
        return response.ok;
      } catch {
        return false;
      }
    }),
  );

  const status = {
    status: supplierStatus.every(Boolean) ? "ok" : "degraded",
    suppliers: {
      supplierA: supplierStatus[0] ? "ok" : "down",
      supplierB: supplierStatus[1] ? "ok" : "down",
    },
  };
  res.status(supplierStatus.every(Boolean) ? 200 : 503).json(status);
});

let temporalClient: Client;

async function start(): Promise<void> {
  await redis.connect();
  const connection = await connectToTemporalClient();
  temporalClient = new Client({ connection });

  app.listen(port, () => {
    console.log(`Hotel Offer Orchestrator listening on port ${port}`);
  });
}

start().catch((error) => {
  console.error("Could not start API:", error);
  process.exit(1);
});
