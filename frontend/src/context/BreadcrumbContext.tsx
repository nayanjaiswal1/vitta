import { createContext, useContext, useState, useCallback, ReactNode } from 'react';

interface BreadcrumbLabel {
  /** The URL segment (or full path) this label overrides */
  path: string;
  label: string;
}

interface BreadcrumbContextValue {
  labels: BreadcrumbLabel[];
  setLabel: (path: string, label: string) => void;
  clearLabel: (path: string) => void;
}

const BreadcrumbContext = createContext<BreadcrumbContextValue>({
  labels: [],
  setLabel: () => {},
  clearLabel: () => {},
});

export function BreadcrumbProvider({ children }: { children: ReactNode }) {
  const [labels, setLabels] = useState<BreadcrumbLabel[]>([]);

  const setLabel = useCallback((path: string, label: string) => {
    setLabels((prev) => {
      const existing = prev.find((l) => l.path === path);
      if (existing?.label === label) return prev;
      return [...prev.filter((l) => l.path !== path), { path, label }];
    });
  }, []);

  const clearLabel = useCallback((path: string) => {
    setLabels((prev) => prev.filter((l) => l.path !== path));
  }, []);

  return (
    <BreadcrumbContext.Provider value={{ labels, setLabel, clearLabel }}>
      {children}
    </BreadcrumbContext.Provider>
  );
}

export function useBreadcrumbContext() {
  return useContext(BreadcrumbContext);
}

/** Let a page component set a human-readable label for its route segment. */
export function useBreadcrumbLabel(path: string | undefined, label: string | undefined) {
  const { setLabel, clearLabel } = useBreadcrumbContext();

  // Use a layout effect pattern via useCallback to keep this simple
  // Call this in a useEffect in the page component
  const apply = useCallback(() => {
    if (path && label) {
      setLabel(path, label);
      return () => clearLabel(path);
    }
    return undefined;
  }, [path, label, setLabel, clearLabel]);

  return apply;
}
