# MAP_GEOGRAPHICAL_AUDIT

**Scope:** Coordinates already present in `src/data/journeys.js` and period crops in `src/data/historicalPeriods.js`.  
**Primary English Bible reference:** King James Version (for journey framing only; no new narrative invented).  
**Method:** Cross-check existing app coordinates against widely published reference positions (OpenBible.info Bible Geocoding / standard atlas consensus). No fabricated “corrected” values were written into the app without evidence.

## Coordinate system

- Journey points use **latitude, longitude** in WGS84-style decimal degrees (`lat`, `lon`).
- `projectPoint(lat, lon, …)` maps lon → x, lat → y (north-up). Automated check confirms lat/lon order is distinct from reversed arguments.
- 3D diorama uses the same lat/lon via `geoWorld` / period bounds. 2D fallback (`JourneyAtlas`) uses the same journey point arrays.

## Sampled locations (existing data)

| Location (app label) | App lat | App lon | Reference check | Confidence | Notes |
|----------------------|---------|---------|-----------------|------------|-------|
| Jerusalem | 31.7683 | 35.2137 | Matches common OpenBible/modern Old City region | 1 Well established | Used across multiple journeys |
| Bethlehem | 31.7054 | 35.2024 | Consistent with Bethlehem of Judea | 1 Well established | |
| Nazareth | 32.6996 | 35.3035 | Consistent | 1 Well established | |
| Capernaum | 32.8803 | 35.5733 | Consistent with NW Sea of Galilee | 1 Well established | |
| Jericho | 31.8711 | 35.4442 | Near Tell es-Sultan / oasis region | 1–2 | Tell vs later town distinction not labeled in UI |
| Hebron | 31.5326 | 35.0998 | Consistent | 1 Well established | |
| Mount of Olives | 31.7779 | 35.2456 | Consistent | 1 Well established | |
| Haran | 36.8617 | 39.0142 | Harran region (SE Turkey) | 2 Probable | Traditional patriarchal identification |
| Ur of the Chaldeans | 30.9622 | 46.1044 | Tell el-Muqayyar region | 2 Probable | Scholarly debate exists on “Ur of the Chaldeans” identity |
| Babylon | 33.3152 | 44.3661 | Near Hillah / ancient Babylon | 1 Well established | Ruin mound complex |
| Nineveh | 36.34 | 43.13 | Mosul / Kuyunjik region | 1 Well established | |
| Mount Carmel | 32.7294 | 35.0494 | Carmel range | 1–2 | Point represents range, not a single peak settlement |
| Mount Sinai | 28.5391 | 33.9748 | Near Jebel Musa tradition | 4 Disputed | Exodus mountain identification remains contested |
| Egypt (nativity) | 30.0444 | 31.2357 | Modern Cairo centroid used as regional marker | 3 Proposed | Large region represented as a point — UI should read as regional, not a precise city |

## Period crops

`HISTORICAL_PERIODS.*.bounds` are authoring extents for diorama crops (not modern national borders). Automated checks confirm each period has `west < east` and `south < north` within valid degree ranges.

## Journeys audited (existence only)

Present in seed data and period-mapped: Abram, Exodus, Conquest, United Monarchy, Divided Kingdoms, Elijah–Elisha, Assyrian crisis, Exile–return, Nativity, Galilee ministry, Passion, Pauline journeys, Seven Churches.

No new intermediate waypoints were invented. Route polylines remain schematic reconstructions where Scripture does not list continuous GPS paths.

## Proposed corrections

**None applied in this repair.** Core Levantine city coordinates align with established references within normal atlas tolerance.

## Unresolved / disputed (do not “fix” without scholarly review)

1. **Mount Sinai / Horeb** — traditional Jebel Musa vs northwest Arabia and other proposals (confidence 4).
2. **Ur of the Chaldeans** — southern Mesopotamian Ur vs alternate northern proposals (confidence 2–4 depending on thesis).
3. **Red Sea crossing site** — not encoded as a single verified coordinate in a way that should be presented as settled fact.
4. **Regional markers** (e.g. “Egypt”) — points stand in for areas; avoid implying meter-level precision.
5. **Exact Exodus itinerary** — schematic; Scripture does not provide a continuous surveyed path.

## 2D vs 3D alignment

- Both modes consume the same `journey.points` / path arrays.
- 2D atlas uses global `ATLAS_BOUNDS`; 3D uses period/journey crops — markers can appear in different framing but should share lat/lon identity. Full pixel-perfect overlay parity across modes is **PARTIALLY VERIFIED** (shared data, different framing).
