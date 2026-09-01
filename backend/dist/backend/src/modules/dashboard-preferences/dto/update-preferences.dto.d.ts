export type WidgetConfig = {
    id: string;
    kind: string;
    position: number;
    config?: Record<string, unknown>;
};
export declare class UpdateDashboardPreferencesDto {
    widgets: WidgetConfig[];
}
