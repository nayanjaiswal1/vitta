import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NlpParserService } from './nlp-parser.service';
import { IntentClassifierService } from './intent-classifier.service';
import { EntityLinkerService } from './entity-linker.service';
import { User } from '@database/entities/user.entity';
import { Group } from '@database/entities/group.entity';
import { GroupMember } from '@database/entities/group-member.entity';
import { Tag } from '@database/entities/tag.entity';
import { Category } from '@database/entities/category.entity';
import { Account } from '@database/entities/account.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      Group,
      GroupMember,
      Tag,
      Category,
      Account,
    ]),
  ],
  providers: [
    NlpParserService,
    IntentClassifierService,
    EntityLinkerService,
  ],
  exports: [
    NlpParserService,
    IntentClassifierService,
    EntityLinkerService,
  ],
})
export class NlpModule {}
