export interface MergeSuggestion {
    primaryId: string;
    secondaryIds: string[];
    reason: string;
    confidence: number;
}
export interface ReparentSuggestion {
    categoryId: string;
    suggestedParentId: string | null;
    reason: string;
    confidence: number;
}
export interface IconFixSuggestion {
    categoryId: string;
    suggestedIcon: string;
    reason: string;
    confidence: number;
}
export interface CategoryRecalibrationSuggestions {
    merges: MergeSuggestion[];
    reparents: ReparentSuggestion[];
    iconFixes: IconFixSuggestion[];
}
export type RecalibrationAction = ({
    type: 'merge';
} & MergeSuggestion) | ({
    type: 'reparent';
} & ReparentSuggestion) | ({
    type: 'iconFix';
} & IconFixSuggestion);
export interface RecalibrationApplyResult {
    applied: Array<{
        type: RecalibrationAction['type'];
        summary: string;
    }>;
    skipped: Array<{
        type: RecalibrationAction['type'];
        reason: string;
    }>;
}
