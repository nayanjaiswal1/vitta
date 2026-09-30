import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import {
  Category,
  LedgerEntry,
  LedgerEntrySplit,
  LedgerGroup,
  LedgerGroupMember,
  LedgerSplitType,
  OAuthConnection,
  OAuthProvider,
  User,
} from '@database/entities';
import { GroupsService } from '@modules/groups/groups.service';
import { SplitwiseClient, SplitwiseGroup, SplitwiseUser } from './splitwise.client';
import { SplitwiseService } from './splitwise.service';
import {
  mapSplitwiseExpense,
  mapSplitwiseFriendToLedgerGroupInput,
  mapSplitwiseGroupToLedgerGroupInput,
  mapSplitwiseUserToMemberInput,
} from './splitwise-mapper';

interface GroupSyncContext {
  groupId: string;
  memberIdBySwUserId: Map<string, string>;
}

@Injectable()
export class SplitwiseSyncService {
  private readonly logger = new Logger(SplitwiseSyncService.name);

  constructor(
    @InjectRepository(OAuthConnection)
    private readonly connectionRepository: Repository<OAuthConnection>,
    @InjectRepository(LedgerGroup)
    private readonly groupRepository: Repository<LedgerGroup>,
    @InjectRepository(LedgerGroupMember)
    private readonly memberRepository: Repository<LedgerGroupMember>,
    @InjectRepository(LedgerEntry)
    private readonly entryRepository: Repository<LedgerEntry>,
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly dataSource: DataSource,
    private readonly client: SplitwiseClient,
    private readonly splitwiseService: SplitwiseService,
    private readonly groupsService: GroupsService,
  ) {}

  /**
   * Pulls every Splitwise group/friend and their expenses since the last sync, upserting
   * LedgerGroup/LedgerGroupMember/LedgerEntry rows. Idempotent: re-running finds existing
   * rows by their splitwiseId and updates them in place rather than duplicating.
   */
  async syncUser(userId: string): Promise<{ groupsSynced: number; expensesSynced: number }> {
    const connection = await this.connectionRepository.findOne({
      where: { userId, provider: OAuthProvider.SPLITWISE, isActive: true },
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

    // key -> { groupId, memberIdBySwUserId }; "group:<id>" for real Splitwise groups,
    // "friend:<id>" for friend-only (group_id 0/null) expenses, keyed by the other user's id.
    const contexts = new Map<string, GroupSyncContext>();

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

    const affectedGroupIds = new Set<string>();
    let expensesSynced = 0;

    for (const expense of expenses) {
      const otherUserId = expense.users.find((u) => u.user_id !== currentUser.id)?.user_id;
      const key =
        expense.group_id && expense.group_id !== 0
          ? `group:${expense.group_id}`
          : `friend:${otherUserId}`;
      const context = contexts.get(key);
      if (!context) {
        this.logger.warn(
          `Skipping Splitwise expense ${expense.id}: no synced group/friend context for ${key}`,
        );
        continue;
      }

      try {
        await this.dataSource.transaction(async (manager) => {
          const mapped = mapSplitwiseExpense(
            expense,
            context.memberIdBySwUserId,
            categoryIdByLowerName,
          );

          // withDeleted: a previously-deleted expense that reappears (or shifts payers) must
          // reuse its old row rather than collide with it on the (splitwiseId, paidByMemberId)
          // unique index, which isn't itself soft-delete-aware.
          const existing = await manager.find(LedgerEntry, {
            where: { splitwiseId: mapped.splitwiseId },
            withDeleted: true,
          });

          if (mapped.deleted) {
            for (const entry of existing) {
              if (!entry.deletedAt) await manager.softDelete(LedgerEntry, entry.id);
            }
            return;
          }

          const keepPaidByMemberIds = new Set(mapped.entries.map((e) => e.paidByMemberId));
          for (const entry of existing) {
            if (!keepPaidByMemberIds.has(entry.paidByMemberId) && !entry.deletedAt) {
              // Payer set changed on the Splitwise side (e.g. a payer was removed) — this
              // entry no longer corresponds to any current payer, so retire it.
              await manager.softDelete(LedgerEntry, entry.id);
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
              splitType: LedgerSplitType.EXACT,
              categoryId: mapped.categoryId,
              notes: mapped.notes,
              splitwiseId: mapped.splitwiseId,
              createdByUserId: userId,
              deletedAt: null,
            };

            if (entry) {
              Object.assign(entry, entryFields);
              entry = await manager.save(LedgerEntry, entry);
              await manager.delete(LedgerEntrySplit, { entryId: entry.id });
            } else {
              entry = await manager.save(LedgerEntry, manager.create(LedgerEntry, entryFields));
            }

            await manager.save(
              LedgerEntrySplit,
              mappedEntry.splits.map((split) => ({
                entryId: entry!.id,
                memberId: split.memberId,
                shareAmount: split.shareAmount,
              })),
            );
          }
        });

        affectedGroupIds.add(context.groupId);
        expensesSynced += 1;
      } catch (error) {
        // One malformed/unmappable expense must not sink the whole sync (or block updated_after
        // from ever advancing again). Log and move on; it'll be retried next sync in case the
        // underlying cause (e.g. a not-yet-synced member) resolves itself.
        this.logger.warn(`Skipping Splitwise expense ${expense.id}: ${(error as Error).message}`);
      }
    }

    for (const groupId of affectedGroupIds) {
      await this.groupsService.recalculateMemberBalances(groupId);
    }

    connection.lastSyncedAt = new Date();
    await this.connectionRepository.save(connection);

    return { groupsSynced: swGroups.length + swFriends.length, expensesSynced };
  }

  private async loadCategoryMap(userId: string): Promise<Map<string, string>> {
    const categories = await this.categoryRepository.find({ where: { userId } });
    return new Map(categories.map((c) => [c.name.toLowerCase(), c.id]));
  }

  /** Finds an FMS user by case-insensitive email match, for linking a Splitwise member. */
  private async findLinkedUserId(
    swUser: SplitwiseUser,
    currentUser: SplitwiseUser,
    connectingUserId: string,
  ): Promise<string | null> {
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

  private async findOrCreateMember(
    groupId: string,
    swUser: SplitwiseUser,
    linkedUserId: string | null,
  ): Promise<LedgerGroupMember> {
    const existing = await this.memberRepository.findOne({
      where: { groupId, splitwiseId: String(swUser.id) },
    });
    if (existing) return existing;

    const input = mapSplitwiseUserToMemberInput(swUser, linkedUserId);
    return this.memberRepository.save(this.memberRepository.create({ groupId, ...input }));
  }

  private async syncGroup(
    connectingUserId: string,
    currentUser: SplitwiseUser,
    swGroup: SplitwiseGroup,
  ): Promise<GroupSyncContext> {
    let group = await this.groupRepository.findOne({ where: { splitwiseId: String(swGroup.id) } });
    if (!group) {
      const input = mapSplitwiseGroupToLedgerGroupInput(swGroup, connectingUserId);
      group = await this.groupRepository.save(this.groupRepository.create(input));
    } else if (group.name !== swGroup.name) {
      group.name = swGroup.name;
      await this.groupRepository.save(group);
    }

    const memberIdBySwUserId = new Map<string, string>();
    for (const swUser of swGroup.members) {
      const linkedUserId = await this.findLinkedUserId(swUser, currentUser, connectingUserId);
      const member = await this.findOrCreateMember(group.id, swUser, linkedUserId);
      memberIdBySwUserId.set(String(swUser.id), member.id);
    }

    return { groupId: group.id, memberIdBySwUserId };
  }

  private async syncFriend(
    connectingUserId: string,
    currentUser: SplitwiseUser,
    friend: SplitwiseUser,
  ): Promise<GroupSyncContext> {
    let group = await this.groupRepository.findOne({ where: { splitwiseId: String(friend.id) } });
    if (!group) {
      const input = mapSplitwiseFriendToLedgerGroupInput(friend, connectingUserId);
      group = await this.groupRepository.save(this.groupRepository.create(input));
    }

    const selfMember = await this.findOrCreateMember(group.id, currentUser, connectingUserId);
    const friendLinkedUserId = await this.findLinkedUserId(friend, currentUser, connectingUserId);
    const friendMember = await this.findOrCreateMember(group.id, friend, friendLinkedUserId);

    const memberIdBySwUserId = new Map<string, string>([
      [String(currentUser.id), selfMember.id],
      [String(friend.id), friendMember.id],
    ]);

    return { groupId: group.id, memberIdBySwUserId };
  }
}
