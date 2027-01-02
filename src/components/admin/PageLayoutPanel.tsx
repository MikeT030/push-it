import { toast } from "sonner";
import { usePageLayout, useSavePageLayout } from "@/hooks/usePageLayout";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type { PageLayoutSettings } from "@/lib/pageLayout";
export default function PageLayoutPanel() {
  const setting = usePageLayout(), save = useSavePageLayout();
  const update = (patch: Partial<PageLayoutSettings>) => save.mutate(patch, { onSuccess: () => toast.success("Page layout saved"), onError: () => toast.error("Page layout could not be saved. Your previous choice is unchanged.") });
  if (!setting.isAdmin) return null;
  return <section data-testid="page-layout-panel" className="card-glass rounded-2xl mt-6 p-4 space-y-3">
    <h2 className="text-lg">Page layout</h2>
    {setting.isPending ? <p role="status">Loading page layout…</p> : setting.isError || !setting.data ? <div role="alert"><p>Page layout could not be loaded. Classic remains available.</p><button onClick={() => setting.refetch()}>Retry page layout</button></div> : <>
      <label htmlFor="global-page-layout" className="text-xs text-muted-foreground">Default layout</label>
      <Select disabled={save.isPending} value={setting.data.global_layout} onValueChange={v => update({ global_layout: v as PageLayoutSettings["global_layout"] })}>
        <SelectTrigger id="global-page-layout"><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value="classic">Classic layout</SelectItem><SelectItem value="new">New layout</SelectItem></SelectContent>
      </Select>
      <div className="flex items-center justify-between gap-4"><label htmlFor="admin-layout-preview" className="text-sm">Preview new layout for admins only</label><Switch id="admin-layout-preview" checked={setting.data.admin_preview} disabled={save.isPending} onCheckedChange={v => update({ admin_preview: v })} /></div>
      <p className="text-xs text-muted-foreground">To restore Classic for everyone, choose Classic layout and turn the admin preview off.</p>
    </>}
  </section>;
}
