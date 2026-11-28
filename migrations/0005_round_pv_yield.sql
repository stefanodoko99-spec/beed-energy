-- Each city's PVGIS yield (kWh per kWp per year) to the whole kWh the site shows. The decimals were never meaningful
-- (PVGIS is not that precise) and made the arithmetic look wrong: 5 kWp in Tirana showed 7 177 kWh beside 1 435 kWh
-- per kWp, where a reader expects 7 175.
UPDATE cities SET pv_yield = ROUND(pv_yield) WHERE pv_yield IS NOT NULL;
