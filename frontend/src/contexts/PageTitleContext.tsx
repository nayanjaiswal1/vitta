import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface PageTitleContextType {
    title: string;
    setTitle: (title: string) => void;
}

const PageTitleContext = createContext<PageTitleContextType | undefined>(undefined);

export function PageTitleProvider({ children }: { children: ReactNode }) {
    const [title, setTitle] = useState('Dashboard');

    return (
        <PageTitleContext.Provider value={{ title, setTitle }}>
            {children}
        </PageTitleContext.Provider>
    );
}

export function usePageTitle() {
    const context = useContext(PageTitleContext);
    if (!context) {
        throw new Error('usePageTitle must be used within PageTitleProvider');
    }
    return context.title;
}

export function useSetPageTitle(title: string) {
    const context = useContext(PageTitleContext);
    if (!context) {
        throw new Error('useSetPageTitle must be used within PageTitleProvider');
    }

    useEffect(() => {
        context.setTitle(title);
        // Reset to Dashboard when component unmounts
        return () => context.setTitle('Dashboard');
    }, [title, context]);
}
