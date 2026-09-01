import { DataSource } from 'typeorm';
import { CategoryKind } from '../entities';
export declare const defaultCategories: ({
    name: string;
    type: CategoryKind;
    icon: string;
    color: string;
    isDefault: boolean;
    description: string;
    children?: undefined;
} | {
    name: string;
    type: CategoryKind;
    icon: string;
    color: string;
    isDefault: boolean;
    description: string;
    children: {
        name: string;
        icon: string;
        color: string;
    }[];
})[];
export declare function seedDefaultCategories(dataSource: DataSource): Promise<void>;
