"use client";

import { useOpen } from "@/lib/open";
import { useMe } from "@/lib/me";
import { PageSkeleton } from "@/components/Skeleton";
import { AuthPanel } from "@/components/AuthPanel";
import { ArdcoinSwap } from "@/components/ArdcoinSwap";

// Owner, 21 Dec 2026: Spend is closed (src/data/open.ts). The page shows only the ARDCoin card, read-only:
// "Pending" / "ARD sent your ARDCoin." for those who swapped, "Claiming closed" for everyone else (database 0164).
export default function MerchLayout({ children }: { children: React.ReactNode }) {
  const open = useOpen();
  const { status, me } = useMe();
  if (open.merch) return <>{children}</>;
  if (open.loading || status === "loading") return <PageSkeleton />;
  if (status === "out" || !me) return <AuthPanel title="ARDCoin" lead="Sign in to see your ARDCoin swap." />;
  return (
    <>
      <span className="eyebrow">ARDCoin</span>
      <h1 className="app-h1">Your ARDCoin.</h1>
      <ArdcoinSwap me={me} closed />
    </>
  );
}
