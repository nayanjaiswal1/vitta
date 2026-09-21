import { VersionedSoftDeletableEntity } from '../common/base.entity';
import { CategoryKind } from './enums';
import { User } from './user.entity';
export declare class Category extends VersionedSoftDeletableEntity {
    name: string;
    kind: CategoryKind;
    icon: string | null;
    iconUrl: string | null;
    color: string | null;
    isDefault: boolean;
    isActive: boolean;
    isArchived: boolean;
    description: string | null;
    usageCount: number;
    userId: string | null;
    user: User | null;
    parentId: string | null;
    parent: Category | null;
    children: Category[];
    path: string | null;
}
