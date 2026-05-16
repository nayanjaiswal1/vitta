import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike } from 'typeorm';
import { User } from '@database/entities/user.entity';
import { LedgerGroup } from '@database/entities/ledger-group.entity';
import { LedgerGroupMember } from '@database/entities/ledger-group-member.entity';
import { Tag } from '@database/entities/tag.entity';
import { Category } from '@database/entities/category.entity';
import { Account } from '@database/entities';
import { LinkedEntityDto, EnrichedMessageDto, ParsedMessageDto } from './dto/parsed-message.dto';

@Injectable()
export class EntityLinkerService {
  private readonly logger = new Logger(EntityLinkerService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,

    @InjectRepository(LedgerGroup)
    private readonly groupRepository: Repository<LedgerGroup>,

    @InjectRepository(LedgerGroupMember)
    private readonly groupMemberRepository: Repository<LedgerGroupMember>,

    @InjectRepository(Tag)
    private readonly tagRepository: Repository<Tag>,

    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,

    @InjectRepository(Account)
    private readonly accountRepository: Repository<Account>,
  ) {}

  async linkEntities(
    parsed: ParsedMessageDto,
    userId: string,
    context?: Record<string, any>,
  ): Promise<EnrichedMessageDto> {
    this.logger.log(`Linking entities for user ${userId}`);

    const enriched: EnrichedMessageDto = {
      ...parsed,
      linkedEntities: [],
      context: context || {},
    };

    // Link mentions (users, groups, contacts)
    if (parsed.mentions && parsed.mentions.length > 0) {
      const linkedMentions = await this.linkMentions(parsed.mentions, userId);
      enriched.linkedEntities.push(...linkedMentions);

      // Extract user IDs and group ID
      const userIds = linkedMentions.filter((e) => e.type === 'user').map((e) => e.id);
      const groupIds = linkedMentions.filter((e) => e.type === 'group').map((e) => e.id);

      if (userIds.length > 0) {
        enriched.participantIds = userIds;
      }

      if (groupIds.length > 0) {
        enriched.groupId = groupIds[0]; // Use first group if multiple mentioned
      }
    }

    // Link hashtags (tags)
    if (parsed.hashtags && parsed.hashtags.length > 0) {
      const linkedTags = await this.linkHashtags(parsed.hashtags, userId);
      enriched.linkedEntities.push(...linkedTags);
      enriched.tagIds = linkedTags.map((t) => t.id);

      // Try to infer category from tags
      if (!enriched.categoryId && linkedTags.length > 0) {
        const category = await this.inferCategoryFromTag(linkedTags[0].id, userId);
        if (category) {
          enriched.categoryId = category.id;
          enriched.linkedEntities.push({
            type: 'category',
            id: category.id,
            name: category.name,
            originalReference: linkedTags[0].name,
            confidence: 0.7,
          });
        }
      }
    }

    // Link account reference
    if (parsed.accountReference) {
      const linkedAccount = await this.linkAccount(parsed.accountReference, userId);
      if (linkedAccount) {
        enriched.linkedEntities.push(linkedAccount);
        enriched.accountId = linkedAccount.id;
      }
    }

    // Use context to fill missing entities
    if (!enriched.accountId && context?.lastAccountId) {
      enriched.accountId = context.lastAccountId;
      this.logger.log(`Using context account: ${context.lastAccountId}`);
    }

    if (!enriched.groupId && context?.activeGroupId) {
      enriched.groupId = context.activeGroupId;
      this.logger.log(`Using context group: ${context.activeGroupId}`);
    }

    // If still no account, use user's default account
    if (!enriched.accountId) {
      const defaultAccount = await this.getUserDefaultAccount(userId);
      if (defaultAccount) {
        enriched.accountId = defaultAccount.id;
        this.logger.log(`Using default account: ${defaultAccount.id}`);
      }
    }

    return enriched;
  }

  private async linkMentions(mentions: string[], userId: string): Promise<LinkedEntityDto[]> {
    const linked: LinkedEntityDto[] = [];

    for (const mention of mentions) {
      // Try to find user by name or email
      const user = await this.userRepository.findOne({
        where: [
          { firstName: ILike(`%${mention}%`) },
          { lastName: ILike(`%${mention}%`) },
          { email: ILike(`%${mention}%`) },
        ],
      });

      if (user) {
        linked.push({
          type: 'user',
          id: user.id,
          name: `${user.firstName} ${user.lastName}`,
          originalReference: `@${mention}`,
          confidence: this.calculateStringMatchConfidence(
            mention,
            `${user.firstName} ${user.lastName}`,
          ),
        });
        continue;
      }

      // Try to find group by name
      const group = await this.groupRepository
        .createQueryBuilder('group')
        .innerJoin('group.members', 'member')
        .where('member.userId = :userId', { userId })
        .andWhere('group.name ILIKE :mention', { mention: `%${mention}%` })
        .getOne();

      if (group) {
        linked.push({
          type: 'group',
          id: group.id,
          name: group.name,
          originalReference: `@${mention}`,
          confidence: this.calculateStringMatchConfidence(mention, group.name),
        });
        continue;
      }

      // If not found, treat as contact (external participant)
      linked.push({
        type: 'contact',
        id: mention, // Use mention as ID for contacts
        name: mention,
        originalReference: `@${mention}`,
        confidence: 0.5,
      });
    }

    return linked;
  }

  private async linkHashtags(hashtags: string[], userId: string): Promise<LinkedEntityDto[]> {
    const linked: LinkedEntityDto[] = [];

    for (const hashtag of hashtags) {
      // Try to find existing tag
      let tag = await this.tagRepository.findOne({
        where: [
          { name: ILike(hashtag), userId },
          { name: ILike(hashtag), userId: null }, // System tags
        ],
      });

      // If not found, create new user tag
      if (!tag) {
        tag = this.tagRepository.create({
          name: hashtag.charAt(0).toUpperCase() + hashtag.slice(1), // Capitalize
          userId,
        });
        await this.tagRepository.save(tag);
        this.logger.log(`Created new tag: ${tag.name} for user ${userId}`);
      }

      linked.push({
        type: 'tag',
        id: tag.id,
        name: tag.name,
        originalReference: `#${hashtag}`,
        confidence: this.calculateStringMatchConfidence(
          hashtag.toLowerCase(),
          tag.name.toLowerCase(),
        ),
      });
    }

    return linked;
  }

  private async linkAccount(accountRef: string, userId: string): Promise<LinkedEntityDto | null> {
    // Clean account reference
    const cleanRef = accountRef
      .toLowerCase()
      .replace(/\b(my|account|wallet|card|bank)\b/g, '')
      .trim();

    // Try to find account by name or type
    const account = await this.accountRepository.findOne({
      where: [
        { name: ILike(`%${cleanRef}%`), userId },
        // Removed type check as it requires exact enum match and cleanRef is a partial string
        // { type: ILike(`%${cleanRef}%`), userId },
      ],
    });

    if (account) {
      return {
        type: 'account',
        id: account.id,
        name: account.name,
        originalReference: accountRef,
        confidence: this.calculateStringMatchConfidence(cleanRef, account.name.toLowerCase()),
      };
    }

    return null;
  }

  private async inferCategoryFromTag(tagId: string, userId: string): Promise<Category | null> {
    const tag = await this.tagRepository.findOne({ where: { id: tagId } });
    if (!tag) return null;

    // Try to find category with similar name
    const category = await this.categoryRepository.findOne({
      where: [
        { name: ILike(`%${tag.name}%`), userId },
        { name: ILike(`%${tag.name}%`), userId: null }, // System categories
      ],
    });

    return category;
  }

  private async getUserDefaultAccount(userId: string): Promise<Account | null> {
    // Get user's primary account (first account by creation date)
    const account = await this.accountRepository.findOne({
      where: { userId },
      order: { createdAt: 'ASC' },
    });

    return account;
  }

  private calculateStringMatchConfidence(str1: string, str2: string): number {
    const s1 = str1.toLowerCase();
    const s2 = str2.toLowerCase();

    // Exact match
    if (s1 === s2) return 1.0;

    // Contains match
    if (s2.includes(s1) || s1.includes(s2)) return 0.8;

    // Levenshtein distance for fuzzy matching
    const distance = this.levenshteinDistance(s1, s2);
    const maxLen = Math.max(s1.length, s2.length);
    const similarity = 1 - distance / maxLen;

    return Math.max(0.5, similarity); // Minimum 0.5 confidence
  }

  private levenshteinDistance(str1: string, str2: string): number {
    const m = str1.length;
    const n = str2.length;
    const dp: number[][] = [];

    for (let i = 0; i <= m; i++) {
      dp[i] = [i];
    }

    for (let j = 0; j <= n; j++) {
      dp[0][j] = j;
    }

    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        if (str1[i - 1] === str2[j - 1]) {
          dp[i][j] = dp[i - 1][j - 1];
        } else {
          dp[i][j] = Math.min(
            dp[i - 1][j] + 1, // deletion
            dp[i][j - 1] + 1, // insertion
            dp[i - 1][j - 1] + 1, // substitution
          );
        }
      }
    }

    return dp[m][n];
  }

  async updateContext(
    enriched: EnrichedMessageDto,
    context: Record<string, any>,
  ): Promise<Record<string, any>> {
    const updatedContext = { ...context };

    // Update last used account
    if (enriched.accountId) {
      updatedContext.lastAccountId = enriched.accountId;
    }

    // Update active group
    if (enriched.groupId) {
      updatedContext.activeGroupId = enriched.groupId;
    }

    // Track last transaction type
    if (enriched.transactionType) {
      updatedContext.lastTransactionType = enriched.transactionType;
    }

    // Track commonly used tags
    if (enriched.tagIds && enriched.tagIds.length > 0) {
      if (!updatedContext.commonTags) {
        updatedContext.commonTags = {};
      }
      for (const tagId of enriched.tagIds) {
        updatedContext.commonTags[tagId] = (updatedContext.commonTags[tagId] || 0) + 1;
      }
    }

    // Track commonly mentioned users
    if (enriched.participantIds && enriched.participantIds.length > 0) {
      if (!updatedContext.commonParticipants) {
        updatedContext.commonParticipants = {};
      }
      for (const userId of enriched.participantIds) {
        updatedContext.commonParticipants[userId] =
          (updatedContext.commonParticipants[userId] || 0) + 1;
      }
    }

    // Keep only last 10 messages in history
    if (!updatedContext.messageHistory) {
      updatedContext.messageHistory = [];
    }
    updatedContext.messageHistory.push({
      message: enriched.originalMessage,
      intent: enriched.intent,
      timestamp: new Date(),
    });
    if (updatedContext.messageHistory.length > 10) {
      updatedContext.messageHistory = updatedContext.messageHistory.slice(-10);
    }

    return updatedContext;
  }
}
