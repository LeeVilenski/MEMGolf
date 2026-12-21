# Shared tables (from the cue sports game)

These files are copied from the Cuesports repo (commit `92611ee`), so the pool
table on hole 7 (its 7 ft English pool table) and the snooker table on hole 8
(its 12 ft snooker table) are the same tables the cue sports game draws:

| here | from Cuesports |
| --- | --- |
| `math.ts`, `specs.ts`, `presets.ts` | `packages/shared/src/` |
| `geometry.ts` | `packages/physics/src/geometry.ts`, plus `tableTrim` / `TABLE_TRIM` from `cue-clearance.ts` |
| `table-view.ts`, `snooker-table.ts`, `snooker-pocket.ts`, `snooker-rails.ts`, `pool-table.ts`, `textures.ts`, `merge.ts`, `well.ts` | `apps/web/src/render/` |

Imports of `@cuesports/shared` and `@cuesports/physics` point at the local
copies. Otherwise the code is unchanged apart from a few additions for the
golf game, each marked MEMGolf:

- `buildTableView` takes `extra`: leave out the floor plane, cut extra holes
  in the cloth (the cup), and override the table's height (longer legs, so the
  scaled-up cloth stands at the course's table height).
- `buildSnookerBody` takes that height override.
- Closed corners: a table spec can leave out a corner pocket (hole 7's cup
  sits in that corner). `buildTableGeometry` then runs the two rails square
  into the corner (`closedCorners`, `TableGeometry.closed`), and the pool
  cushions' outline (`innerOutline`) turns the corner instead of cutting
  across it.
- The wood material is named `wood`, so `RealTable` can brighten it, and the
  pocket wells' materials `well`, so hole 9 can fade them with the wood.
- `poolLegSpots` is split out of `buildPoolBody`, so hole 9 can put colliders
  on the legs.

Kept in metres, z up, as in the cue sports game. `holes/pub/realTable.ts`
scales and turns a table onto the course and builds the colliders from the
same geometry; `pub/RealTable.tsx` draws it with the course's toon shading.
