<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## When you add holes or a course

- **Holes at The Grand Bogey** each want a key: `stars` in the hole's definition (they're all in the plan, `docs/grand-bogey/holes.mjs`).
- **Novel holes:** the *Novel* random round deals from a list kept by hand, `NOVEL` in `src/game/holes/mixes.ts`. Whenever holes are added, go through the new ones and add the ids of any built round something you won't find on another hole (a one-off machine, creature, trick or ride). An ordinary hole with a new coat of paint doesn't count. Tell the user which you added.
- **First putts only:** a piece whose way to the ace shuts after a first putt (`gravesShut` in the rules) needs a line in `spentAt` (`src/game/Spent.tsx`), so it's seen to be shut: by whoever or whatever's there, with a joke of its own, not a stock sign. After that, no message should hint it's still worth trying.
- **A new course** needs its own prizes: an entry in `COURSE_PRIZES` (`src/game/challenges.ts`: one for half its stars, a ball for all its aces) and in `COURSE_BADGES` (`src/game/badges.ts`). The type checker asks for both. More holes also mean more stars: move the last of `REWARDS` up to the new total.
- **A new course** also needs its own thing to find (`FIND_NAME` in `finds.ts`, and its picture in `Extras.tsx`), two knick-knacks (`knacks.ts`) and an ace show (`AceShow.tsx`). The type checker asks for all but the picture.
- **Reviewed so far:** Wild West, The Pub, Haunted Mansion, Mulligan's Island, The Royal Albatross, One Small Putt and The Grand Bogey (all 18 each). Update this line when you've been through more.
