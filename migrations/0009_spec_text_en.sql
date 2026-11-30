-- English for spec values and units (audit finding 15, 2026-11-30). product_specs.value_text held one language: once the
-- values were put in Albanian, the /en product pages showed Albanian ("5 vjet", "Tip N, TOPCon"). Now value_text is the
-- Albanian (and the filter key) and value_text_en the English; spec_attributes.unit_en is the unit on /en pages.
-- Empty English falls back to the Albanian when a page is rendered (lib/catalog.ts formatSpec).
--
-- Rows are matched by the attribute key and the current text, never by id, and only an empty value_text_en is filled,
-- so an English value typed in the admin is never overwritten. Running it twice changes nothing.
ALTER TABLE spec_attributes ADD COLUMN unit_en TEXT NOT NULL DEFAULT '';
ALTER TABLE product_specs ADD COLUMN value_text_en TEXT;

UPDATE spec_attributes SET unit_en = 'years' WHERE unit = 'vjet' AND unit_en = '';

-- main = 1: the Albanian wording the shop uses (the live text). main = 0: another Albanian wording of the same value
-- (src/i18n/spec-values.ts), only used to find the English.
CREATE TEMP TABLE spec_text_map (key TEXT NOT NULL, sq TEXT NOT NULL, en TEXT NOT NULL, main INTEGER NOT NULL);
INSERT INTO spec_text_map (key, sq, en, main) VALUES
  ('cell_type', 'Tip N, ABC (të gjitha kontaktet në pjesën e pasme)', 'N-type ABC (all back contact)', 1),
  ('cell_type', 'Tip N, TOPCon', 'N-type TOPCon', 1),
  ('cell_type', 'Monokristalor tip N', 'N-type monocrystalline', 1),
  ('cell_type', 'Tip N, monokristalor', 'N-type monocrystalline', 0),
  ('cell_type', 'Heterokryqëzim (HJT)', 'Heterojunction (HJT)', 1),
  ('cell_type', 'Teknologji HJT (heterojunction)', 'Heterojunction (HJT)', 0),
  ('cell_type', 'Tip N, i-TOPCon', 'N-type i-TOPCon', 1),
  ('chemistry', 'LFP (litium-hekur-fosfat, LiFePO4)', 'LFP (LiFePO4)', 1),
  ('system_type', 'termosifon', 'thermosiphon', 1),
  ('tank_material', 'Çelik DC-03 i emaluar drejtpërdrejt (DIN 4753/3)', 'Directly enamelled DC-03 steel (DIN 4753/3)', 1),
  ('tank_material', 'Çelik me emalim të dyfishtë dhe titan (DIN 4753)', 'Double-enamelled steel with titanium (DIN 4753)', 1),
  ('tank_material', 'Çelik me emalim të dyfishtë me titan (DIN 4753)', 'Double-enamelled steel with titanium (DIN 4753)', 0),
  ('tank_material', 'Çelik me emalim qelqi', 'Glass-enamelled steel', 1),
  ('tank_material', 'Çelik i emaluar me qelq', 'Glass-enamelled steel', 0),
  ('connector', 'Prizë Type 2', 'Type 2 socket', 1),
  ('connector', 'Kabllo e fiksuar 4,2 m (lloji i spinës nuk jepet në fletën teknike)', 'Tethered cable 4.2 m (plug type not stated in datasheet)', 1),
  ('connector', 'Type 2 (kabllo e fiksuar 6 m)', 'Type 2 (6 m tethered cable)', 1),
  ('connector', 'IEC Type 2 (kabllo e fiksuar 7,5 m)', 'IEC Type 2 (7.5 m tethered cable)', 1),
  ('smart_features', 'OCPP 1.6J; lidhje Modbus RTU me matës inteligjent për menaxhim dinamik të ngarkesës; Wi-Fi, Bluetooth, Ethernet, 4G opsional; RFID; aplikacioni ChargerSync',
                     'OCPP 1.6J; Modbus RTU link to a smart meter for dynamic load management; Wi-Fi, Bluetooth, Ethernet, optional 4G; RFID; ChargerSync app', 1),
  ('smart_features', 'OCPP 1.6J; lidhje Modbus RTU me matës inteligjent për menaxhim dinamik të ngarkesës; Wi-Fi, Bluetooth, Ethernet, 4G sipas dëshirës; RFID; aplikacioni ChargerSync',
                     'OCPP 1.6J; Modbus RTU link to a smart meter for dynamic load management; Wi-Fi, Bluetooth, Ethernet, optional 4G; RFID; ChargerSync app', 0),
  ('smart_features', 'Wi-Fi, BLE dhe LoRa; monitorim dhe kontroll me Deye Cloud; karikim me orar dhe vetëm me energji diellore',
                     'Wi-Fi, BLE and LoRa; Deye Cloud monitoring and control; scheduled and solar-only charging', 1),
  ('smart_features', 'Wi-Fi, BLE dhe LoRa; monitorim dhe kontroll me Deye Cloud; karikim me orar dhe vetëm me diell',
                     'Wi-Fi, BLE and LoRa; Deye Cloud monitoring and control; scheduled and solar-only charging', 0),
  ('smart_features', 'Karikim me tepricën e prodhimit diellor, me kalim automatik 1-/3-fazor (1,38–22 kW); LAN dhe Wi-Fi; zbulim i integruar i rrymës së mbetur 20 mA AC / 6 mA DC',
                     'PV-surplus charging with automatic 1-/3-phase switching (1.38-22 kW); LAN and Wi-Fi; integrated 20 mA AC / 6 mA DC residual current detection', 1),
  ('smart_features', 'Karikim me tepricën PV me kalim automatik 1/3 faza (1,38–22 kW); LAN dhe Wi-Fi; zbulim i integruar i rrymës së mbetur 20 mA AC / 6 mA DC',
                     'PV-surplus charging with automatic 1-/3-phase switching (1.38-22 kW); LAN and Wi-Fi; integrated 20 mA AC / 6 mA DC residual current detection', 0),
  ('smart_features', 'Karikim i shpejtë, me përparësi diellore, diellor + bateri dhe me orar; kontroll dinamik i ngarkesës; Wi-Fi, Bluetooth, LAN, 2 × RS485; Modbus TCP; nisje me RFID ose me aplikacion',
                     'Fast, PV-priority, PV+battery and scheduled charging; dynamic load control; Wi-Fi, Bluetooth, LAN, 2 × RS485; Modbus TCP; RFID and app start', 1),
  ('smart_features', 'Karikim i shpejtë, me përparësi PV, PV + bateri dhe me orar; kontroll dinamik i ngarkesës; Wi-Fi, Bluetooth, LAN, 2 × RS485; Modbus TCP; nisje me RFID dhe aplikacion',
                     'Fast, PV-priority, PV+battery and scheduled charging; dynamic load control; Wi-Fi, Bluetooth, LAN, 2 × RS485; Modbus TCP; RFID and app start', 0),
  ('accuracy_class', 'Klasa 1 (EN 62053-21) / Klasa B (EN 50470-3)', 'Class 1 (EN 62053-21) / Class B (EN 50470-3)', 1),
  ('accuracy_class', 'Klasa B (energji aktive), ±1%', 'Class B (active energy), ±1%', 1),
  ('roof_type', 'Çati e sheshtë', 'Flat roof', 1),
  ('roof_type', 'Çati e pjerrët (tjegulla, llamarinë etj., me grepa ose fiksues K2)', 'Pitched roof (tiles, sheet metal and others via K2 roof hooks or fasteners)', 1),
  ('roof_type', 'Çati me pjerrësi (tjegulla, llamarinë etj., me grepa ose fiksues K2)', 'Pitched roof (tiles, sheet metal and others via K2 roof hooks or fasteners)', 0),
  ('roof_type', 'Çati e pjerrët me tjegulla', 'Pitched roof with tiles', 1),
  ('roof_type', 'Çati me pjerrësi me tjegulla', 'Pitched roof with tiles', 0),
  ('material', 'Alumin, EPDM, çelik inox', 'Aluminium, EPDM, stainless steel', 1),
  ('material', 'Alumin, EPDM, çelik inoks', 'Aluminium, EPDM, stainless steel', 0),
  ('material', 'Alumin EN AW-6063 T66', 'Aluminium EN AW-6063 T66', 1),
  ('material', 'Grepat: çelik inox, çelik me rezistencë të lartë me veshje me lamela zinku, ose alumin', 'Roof hooks: stainless steel, high-tensile steel with zinc-flake coating, or aluminium', 1),
  ('material', 'Grepa çatie: çelik inoks, çelik me rezistencë të lartë me veshje zinku, ose alumin', 'Roof hooks: stainless steel, high-tensile steel with zinc-flake coating, or aluminium', 0),
  ('material', 'EPS me grafit (EN 13163)', 'Graphite EPS (EN 13163)', 1),
  ('material', 'ETICS: EPS (EN 13163) + Ceresit CT 85 + rrjetë CT 325 + suva CT 174/175', 'ETICS: EPS (EN 13163) + Ceresit CT 85 + CT 325 mesh + CT 174/175 render', 1),
  ('material', 'Kapotë (ETICS): EPS (EN 13163) + Ceresit CT 85 + rrjetë CT 325 + suva CT 174/175', 'ETICS: EPS (EN 13163) + Ceresit CT 85 + CT 325 mesh + CT 174/175 render', 0),
  ('material', 'Lesh guri (me dendësi të dyfishtë)', 'Stone wool (dual density)', 1),
  ('material', 'Lesh guri (me dy dendësi)', 'Stone wool (dual density)', 0),
  ('seals', '3 nivele guarnicionesh: e jashtme, qendrore dhe e kanatit (ndaluese)', '3 sealing levels: outer, centre and rebate (stop) seal', 1),
  ('seals', '3 nivele guarnicionesh: i jashtëm, qendror dhe i batutës', '3 sealing levels: outer, centre and rebate (stop) seal', 0),
  -- the cement and masonry texts (the Albanian of src/i18n/spec-values.ts)
  ('consumption', '≈2,0 kg/m² për çdo mm trashësi; trashësia minimale gjithsej 2 mm', '≈2.0 kg/m² per mm of thickness; minimum total thickness 2 mm', 1),
  ('consumption', '≈3,0 / 4,0 / 5,0 / 6,0 kg/m² me mistri me dhëmbë 4 / 6 / 8 / 10 mm', '≈3.0 / 4.0 / 5.0 / 6.0 kg/m² with 4 / 6 / 8 / 10 mm notched trowel', 1),
  ('coverage', '1 komplet (25 kg) ≈ 12,5 l llaç', '1 kit (25 kg) ≈ 12.5 l of mortar', 1),
  ('dimensions', 'Ø12 mm × 12 m (gama Ø8–Ø32 mm; 12 m standard, 14 m me porosi)', 'Ø12 mm × 12 m (range Ø8–Ø32 mm; 12 m standard, 14 m to order)', 1),
  ('strength_class', 'Beton qelizor (AAC) 2,5 N/mm² · 400 kg/m³', 'AAC 2.5 N/mm² · 400 kg/m³', 1);

-- 1. Albanian text (any known wording) → fill the empty English.
UPDATE product_specs
   SET value_text_en = (SELECT m.en FROM spec_text_map m JOIN spec_attributes a ON a.key = m.key
                         WHERE a.id = product_specs.attribute_id AND m.sq = product_specs.value_text LIMIT 1)
 WHERE (value_text_en IS NULL OR value_text_en = '')
   AND EXISTS (SELECT 1 FROM spec_text_map m JOIN spec_attributes a ON a.key = m.key
                WHERE a.id = product_specs.attribute_id AND m.sq = product_specs.value_text);

-- 2. A database that still holds the English original in value_text (a local copy seeded from the research files):
--    the English moves to value_text_en and value_text gets the shop's Albanian. SET reads the row as it was.
UPDATE product_specs
   SET value_text = (SELECT m.sq FROM spec_text_map m JOIN spec_attributes a ON a.key = m.key
                      WHERE a.id = product_specs.attribute_id AND m.en = product_specs.value_text AND m.main = 1 LIMIT 1),
       value_text_en = value_text
 WHERE (value_text_en IS NULL OR value_text_en = '')
   AND EXISTS (SELECT 1 FROM spec_text_map m JOIN spec_attributes a ON a.key = m.key
                WHERE a.id = product_specs.attribute_id AND m.en = product_specs.value_text AND m.main = 1);

DROP TABLE spec_text_map;
