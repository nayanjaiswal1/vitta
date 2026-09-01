import { Repository } from 'typeorm';
import { User } from '@database/entities/user.entity';
import { LedgerGroup } from '@database/entities/ledger-group.entity';
import { LedgerGroupMember } from '@database/entities/ledger-group-member.entity';
import { Tag } from '@database/entities/tag.entity';
import { Category } from '@database/entities/category.entity';
import { Account } from '@database/entities';
import { EnrichedMessageDto, ParsedMessageDto } from './dto/parsed-message.dto';
export declare class EntityLinkerService {
    private readonly userRepository;
    private readonly groupRepository;
    private readonly groupMemberRepository;
    private readonly tagRepository;
    private readonly categoryRepository;
    private readonly accountRepository;
    private readonly logger;
    constructor(userRepository: Repository<User>, groupRepository: Repository<LedgerGroup>, groupMemberRepository: Repository<LedgerGroupMember>, tagRepository: Repository<Tag>, categoryRepository: Repository<Category>, accountRepository: Repository<Account>);
    linkEntities(parsed: ParsedMessageDto, userId: string, context?: Record<string, any>): Promise<EnrichedMessageDto>;
    private linkMentions;
    private linkHashtags;
    private linkAccount;
    private inferCategoryFromTag;
    private getUserDefaultAccount;
    private calculateStringMatchConfidence;
    private levenshteinDistance;
    updateContext(enriched: EnrichedMessageDto, context: Record<string, any>): Promise<Record<string, any>>;
}
