-- 1. The unit a product is sold in (audit finding 25, 2026-11-30): price, stock, minimum quantity and the basket count in
--    it. 'cope' piece, 'm' metre, 'thes' bag, 'pako' pack, 'shufer' bar, 'm2' square metre (words in src/i18n/units.ts).
--    Everything stays a piece except the solar cable, whose own description says it is sold by the metre
--    ("Shitet me metër"); the admin sets the others in the product form.
ALTER TABLE products ADD COLUMN sale_unit TEXT NOT NULL DEFAULT 'cope'
  CHECK (sale_unit IN ('cope', 'm', 'thes', 'pako', 'shufer', 'm2'));

UPDATE products SET sale_unit = 'm'
 WHERE slug = 'topcable-topsolar-pv-h1z2z2-k-6mm2' AND sale_unit = 'cope';

-- 2. A starting point for the price history (audit finding 28): the offers that came in through 0007_beed_as_seller
--    have no row, so the product pages had nothing to draw. One row per active offer that has none, at today's price;
--    the admin adds the next one whenever the price changes. An offer that already has history is left alone.
INSERT INTO price_history (offer_id, price_all)
SELECT o.id, o.price_all FROM offers o
 WHERE o.active = 1
   AND NOT EXISTS (SELECT 1 FROM price_history h WHERE h.offer_id = o.id);
