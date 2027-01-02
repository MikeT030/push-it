import { lazy, Suspense } from "react";
import { usePageLayout } from "@/hooks/usePageLayout";
const lazyWithRetry = <T,>(factory: () => Promise<{ default: T }>) =>
  lazy(async () => {
    try {
      const mod = await factory();
      sessionStorage.removeItem("chunkReloaded");
      return mod;
    } catch (err: any) {
      const msg = String(err?.message || "");
      if (
        msg.includes("Importing a module script failed") ||
        msg.includes("Failed to fetch dynamically imported module") ||
        msg.includes("error loading dynamically imported module")
      ) {
        if (!sessionStorage.getItem("chunkReloaded")) {
          sessionStorage.setItem("chunkReloaded", "1");
          window.location.reload();
          return new Promise(() => {}) as any;
        }
      }
      throw err;
    }
  });
const ClassicYou = lazyWithRetry(() => import("@/pages/TotalPage"));
const ClassicWe = lazyWithRetry(() => import("@/pages/GroupPage"));
const NewYou = lazyWithRetry(() => import("@/pages/NewTotalPage"));
const NewWe = lazyWithRetry(() => import("@/pages/NewGroupPage"));
export default function PageLayoutRoute({ kind }: { kind: "you" | "we" }) {
  const { layout, ready } = usePageLayout();
  if (!ready) return <p role="status" className="p-8 text-center">Loading page layout…</p>;
  const Page = kind === "you" ? layout === "new" ? NewYou : ClassicYou : layout === "new" ? NewWe : ClassicWe;
  return <Suspense fallback={<p role="status" className="p-8 text-center">Loading page…</p>}><Page /></Suspense>;
}
