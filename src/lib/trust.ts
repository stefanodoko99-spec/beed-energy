// What the buy box, basket and packages say about who sells, how to pay and how to return (the trust strip), and whether
// the shop has one seller or several (one-seller wording: no "nga", no "1 ofertë", no marketplace sort captions while
// BeeD Consulting is the only active seller). Every figure comes from the database: the active sellers, and the cash
// on delivery limit from Settings → Delivery.
import { all } from './db';
import { deliverySettings } from './shop-data';

export type ActiveSeller = { id: number; slug: string; name: string; verified: boolean; phone: string | null };

// One read per minute at most: ProductCard asks on every card of a listing.
let cache: { at: number; rows: ActiveSeller[] } | null = null;
const TTL_MS = 60_000;

export async function activeSellers(): Promise<ActiveSeller[]> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.rows;
  const rows = (await all<any>("SELECT id, slug, name, verified, phone FROM sellers WHERE status = 'active' ORDER BY id")).map((r) => ({
    id: r.id, slug: r.slug, name: r.name, verified: !!r.verified, phone: r.phone ?? null,
  }));
  cache = { at: Date.now(), rows };
  return rows;
}

/** True while there is at most one active seller: the shop then speaks as one shop, not as a marketplace. */
export async function singleSeller(): Promise<boolean> {
  return (await activeSellers()).length <= 1;
}

export type Trust = {
  /** The seller named in "Sold and shipped by …": the offer's seller, else the only active seller, else null. */
  seller: { name: string; verified: boolean } | null;
  /** Cash on delivery is accepted up to this order total (Settings → Delivery). */
  codLimit: number;
};

export async function trustInfo(seller?: { name: string; verified: boolean } | null): Promise<Trust> {
  const d = await deliverySettings();
  let s = seller ?? null;
  if (!s) {
    const list = await activeSellers();
    if (list.length === 1) s = { name: list[0].name, verified: list[0].verified };
  }
  return { seller: s, codLimit: d.codLimit };
}
