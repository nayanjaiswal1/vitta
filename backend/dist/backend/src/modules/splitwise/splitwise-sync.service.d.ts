import { DataSource, Repository } from 'typeorm';
import { Category, LedgerEntry, LedgerGroup, LedgerGroupMember, OAuthConnection, User } from '@database/entities';
import { GroupsService } from '@modules/groups/groups.service';
import { SplitwiseClient } from './splitwise.client';
import { SplitwiseService } from './splitwise.service';
export declare class SplitwiseSyncService {
    private readonly connectionRepository;
    private readonly groupRepository;
    private readonly memberRepository;
    private readonly entryRepository;
    private readonly categoryRepository;
    private readonly userRepository;
    private readonly dataSource;
    private readonly client;
    private readonly splitwiseService;
    private readonly groupsService;
    private readonly logger;
    constructor(connectionRepository: Repository<OAuthConnection>, groupRepository: Repository<LedgerGroup>, memberRepository: Repository<LedgerGroupMember>, entryRepository: Repository<LedgerEntry>, categoryRepository: Repository<Category>, userRepository: Repository<User>, dataSource: DataSource, client: SplitwiseClient, splitwiseService: SplitwiseService, groupsService: GroupsService);
    syncUser(userId: string): Promise<{
        groupsSynced: number;
        expensesSynced: number;
    }>;
    private loadCategoryMap;
    private findLinkedUserId;
    private findOrCreateMember;
    private syncGroup;
    private syncFriend;
}
