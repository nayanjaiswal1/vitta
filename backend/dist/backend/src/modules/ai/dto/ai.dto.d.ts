export declare const AI_ICON_KEYS: readonly ["shopping", "home", "transport", "food", "coffee", "phone", "health", "work", "gift", "utilities", "salary", "groceries", "travel", "entertainment", "fuel", "pharmacy", "education", "subscription", "rent", "insurance", "misc"];
export type AiIconKey = (typeof AI_ICON_KEYS)[number];
export declare const CATEGORY_ICON_VOCABULARY: readonly ["Wallet", "Briefcase", "Building2", "TrendingUp", "Gift", "Banknote", "Utensils", "ShoppingCart", "UtensilsCrossed", "Coffee", "Pizza", "Car", "Fuel", "Bus", "CarTaxiFront", "Wrench", "ShoppingBag", "Shirt", "Laptop", "Home", "Film", "Clapperboard", "Gamepad2", "Trophy", "Palette", "HeartPulse", "Stethoscope", "Pill", "ShieldPlus", "Dumbbell", "Receipt", "Zap", "Droplets", "Wifi", "Smartphone", "Key", "Landmark", "Hammer", "FileText", "GraduationCap", "School", "BookOpen", "MonitorPlay", "Pencil", "Sparkles", "Scissors", "Flower2", "SprayCan", "Plane", "PlaneTakeoff", "Hotel", "Ticket", "Shield", "Percent", "PiggyBank", "CreditCard", "Heart", "MoreHorizontal"];
export declare class AutoCategorizeDto {
    description: string;
    amount: number;
    merchantName?: string;
}
export declare class ParseReceiptDto {
    receiptData: string;
    dataType?: 'text' | 'image';
}
export declare class DetectDuplicatesDto {
    threshold?: number;
    timeWindow?: number;
    includeCategories?: boolean;
}
export declare class GenerateInsightsDto {
    startDate?: string;
    endDate?: string;
}
export declare class NaturalLanguageQueryDto {
    query: string;
}
export declare class SmartSuggestionsDto {
    limit?: number;
}
export declare class GenerateBudgetDto {
    monthlyIncome: number;
    savingsGoal?: number;
    debtPayments?: number;
    regularExpenses?: string[];
    additionalContext?: string;
}
