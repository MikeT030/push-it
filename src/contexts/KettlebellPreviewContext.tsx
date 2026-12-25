import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useAuth } from "@/contexts/AuthContext";

const PreviewContext = createContext({ previewAsRegular: false, setPreviewAsRegular: (_value: boolean) => {} });

/** Session-only presentation override; never changes account roles or the shared rollout setting. */
export const KettlebellPreviewProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const [owner, setOwner] = useState<string | null>(null);
  useEffect(() => { setOwner(null); }, [user?.id]);
  return <PreviewContext.Provider value={{
    previewAsRegular: !!user && owner === user.id,
    setPreviewAsRegular: (value) => setOwner(value ? user?.id ?? null : null),
  }}>{children}</PreviewContext.Provider>;
};

export const useKettlebellPreview = () => useContext(PreviewContext);