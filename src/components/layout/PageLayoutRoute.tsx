import { lazy, Suspense } from "react";
import { usePageLayout } from "@/hooks/usePageLayout";
const ClassicYou = lazy(() => import("@/pages/TotalPage"));
const ClassicWe = lazy(() => import("@/pages/GroupPage"));
const NewYou = lazy(() => import("@/pages/NewTotalPage"));
const NewWe = lazy(() => import("@/pages/NewGroupPage"));
export default function PageLayoutRoute({ kind }: { kind: "you" | "we" }) {
  const { layout, ready } = usePageLayout();
  if (!ready) return <p role="status" className="p-8 text-center">Loading page layout…</p>;
  const Page = kind === "you" ? layout === "new" ? NewYou : ClassicYou : layout === "new" ? NewWe : ClassicWe;
  return <Suspense fallback={<p role="status" className="p-8 text-center">Loading page…</p>}><Page /></Suspense>;
}
