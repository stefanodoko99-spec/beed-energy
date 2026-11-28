-- The marketplace opens with one seller, the company that runs it (2026-11-28, the owner's decision): BeeD Consulting
-- sh.p.k. takes each product at the lowest price the seeded sample sellers showed, and the seven invented sellers
-- (is_demo = 1) go with their offers, volume tiers, price history and invented ratings. Every "shembull" tag and note
-- was tied to is_demo, so they go too. Prices, stock and lead times are BeeD's to correct in the admin (Offers).
INSERT INTO sellers (slug, name, legal_name, nipt, kind, city_id, address, phone, email, website, about_sq, about_en,
                     verified, plan, commission_pct, rating, rating_count, delivery_zones, status, is_demo)
SELECT 'beed-energy', 'BeeD Energy', 'BeeD Consulting sh.p.k.', 'M41722050A', 'supplier', c.id,
       'Rruga Kongresi i Manastirit, Tiranë', '+355 68 514 4144', 'info@beedenergy.com', 'https://beedenergy.com',
       'BeeD Energy shet panele diellore, invertere, bateri, pompa nxehtësie dhe materiale ndërtimi në gjithë Shqipërinë. Kompania: BeeD Consulting sh.p.k., Tiranë.',
       'BeeD Energy sells solar panels, inverters, batteries, heat pumps and building materials across Albania. Company: BeeD Consulting sh.p.k., Tirana.',
       0, 'partner', 0, NULL, 0, '1,2,3', 'active', 0
FROM (SELECT id FROM cities WHERE slug = 'tirane' UNION ALL SELECT NULL LIMIT 1) c
WHERE NOT EXISTS (SELECT 1 FROM sellers WHERE slug = 'beed-energy');

INSERT INTO offers (product_id, seller_id, price_all, compare_at_all, stock_qty, lead_days, min_qty, delivery_fee_all,
                    free_delivery_over_all, installation_available, note_sq, note_en, promoted, active, is_demo)
SELECT o.product_id, (SELECT id FROM sellers WHERE slug = 'beed-energy'), o.price_all, NULL, o.stock_qty, o.lead_days,
       o.min_qty, o.delivery_fee_all, o.free_delivery_over_all, o.installation_available, '', '', 0, 1, 0
FROM (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY product_id ORDER BY price_all, id) AS rn
  FROM offers WHERE active = 1 AND is_demo = 1
) o
WHERE o.rn = 1
  AND NOT EXISTS (SELECT 1 FROM offers x WHERE x.product_id = o.product_id AND x.seller_id = (SELECT id FROM sellers WHERE slug = 'beed-energy'));

-- the invented sellers; their offers, tiers and price history follow (ON DELETE CASCADE)
DELETE FROM offers WHERE is_demo = 1;
DELETE FROM sellers WHERE is_demo = 1;
