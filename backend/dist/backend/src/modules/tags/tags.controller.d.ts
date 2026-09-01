import { TagsService } from './tags.service';
import { CreateTagDto, UpdateTagDto } from './dto/tag.dto';
export declare class TagsController {
    private readonly tagsService;
    constructor(tagsService: TagsService);
    create(userId: string, createDto: CreateTagDto): Promise<import("../../database/entities").Tag>;
    findAll(userId: string, includeDefault?: boolean, search?: string, limit?: number, offset?: number): Promise<import("../../database/entities").Tag[]>;
    search(userId: string, query: string): Promise<import("../../database/entities").Tag[]>;
    findOne(id: string, userId: string): Promise<import("../../database/entities").Tag>;
    update(id: string, userId: string, updateDto: UpdateTagDto): Promise<import("../../database/entities").Tag>;
    remove(id: string, userId: string): Promise<import("../../database/entities").Tag>;
}
