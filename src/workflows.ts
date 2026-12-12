import { proxyActivities } from "@temporalio/workflow";
import type * as activities from "./activities";
import type { HotelOffer, SupplierHotel, SupplierName } from "./types";

const { getSupplierAHotels, getSupplierBHotels, saveHotelOffers } = proxyActivities<typeof activities>({
  startToCloseTimeout: "20 seconds",
  retry: { maximumAttempts: 2 },
});

function toOffer(hotel: SupplierHotel, supplier: SupplierName): HotelOffer {
  return {
    name: hotel.name,
    price: hotel.price,
    supplier,
    commissionPct: hotel.commissionPct,
  };
}

export async function compareHotelOffers(city: string): Promise<HotelOffer[]> {
  const [supplierA, supplierB] = await Promise.all([
    getSupplierAHotels(city),
    getSupplierBHotels(city),
  ]);

  const bestByName = new Map<string, HotelOffer>();
  for (const hotel of supplierA) bestByName.set(hotel.name, toOffer(hotel, "Supplier A"));

  for (const hotel of supplierB) {
    const current = bestByName.get(hotel.name);
    if (!current || hotel.price < current.price) {
      bestByName.set(hotel.name, toOffer(hotel, "Supplier B"));
    }
  }

  const bestOffers = [...bestByName.values()];
  await saveHotelOffers(city, bestOffers);
  return bestOffers;
}
