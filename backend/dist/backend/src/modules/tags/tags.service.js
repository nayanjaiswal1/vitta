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
exports.TagsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
let TagsService = class TagsService {
    constructor(tagRepository) {
        this.tagRepository = tagRepository;
    }
    async create(userId, createDto) {
        const existing = await this.tagRepository.findOne({
            where: {
                name: createDto.name,
                userId,
            },
        });
        if (existing) {
            throw new common_1.ConflictException('Tag with this name already exists');
        }
        const tag = this.tagRepository.create({
            ...createDto,
            userId,
        });
        return this.tagRepository.save(tag);
    }
    async findAll(userId, filters) {
        const includeDefault = filters?.includeDefault !== false;
        const DEFAULT_LIMIT = 50;
        const MAX_LIMIT = 1000;
        let queryBuilder = this.tagRepository.createQueryBuilder('tag');
        if (includeDefault) {
            queryBuilder.where('(tag.userId = :userId OR tag.userId IS NULL)', { userId });
        }
        else {
            queryBuilder.where('tag.userId = :userId', { userId });
        }
        if (filters?.search) {
            queryBuilder = queryBuilder.andWhere('tag.name ILIKE :search', {
                search: `%${filters.search}%`,
            });
        }
        queryBuilder.orderBy('tag.name', 'ASC');
        if (filters?.limit || filters?.offset) {
            queryBuilder.take(Math.min(filters.limit || DEFAULT_LIMIT, MAX_LIMIT));
            queryBuilder.skip(filters.offset || 0);
        }
        return queryBuilder.getMany();
    }
    async findOne(id, userId) {
        const tag = await this.tagRepository.findOne({
            where: { id },
        });
        if (!tag) {
            throw new common_1.NotFoundException('Tag not found');
        }
        if (tag.userId && tag.userId !== userId) {
            throw new common_1.ForbiddenException('You do not have access to this tag');
        }
        return tag;
    }
    async update(id, userId, updateDto) {
        const tag = await this.findOne(id, userId);
        if (tag.isDefault) {
            throw new common_1.ForbiddenException('Cannot modify default tags');
        }
        Object.assign(tag, updateDto);
        return this.tagRepository.save(tag);
    }
    async remove(id, userId) {
        const tag = await this.findOne(id, userId);
        if (tag.isDefault) {
            throw new common_1.ForbiddenException('Cannot delete default tags');
        }
        return this.tagRepository.remove(tag);
    }
    async search(userId, query) {
        return this.tagRepository
            .createQueryBuilder('tag')
            .where('(tag.userId = :userId OR tag.userId IS NULL)')
            .andWhere('LOWER(tag.name) LIKE LOWER(:query)', { query: `%${query}%` })
            .setParameter('userId', userId)
            .orderBy('tag.name', 'ASC')
            .getMany();
    }
};
exports.TagsService = TagsService;
exports.TagsService = TagsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.Tag)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], TagsService);
//# sourceMappingURL=tags.service.js.map