export interface DayMonth {
    day: number;
    month: number;
}
export declare function parseYearlessDate(token: string): DayMonth | null;
export declare function inferYears(dates: DayMonth[], seedYear: number): number[];
