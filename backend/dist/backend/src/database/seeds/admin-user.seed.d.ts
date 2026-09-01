import { DataSource } from 'typeorm';
import { User } from '../entities';
export declare function seedAdminUser(dataSource: DataSource): Promise<User>;
