import { memo } from 'react';
import * as Icons from 'lucide-react';
import { LucideProps } from 'lucide-react';

interface DynamicIconProps extends LucideProps {
    name: string;
    fallback?: string;
}

export const DynamicIcon = memo(({ name, fallback = 'HelpCircle', ...props }: DynamicIconProps) => {
    // Normalize name: capitalize first letter, handle potential edge cases
    // Lucide icons are PascalCase (e.g., "ArrowRight", "Home")

    // If the name comes in as kebab-case or snake_case, we might need to convert it
    // But for now, assuming the backend sends PascalCase matching Lucide names

    const IconComponent = (Icons as any)[name] || (Icons as any)[fallback];

    if (!IconComponent) {
        console.warn(`Icon "${name}" not found in lucide-react, and fallback "${fallback}" also failed.`);
        return null;
    }

    return <IconComponent {...props} />;
});

DynamicIcon.displayName = 'DynamicIcon';
