import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { AccountGridCard } from './AccountGridCard';

interface AccountStackedViewProps {
    accounts: any[];
    onEdit: (account: any) => void;
    onDelete: (id: string, name: string) => void;
    onReconcile: (account: any) => void;
    getAccountIcon: (type: string) => any;
}

export function AccountStackedView({
    accounts,
    onEdit,
    onDelete,
    onReconcile,
    getAccountIcon,
}: AccountStackedViewProps) {
    const [activeIndex, setActiveIndex] = useState(0);

    const handleNext = () => {
        setActiveIndex((prev) => (prev + 1) % accounts.length);
    };

    const handlePrev = () => {
        setActiveIndex((prev) => (prev - 1 + accounts.length) % accounts.length);
    };

    const getCardStyle = (index: number) => {
        const diff = index - activeIndex;

        const isActive = index === activeIndex;
        const zIndex = 50 - Math.abs(diff); // Active is highest
        const scale = isActive ? 1 : 1 - Math.abs(diff) * 0.05; // Less shrinkage
        const opacity = isActive ? 1 : 1 - Math.abs(diff) * 0.2; // Slower fade

        // Tighter overlap for "wallet" feel
        // If diff is positive (right side), move right. If negative (left side), move left.
        // But for a stack, we might want them closer.
        const translateX = diff * 15; // Much tighter overlap (was 60)

        // 3D rotation effect
        const rotateY = diff * -2; // Subtler rotation

        return {
            zIndex,
            transform: `translateX(${translateX}%) scale(${scale}) perspective(1000px) rotateY(${rotateY}deg)`,
            opacity: Math.abs(diff) > 3 ? 0 : opacity, // Show more cards
            pointerEvents: isActive ? 'auto' : 'none',
            filter: isActive ? 'none' : 'blur(1px) brightness(0.9)',
        } as React.CSSProperties;
    };

    if (!accounts.length) return null;

    return (
        <div className="relative w-full max-w-3xl mx-auto h-[320px] flex items-center justify-center perspective-1000">
            {/* Navigation Buttons */}
            <button
                onClick={handlePrev}
                className="absolute left-0 z-50 p-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white hover:bg-white/20 transition-all disabled:opacity-30"
                disabled={activeIndex === 0}
            >
                <ChevronLeft className="w-5 h-5" />
            </button>

            <button
                onClick={handleNext}
                className="absolute right-0 z-50 p-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white hover:bg-white/20 transition-all disabled:opacity-30"
                disabled={activeIndex === accounts.length - 1}
            >
                <ChevronRight className="w-5 h-5" />
            </button>

            {/* Cards Stack */}
            <div className="relative w-full max-w-sm aspect-[1.586/1] flex items-center justify-center">
                {accounts.map((account, index) => {
                    const style = getCardStyle(index);

                    // We only render cards that are visible or close to visible
                    if (Math.abs(index - activeIndex) > 3) return null;

                    return (
                        <div
                            key={account.id}
                            className="absolute w-full transition-all duration-500 ease-out cursor-pointer"
                            style={style}
                            onClick={() => setActiveIndex(index)}
                        >
                            <AccountGridCard
                                account={account}
                                index={index}
                                onEdit={onEdit}
                                onDelete={onDelete}
                                onReconcile={onReconcile}
                                getAccountIcon={getAccountIcon}
                            />
                        </div>
                    );
                })}
            </div>

            {/* Dots Indicator */}
            <div className="absolute bottom-2 flex gap-1.5">
                {accounts.map((_, idx) => (
                    <button
                        key={idx}
                        onClick={() => setActiveIndex(idx)}
                        className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${idx === activeIndex ? 'bg-white w-4' : 'bg-white/30 hover:bg-white/50'
                            }`}
                    />
                ))}
            </div>
        </div>
    );
}
