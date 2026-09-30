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
var SplitwiseSyncService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SplitwiseSyncService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const groups_service_1 = require("../groups/groups.service");
const splitwise_client_1 = require("./splitwise.client");
const splitwise_service_1 = require("./splitwise.service");
const splitwise_mapper_1 = require("./splitwise-mapper");
let SplitwiseSyncService = SplitwiseSyncService_1 = class SplitwiseSyncService {
    constructor(connectionRepository, groupRepository, memberRepository, entryRepository, categoryRepository, userRepository, dataSource, client, splitwiseService, groupsService) {
        this.connectionRepository = connectionRepository;
        this.groupRepository = groupRepository;
        this.memberRepository = memberRepository;
        this.entryRepository = entryRepository;
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
        this.dataSource = dataSource;
        this.client = client;
        this.splitwiseService = splitwiseService;
        this.groupsService = groupsService;
        this.logger = new common_1.Logger(SplitwiseSyncService_1.name);
    }
    async syncUser(userId) {
        const connection = await this.connectionRepository.findOne({
            where: { userId, provider: entities_1.OAuthProvider.SPLITWISE, isActive: true },
        });
        if (!connection || !connection.accessToken) {
            throw new Error(`No active Splitwise connection for user ${userId}`);
        }
        const accessToken = await this.splitwiseService.ensureFreshAccessToken(connection);
        const currentUser = await this.client.getCurrentUser(accessToken);
        const [swGroups, swFriends] = await Promise.all([
            this.client.getGroups(accessToken),
            this.client.getFriends(accessToken),
        ]);
        const categoryIdByLowerName = await this.loadCategoryMap(userId);
        const contexts = new Map();
        for (const swGroup of swGroups) {
            const context = await this.syncGroup(userId, currentUser, swGroup);
            contexts.set(`group:${swGroup.id}`, context);
        }
        for (const friend of swFriends) {
            const context = await this.syncFriend(userId, currentUser, friend);
            contexts.set(`friend:${friend.id}`, context);
        }
        const expenses = await this.client.getAllExpenses(accessToken, {
            updated_after: connection.lastSyncedAt ? connection.lastSyncedAt.toISOString() : undefined,
        });
        const affectedGroupIds = new Set();
        let expensesSynced = 0;
        for (const expense of expenses) {
            const otherUserId = expense.users.find((u) => u.user_id !== currentUser.id)?.user_id;
            const key = expense.group_id && expense.group_id !== 0
                ? `group:${expense.group_id}`
                : `friend:${otherUserId}`;
            const context = contexts.get(key);
            if (!context) {
                this.logger.warn(`Skipping Splitwise expense ${expense.id}: no synced group/friend context for ${key}`);
                continue;
            }
            try {
                await this.dataSource.transaction(async (manager) => {
                    const mapped = (0, splitwise_mapper_1.mapSplitwiseExpense)(expense, context.memberIdBySwUserId, categoryIdByLowerName);
                    const existing = await manager.find(entities_1.LedgerEntry, {
                        where: { splitwiseId: mapped.splitwiseId },
                        withDeleted: true,
                    });
                    if (mapped.deleted) {
                        for (const entry of existing) {
                            if (!entry.deletedAt)
                                await manager.softDelete(entities_1.LedgerEntry, entry.id);
                        }
                        return;
                    }
                    const keepPaidByMemberIds = new Set(mapped.entries.map((e) => e.paidByMemberId));
                    for (const entry of existing) {
                        if (!keepPaidByMemberIds.has(entry.paidByMemberId) && !entry.deletedAt) {
                            await manager.softDelete(entities_1.LedgerEntry, entry.id);
                        }
                    }
                    for (const mappedEntry of mapped.entries) {
                        let entry = existing.find((e) => e.paidByMemberId === mappedEntry.paidByMemberId);
                        const entryFields = {
                            groupId: context.groupId,
                            kind: mapped.kind,
                            description: mapped.description,
                            amount: mappedEntry.amount,
                            currency: mapped.currency,
                            date: mapped.date,
                            paidByMemberId: mappedEntry.paidByMemberId,
                            splitType: entities_1.LedgerSplitType.EXACT,
                            categoryId: mapped.categoryId,
                            notes: mapped.notes,
                            splitwiseId: mapped.splitwiseId,
                            createdByUserId: userId,
                            deletedAt: null,
                        };
                        if (entry) {
                            Object.assign(entry, entryFields);
                            entry = await manager.save(entities_1.LedgerEntry, entry);
                            await manager.delete(entities_1.LedgerEntrySplit, { entryId: entry.id });
                        }
                        else {
                            entry = await manager.save(entities_1.LedgerEntry, manager.create(entities_1.LedgerEntry, entryFields));
                        }
                        await manager.save(entities_1.LedgerEntrySplit, mappedEntry.splits.map((split) => ({
                            entryId: entry.id,
                            memberId: split.memberId,
                            shareAmount: split.shareAmount,
                        })));
                    }
                });
                affectedGroupIds.add(context.groupId);
                expensesSynced += 1;
            }
            catch (error) {
                this.logger.warn(`Skipping Splitwise expense ${expense.id}: ${error.message}`);
            }
        }
        for (const groupId of affectedGroupIds) {
            await this.groupsService.recalculateMemberBalances(groupId);
        }
        connection.lastSyncedAt = new Date();
        await this.connectionRepository.save(connection);
        return { groupsSynced: swGroups.length + swFriends.length, expensesSynced };
    }
    async loadCategoryMap(userId) {
        const categories = await this.categoryRepository.find({ where: { userId } });
        return new Map(categories.map((c) => [c.name.toLowerCase(), c.id]));
    }
    async findLinkedUserId(swUser, currentUser, connectingUserId) {
        if (swUser.id === currentUser.id) {
            return connectingUserId;
        }
        if (!swUser.email) {
            return null;
        }
        const match = await this.userRepository.findOne({
            where: { email: swUser.email.toLowerCase() },
        });
        return match?.id ?? null;
    }
    async findOrCreateMember(groupId, swUser, linkedUserId) {
        const existing = await this.memberRepository.findOne({
            where: { groupId, splitwiseId: String(swUser.id) },
        });
        if (existing)
            return existing;
        const input = (0, splitwise_mapper_1.mapSplitwiseUserToMemberInput)(swUser, linkedUserId);
        return this.memberRepository.save(this.memberRepository.create({ groupId, ...input }));
    }
    async syncGroup(connectingUserId, currentUser, swGroup) {
        let group = await this.groupRepository.findOne({ where: { splitwiseId: String(swGroup.id) } });
        if (!group) {
            const input = (0, splitwise_mapper_1.mapSplitwiseGroupToLedgerGroupInput)(swGroup, connectingUserId);
            group = await this.groupRepository.save(this.groupRepository.create(input));
        }
        else if (group.name !== swGroup.name) {
            group.name = swGroup.name;
            await this.groupRepository.save(group);
        }
        const memberIdBySwUserId = new Map();
        for (const swUser of swGroup.members) {
            const linkedUserId = await this.findLinkedUserId(swUser, currentUser, connectingUserId);
            const member = await this.findOrCreateMember(group.id, swUser, linkedUserId);
            memberIdBySwUserId.set(String(swUser.id), member.id);
        }
        return { groupId: group.id, memberIdBySwUserId };
    }
    async syncFriend(connectingUserId, currentUser, friend) {
        let group = await this.groupRepository.findOne({ where: { splitwiseId: String(friend.id) } });
        if (!group) {
            const input = (0, splitwise_mapper_1.mapSplitwiseFriendToLedgerGroupInput)(friend, connectingUserId);
            group = await this.groupRepository.save(this.groupRepository.create(input));
        }
        const selfMember = await this.findOrCreateMember(group.id, currentUser, connectingUserId);
        const friendLinkedUserId = await this.findLinkedUserId(friend, currentUser, connectingUserId);
        const friendMember = await this.findOrCreateMember(group.id, friend, friendLinkedUserId);
        const memberIdBySwUserId = new Map([
            [String(currentUser.id), selfMember.id],
            [String(friend.id), friendMember.id],
        ]);
        return { groupId: group.id, memberIdBySwUserId };
    }
};
exports.SplitwiseSyncService = SplitwiseSyncService;
exports.SplitwiseSyncService = SplitwiseSyncService = SplitwiseSyncService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.OAuthConnection)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.LedgerGroup)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.LedgerGroupMember)),
    __param(3, (0, typeorm_1.InjectRepository)(entities_1.LedgerEntry)),
    __param(4, (0, typeorm_1.InjectRepository)(entities_1.Category)),
    __param(5, (0, typeorm_1.InjectRepository)(entities_1.User)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.DataSource,
        splitwise_client_1.SplitwiseClient,
        splitwise_service_1.SplitwiseService,
        groups_service_1.GroupsService])
], SplitwiseSyncService);
//# sourceMappingURL=splitwise-sync.service.js.map