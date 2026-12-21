// What's open in the attendee app's Stars area (Earn / Games / Spend). Set one to true to open it again.
// Owner, 2026-11-13: Earn ("Stars") is coming soon.
// Owner, 2026-11-17: the Games list can be seen, but every game (Proof of Meet too) says "Coming soon",
// and Spend (merch) is coming soon as well.
// Owner, 2026-11-30: tasks are open (Earn page). The database has its own locks: config paused, and tasks_open for the tasks (0121).
// Owner, 2026-12-21: event over. Earn, Games and Spend are off; Spend shows only the ARDCoin card (claiming closed, database 0164).
export const STARS_OPEN = false;
export const GAMES_PLAYABLE = false; // owner, 2026-11-30: games are open (database: games_open, 0126)
export const MERCH_OPEN = false; // owner, 2026-11-30: Spend is open (database: spend_open, 0123)
// Owner, 2026-11-17: the Add to Apple Wallet button is hidden until there's an Apple Developer account
// (Pass Type ID certificate as Supabase secrets, see supabase/functions/wallet-pass/README.md). Set true to show it.
export const WALLET_OPEN = false;
