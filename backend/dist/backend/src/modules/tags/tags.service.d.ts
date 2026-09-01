import { Repository } from 'typeorm';
import { Tag } from '@database/entities';
import { CreateTagDto, UpdateTagDto } from './dto/tag.dto';
export declare class TagsService {
    private tagRepository;
    constructor(tagRepository: Repository<Tag>);
    create(userId: string, createDto: CreateTagDto): Promise<Tag>;
    findAll(userId: string, filters?: {
        includeDefault?: boolean;
        search?: string;
        limit?: number;
        offset?: number;
    }): Promise<Tag[]>;
    findOne(id: string, userId: string): Promise<Tag>;
    update(id: string, userId: string, updateDto: UpdateTagDto): Promise<Tag>;
    remove(id: string, userId: string): Promise<Tag>;
    search(userId: string, query: string): Promise<Tag[]>;
}
