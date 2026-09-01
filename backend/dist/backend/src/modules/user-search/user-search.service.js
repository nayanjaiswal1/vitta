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
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserSearchService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const UserConnectionStatus = entities_1.ConnectionStatus;
let UserSearchService = class UserSearchService {
    constructor(userRepository, userConnectionRepository, lendBorrowRepository) {
        this.userRepository = userRepository;
        this.userConnectionRepository = userConnectionRepository;
        this.lendBorrowRepository = lendBorrowRepository;
    }
    async searchUsers(userId, searchDto) {
        const { searchTerm, searchType } = searchDto;
        if (searchTerm.length < 3) {
            throw new common_1.BadRequestException('Search term must be at least 3 characters');
        }
        const results = [];
        if (searchType === 'email') {
            const user = await this.userRepository.findOne({
                where: { email: searchTerm.toLowerCase() },
            });
            if (user) {
                const result = await this.buildUserSearchResult(userId, user);
                results.push(result);
            }
        }
        else if (searchType === 'phone') {
            const users = await this.userRepository
                .createQueryBuilder('user')
                .where('user.phone = :phone', { phone: searchTerm })
                .getMany();
            for (const user of users) {
                const result = await this.buildUserSearchResult(userId, user);
                results.push(result);
            }
        }
        else if (searchType === 'name') {
            const users = await this.userRepository
                .createQueryBuilder('user')
                .where("LOWER(user.firstName) LIKE :term OR LOWER(user.lastName) LIKE :term OR LOWER(CONCAT(user.firstName, ' ', user.lastName)) LIKE :term", { term: `%${searchTerm.toLowerCase()}%` })
                .andWhere('user.id != :userId', { userId })
                .limit(10)
                .getMany();
            for (const user of users) {
                const result = await this.buildUserSearchResult(userId, user);
                results.push(result);
            }
        }
        return results;
    }
    async buildUserSearchResult(currentUserId, targetUser) {
        if (currentUserId === targetUser.id) {
            throw new common_1.BadRequestException('You cannot add yourself');
        }
        if (!targetUser.isActive) {
            return {
                status: 'USER_INACTIVE',
                user: {
                    id: targetUser.id,
                    firstName: targetUser.firstName,
                    lastName: targetUser.lastName,
                    email: targetUser.email,
                    photoUrl: targetUser.photoUrl,
                    isVerified: targetUser.emailVerified,
                },
                canAddDirectly: false,
                canAddAsPlaceholder: true,
            };
        }
        const connection = await this.checkConnection(currentUserId, targetUser.id);
        if (connection && connection.status === UserConnectionStatus.ACCEPTED) {
            const sharedHistory = await this.getSharedHistory(currentUserId, targetUser.id);
            return {
                status: 'EXISTING_FRIEND',
                user: {
                    id: targetUser.id,
                    firstName: targetUser.firstName,
                    lastName: targetUser.lastName,
                    email: targetUser.email,
                    photoUrl: targetUser.photoUrl,
                    isVerified: targetUser.emailVerified,
                },
                connection: {
                    id: connection.id,
                    type: connection.status,
                    status: connection.status,
                    since: connection.acceptedAt || connection.createdAt,
                },
                canAddDirectly: true,
                sharedHistory,
            };
        }
        return {
            status: 'USER_EXISTS_NOT_FRIEND',
            user: {
                id: targetUser.id,
                firstName: targetUser.firstName,
                lastName: targetUser.lastName,
                email: targetUser.email,
                photoUrl: targetUser.photoUrl,
                isVerified: targetUser.emailVerified,
            },
            canAddDirectly: false,
            requiresInvitation: true,
            canAddAsPlaceholder: true,
        };
    }
    async checkConnection(userId, targetUserId) {
        const [low, high] = userId < targetUserId ? [userId, targetUserId] : [targetUserId, userId];
        return this.userConnectionRepository.findOne({
            where: { userIdLow: low, userIdHigh: high },
        });
    }
    async getConnections(userId) {
        const connections = await this.userConnectionRepository.find({
            where: [
                { userIdLow: userId, status: UserConnectionStatus.ACCEPTED },
                { userIdHigh: userId, status: UserConnectionStatus.ACCEPTED },
            ],
            relations: ['userLow', 'userHigh'],
        });
        const connectedUsers = connections.map((conn) => conn.userIdLow === userId ? conn.userHigh : conn.userLow);
        return connectedUsers;
    }
    async getSharedHistory(_userId, _targetUserId) {
        const records = [];
        const totalExpenses = records.length;
        const totalAmount = records.reduce((sum, record) => sum + Number(record.amount), 0);
        const lastExpense = records.length > 0 ? records[0].date : undefined;
        return {
            totalExpenses,
            totalAmount: Number(totalAmount.toFixed(2)),
            lastExpense,
        };
    }
    async validateDuplicate(_userId, _email, _linkedUserId) {
    }
};
exports.UserSearchService = UserSearchService;
exports.UserSearchService = UserSearchService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.User)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.UserConnection)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.LedgerEntry)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], UserSearchService);
//# sourceMappingURL=user-search.service.js.map