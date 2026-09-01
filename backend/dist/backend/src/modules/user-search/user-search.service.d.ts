import { Repository } from 'typeorm';
import { User, UserConnection, LedgerEntry } from '@database/entities';
import { UserSearchDto, UserSearchResultDto } from './dto/user-search.dto';
export declare class UserSearchService {
    private userRepository;
    private userConnectionRepository;
    private lendBorrowRepository;
    constructor(userRepository: Repository<User>, userConnectionRepository: Repository<UserConnection>, lendBorrowRepository: Repository<LedgerEntry>);
    searchUsers(userId: string, searchDto: UserSearchDto): Promise<UserSearchResultDto[]>;
    private buildUserSearchResult;
    checkConnection(userId: string, targetUserId: string): Promise<UserConnection | null>;
    getConnections(userId: string): Promise<User[]>;
    private getSharedHistory;
    validateDuplicate(_userId: string, _email: string, _linkedUserId?: string): Promise<void>;
}
