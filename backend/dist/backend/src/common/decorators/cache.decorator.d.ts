export declare const CACHE_KEY_METADATA = "cache:key";
export declare const CACHE_TTL_METADATA = "cache:ttl";
export declare const CACHE_USER_SPECIFIC = "cache:user-specific";
export interface CacheConfig {
    key: string;
    ttl: number;
    userSpecific?: boolean;
}
export declare const Cache: (config: CacheConfig) => (target: object, propertyKey: string, descriptor: PropertyDescriptor) => PropertyDescriptor;
export declare const INVALIDATE_CACHE_METADATA = "cache:invalidate";
export declare const InvalidateCache: (keys: string[]) => import("@nestjs/common").CustomDecorator<string>;
