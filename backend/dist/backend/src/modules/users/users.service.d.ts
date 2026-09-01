import { Repository } from 'typeorm';
import { User } from '../../database/entities/user.entity';
export declare class UsersService {
    private userRepository;
    constructor(userRepository: Repository<User>);
    findById(id: string): Promise<User | null>;
    searchUsers(query: string, limit?: number): Promise<User[]>;
    findByEmail(email: string): Promise<User | null>;
}
