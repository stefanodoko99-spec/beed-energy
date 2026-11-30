// The one delivery rule for a seller parcel, used by the basket (cart.ts quote()) and by the product page's offer rows
// (shop-data.ts offerRows(), where the parcel is that one offer alone), so both always show the same figure.
//
//   fee  = the highest base fee among the parcel's lines (the zone surcharge is added by the caller)
//   free = only when EVERY line has its own free-delivery threshold and the parcel's goods reach the highest of them.
//          A line with no threshold ("never free") always keeps the parcel's fee: adding a cheap accessory that ships
//          free above 20 000 L can never make a 300 000 L battery with no threshold ship free.
//
// Pure (no database), so scripts/test-delivery-rule.mjs can run it with plain Node.
export type DeliveryLine = { fee: number | null | undefined; freeOver: number | null | undefined };

export type ParcelDelivery = {
  /** Highest base fee among the lines, before any zone surcharge. */
  base: number;
  /** The goods total at which this parcel ships free, or null when it never does (a line has no threshold). */
  freeOver: number | null;
  free: boolean;
};

export function parcelDelivery(lines: DeliveryLine[], subtotal: number): ParcelDelivery {
  const base = Math.max(0, ...lines.map((l) => Number(l.fee ?? 0) || 0));
  const hasThreshold = (l: DeliveryLine) => l.freeOver !== null && l.freeOver !== undefined && Number.isFinite(Number(l.freeOver));
  const freeOver = lines.length > 0 && lines.every(hasThreshold) ? Math.max(...lines.map((l) => Number(l.freeOver))) : null;
  return { base, freeOver, free: freeOver !== null && subtotal >= freeOver };
}
