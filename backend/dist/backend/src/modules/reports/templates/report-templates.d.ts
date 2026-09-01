import { ReportKind } from '@database/entities';
export interface ReportTemplate {
    kind: ReportKind;
    name: string;
    description: string;
    defaultConfig: Record<string, any>;
    category: 'financial' | 'comparison' | 'analysis' | 'investment' | 'group';
}
export declare const REPORT_TEMPLATES: ReportTemplate[];
export declare function getTemplateByType(kind: ReportKind): ReportTemplate | undefined;
export declare function getTemplatesByCategory(category: string): ReportTemplate[];
export declare function getAllTemplates(): ReportTemplate[];
