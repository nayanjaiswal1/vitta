"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var EntityLinkerService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.EntityLinkerService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const user_entity_1 = require("../../database/entities/user.entity");
const ledger_group_entity_1 = require("../../database/entities/ledger-group.entity");
const ledger_group_member_entity_1 = require("../../database/entities/ledger-group-member.entity");
const tag_entity_1 = require("../../database/entities/tag.entity");
const category_entity_1 = require("../../database/entities/category.entity");
const entities_1 = require("../../database/entities");
let EntityLinkerService = EntityLinkerService_1 = class EntityLinkerService {
    constructor(userRepository, groupRepository, groupMemberRepository, tagRepository, categoryRepository, accountRepository) {
        this.userRepository = userRepository;
        this.groupRepository = groupRepository;
        this.groupMemberRepository = groupMemberRepository;
        this.tagRepository = tagRepository;
        this.categoryRepository = categoryRepository;
        this.accountRepository = accountRepository;
        this.logger = new common_1.Logger(EntityLinkerService_1.name);
    }
    async linkEntities(parsed, userId, context) {
        this.logger.log(`Linking entities for user ${userId}`);
        const enriched = {
            ...parsed,
            linkedEntities: [],
            context: context || {},
        };
        if (parsed.mentions && parsed.mentions.length > 0) {
            const linkedMentions = await this.linkMentions(parsed.mentions, userId);
            enriched.linkedEntities.push(...linkedMentions);
            const userIds = linkedMentions.filter((e) => e.type === 'user').map((e) => e.id);
            const groupIds = linkedMentions.filter((e) => e.type === 'group').map((e) => e.id);
            if (userIds.length > 0) {
                enriched.participantIds = userIds;
            }
            if (groupIds.length > 0) {
                enriched.groupId = groupIds[0];
            }
        }
        if (parsed.hashtags && parsed.hashtags.length > 0) {
            const linkedTags = await this.linkHashtags(parsed.hashtags, userId);
            enriched.linkedEntities.push(...linkedTags);
            enriched.tagIds = linkedTags.map((t) => t.id);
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
        if (parsed.accountReference) {
            const linkedAccount = await this.linkAccount(parsed.accountReference, userId);
            if (linkedAccount) {
                enriched.linkedEntities.push(linkedAccount);
                enriched.accountId = linkedAccount.id;
            }
        }
        if (!enriched.accountId && context?.lastAccountId) {
            enriched.accountId = context.lastAccountId;
            this.logger.log(`Using context account: ${context.lastAccountId}`);
        }
        if (!enriched.groupId && context?.activeGroupId) {
            enriched.groupId = context.activeGroupId;
            this.logger.log(`Using context group: ${context.activeGroupId}`);
        }
        if (!enriched.accountId) {
            const defaultAccount = await this.getUserDefaultAccount(userId);
            if (defaultAccount) {
                enriched.accountId = defaultAccount.id;
                this.logger.log(`Using default account: ${defaultAccount.id}`);
            }
        }
        return enriched;
    }
    async linkMentions(mentions, userId) {
        const linked = [];
        for (const mention of mentions) {
            const user = await this.userRepository.findOne({
                where: [
                    { firstName: (0, typeorm_2.ILike)(`%${mention}%`) },
                    { lastName: (0, typeorm_2.ILike)(`%${mention}%`) },
                    { email: (0, typeorm_2.ILike)(`%${mention}%`) },
                ],
            });
            if (user) {
                linked.push({
                    type: 'user',
                    id: user.id,
                    name: `${user.firstName} ${user.lastName}`,
                    originalReference: `@${mention}`,
                    confidence: this.calculateStringMatchConfidence(mention, `${user.firstName} ${user.lastName}`),
                });
                continue;
            }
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
            linked.push({
                type: 'contact',
                id: mention,
                name: mention,
                originalReference: `@${mention}`,
                confidence: 0.5,
            });
        }
        return linked;
    }
    async linkHashtags(hashtags, userId) {
        const linked = [];
        for (const hashtag of hashtags) {
            let tag = await this.tagRepository.findOne({
                where: [
                    { name: (0, typeorm_2.ILike)(hashtag), userId },
                    { name: (0, typeorm_2.ILike)(hashtag), userId: null },
                ],
            });
            if (!tag) {
                tag = this.tagRepository.create({
                    name: hashtag.charAt(0).toUpperCase() + hashtag.slice(1),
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
                confidence: this.calculateStringMatchConfidence(hashtag.toLowerCase(), tag.name.toLowerCase()),
            });
        }
        return linked;
    }
    async linkAccount(accountRef, userId) {
        const cleanRef = accountRef
            .toLowerCase()
            .replace(/\b(my|account|wallet|card|bank)\b/g, '')
            .trim();
        const account = await this.accountRepository.findOne({
            where: [
                { name: (0, typeorm_2.ILike)(`%${cleanRef}%`), userId },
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
    async inferCategoryFromTag(tagId, userId) {
        const tag = await this.tagRepository.findOne({ where: { id: tagId } });
        if (!tag)
            return null;
        const category = await this.categoryRepository.findOne({
            where: [
                { name: (0, typeorm_2.ILike)(`%${tag.name}%`), userId },
                { name: (0, typeorm_2.ILike)(`%${tag.name}%`), userId: null },
            ],
        });
        return category;
    }
    async getUserDefaultAccount(userId) {
        const account = await this.accountRepository.findOne({
            where: { userId },
            order: { createdAt: 'ASC' },
        });
        return account;
    }
    calculateStringMatchConfidence(str1, str2) {
        const s1 = str1.toLowerCase();
        const s2 = str2.toLowerCase();
        if (s1 === s2)
            return 1.0;
        if (s2.includes(s1) || s1.includes(s2))
            return 0.8;
        const distance = this.levenshteinDistance(s1, s2);
        const maxLen = Math.max(s1.length, s2.length);
        const similarity = 1 - distance / maxLen;
        return Math.max(0.5, similarity);
    }
    levenshteinDistance(str1, str2) {
        const m = str1.length;
        const n = str2.length;
        const dp = [];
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
                }
                else {
                    dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + 1);
                }
            }
        }
        return dp[m][n];
    }
    async updateContext(enriched, context) {
        const updatedContext = { ...context };
        if (enriched.accountId) {
            updatedContext.lastAccountId = enriched.accountId;
        }
        if (enriched.groupId) {
            updatedContext.activeGroupId = enriched.groupId;
        }
        if (enriched.transactionType) {
            updatedContext.lastTransactionType = enriched.transactionType;
        }
        if (enriched.tagIds && enriched.tagIds.length > 0) {
            if (!updatedContext.commonTags) {
                updatedContext.commonTags = {};
            }
            for (const tagId of enriched.tagIds) {
                updatedContext.commonTags[tagId] = (updatedContext.commonTags[tagId] || 0) + 1;
            }
        }
        if (enriched.participantIds && enriched.participantIds.length > 0) {
            if (!updatedContext.commonParticipants) {
                updatedContext.commonParticipants = {};
            }
            for (const userId of enriched.participantIds) {
                updatedContext.commonParticipants[userId] =
                    (updatedContext.commonParticipants[userId] || 0) + 1;
            }
        }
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
};
exports.EntityLinkerService = EntityLinkerService;
exports.EntityLinkerService = EntityLinkerService = EntityLinkerService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __param(1, (0, typeorm_1.InjectRepository)(ledger_group_entity_1.LedgerGroup)),
    __param(2, (0, typeorm_1.InjectRepository)(ledger_group_member_entity_1.LedgerGroupMember)),
    __param(3, (0, typeorm_1.InjectRepository)(tag_entity_1.Tag)),
    __param(4, (0, typeorm_1.InjectRepository)(category_entity_1.Category)),
    __param(5, (0, typeorm_1.InjectRepository)(entities_1.Account)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], EntityLinkerService);
//# sourceMappingURL=entity-linker.service.js.map