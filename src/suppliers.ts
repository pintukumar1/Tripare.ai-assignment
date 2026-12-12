import type { SupplierHotel } from "./types";

const supplierAHotels: SupplierHotel[] = [
  { hotelId: "a1", name: "Holtin", price: 6000, city: "delhi", commissionPct: 10 },
  { hotelId: "a2", name: "Radison", price: 5900, city: "delhi", commissionPct: 13 },
  { hotelId: "a3", name: "The Leela", price: 12000, city: "delhi", commissionPct: 18 },
];

const supplierBHotels: SupplierHotel[] = [
  { hotelId: "b1", name: "Holtin", price: 5340, city: "delhi", commissionPct: 20 },
  { hotelId: "b2", name: "Radison", price: 6100, city: "delhi", commissionPct: 9 },
  { hotelId: "b3", name: "Taj Palace", price: 9800, city: "delhi", commissionPct: 15 },
];

export function getSupplierHotels(supplier: "A" | "B", city?: string): SupplierHotel[] {
  const hotels = supplier === "A" ? supplierAHotels : supplierBHotels;
  if (!city) return hotels;

  return hotels.filter((hotel) => hotel.city.toLowerCase() === city.toLowerCase());
}
