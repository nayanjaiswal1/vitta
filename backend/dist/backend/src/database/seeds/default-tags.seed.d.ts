import { DataSource } from 'typeorm';
export declare const defaultTags: {
    name: string;
    color: string;
    description: string;
}[];
export declare function seedDefaultTags(dataSource: DataSource): Promise<void>;
