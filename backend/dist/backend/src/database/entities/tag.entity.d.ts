import { SoftDeletableEntity } from '../common/base.entity';
import { User } from './user.entity';
export declare class Tag extends SoftDeletableEntity {
    name: string;
    color: string | null;
    isDefault: boolean;
    description: string | null;
    userId: string | null;
    user: User | null;
}
