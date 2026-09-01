export declare enum DateRangePreset {
    THIS_MONTH = "this_month",
    LAST_MONTH = "last_month",
    THIS_QUARTER = "this_quarter",
    LAST_QUARTER = "last_quarter",
    THIS_YEAR = "this_year",
    LAST_YEAR = "last_year",
    LAST_30_DAYS = "last_30_days",
    LAST_90_DAYS = "last_90_days",
    LAST_365_DAYS = "last_365_days",
    CUSTOM = "custom"
}
export declare class DateRangeQueryDto {
    preset?: DateRangePreset;
    startDate?: string;
    endDate?: string;
}
export declare class CategoryAnalyticsQueryDto extends DateRangeQueryDto {
    categoryId?: string;
}
export declare class AccountAnalyticsQueryDto extends DateRangeQueryDto {
    accountId?: string;
}
