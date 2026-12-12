import type { HotelOffer, SupplierHotel } from "./types";
import { saveHotels } from "./redis";

const supplierBaseUrl = process.env.SUPPLIER_BASE_URL ?? "http://localhost:3000";

async function getSupplierHotels(path: string, city: string): Promise<SupplierHotel[]> {
  try {
    const response = await fetch(`${supplierBaseUrl}${path}?city=${encodeURIComponent(city)}`);
    if (!response.ok) {
      throw new Error(`${path} returned HTTP ${response.status}`);
    }
    return response.json() as Promise<SupplierHotel[]>;
  } catch (error) {
    console.error(`Could not fetch supplier offers from ${path}:`, error);
    throw error;
  }
}

export function getSupplierAHotels(city: string): Promise<SupplierHotel[]> {
  return getSupplierHotels("/supplierA/hotels", city);
}

export function getSupplierBHotels(city: string): Promise<SupplierHotel[]> {
  return getSupplierHotels("/supplierB/hotels", city);
}

export async function saveHotelOffers(city: string, hotels: HotelOffer[]): Promise<void> {
  try {
    await saveHotels(city, hotels);
  } catch (error) {
    console.error(`Could not save offers for ${city} in Redis:`, error);
    throw error;
  }
}
