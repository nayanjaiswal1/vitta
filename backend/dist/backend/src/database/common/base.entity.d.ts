export declare abstract class BaseEntity {
    id: string;
    createdAt: Date;
    updatedAt: Date;
}
export declare abstract class SoftDeletableEntity extends BaseEntity {
    deletedAt: Date | null;
}
export declare abstract class VersionedEntity extends BaseEntity {
    version: number;
}
export declare abstract class VersionedSoftDeletableEntity extends SoftDeletableEntity {
    version: number;
}
