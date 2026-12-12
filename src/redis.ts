import { createClient } from "redis";
import type { HotelOffer } from "./types";

export const redis = createClient({
  url: process.env.REDIS_URL ?? "redis://localhost:6379",
});

redis.on("error", (error) => console.error("Redis error:", error));

export async function saveHotels(city: string, hotels: HotelOffer[]): Promise<void> {
  const dataKey = `hotels:${city}:data`;
  const priceKey = `hotels:${city}:prices`;
  const transaction = redis.multi().del([dataKey, priceKey]);

  if (hotels.length > 0) {
    const hotelData = Object.fromEntries(hotels.map((hotel) => [hotel.name, JSON.stringify(hotel)]));
    const prices = hotels.map((hotel) => ({ score: hotel.price, value: hotel.name }));
    transaction.hSet(dataKey, hotelData).zAdd(priceKey, prices);
  }

  await transaction.exec();
}

export async function getHotelsByPrice(
  city: string,
  minPrice = "-inf",
  maxPrice = "+inf",
): Promise<HotelOffer[]> {
  const hotelNames = await redis.zRangeByScore(`hotels:${city}:prices`, minPrice, maxPrice);
  if (hotelNames.length === 0) return [];

  const hotelJson = await redis.hmGet(`hotels:${city}:data`, hotelNames);
  return hotelJson.filter((value): value is string => value !== null).map((value) => JSON.parse(value) as HotelOffer);
}
