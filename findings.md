# Findings — Research, Discoveries & Constraints

## 1. Local SQLite Architecture Verification (2026-12-03)
- **Runtime**: Node `v25.8.2` provides `node:sqlite` (`DatabaseSync`, `StatementSync`) natively with zero external npm dependencies or C++ build tools.
- **Lab Constraint**: Requires **Node 22.13+** on the lab PC (Node 18/20 lack unflagged `node:sqlite`).
- **Image Generation**: `image-generator` generated 3 of 5 dish photos (`masala-dosa.jpg`, `veg-fried-rice.jpg`, `paneer-roll.jpg`); the remaining 2 (`Filter Coffee`, `Lemon Mint Cooler`) hit `RESOURCE_EXHAUSTED` (429) and fall back cleanly to the static Brioche + `Utensils` placeholder.
- **Bundle Improvement**: Removing `@supabase/supabase-js` imports from active frontend paths reduced the production Vite JS bundle from `552.00 kB` to `~333 kB` (zero chunk-size warnings).
