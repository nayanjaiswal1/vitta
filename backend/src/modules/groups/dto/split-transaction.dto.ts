import {
  IsArray,
  IsEnum,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { LedgerGroupType, LedgerSplitType } from '@database/entities';

export class SplitParticipantDto {
  @ApiPropertyOptional({ description: 'Existing app user to add as a participant' })
  @IsOptional()
  @IsUUID('4')
  userId?: string;

  @ApiPropertyOptional({ description: 'Display name for an external (non-app) participant' })
  @IsOptional()
  @IsString()
  displayName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  email?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  phone?: string;
}

export class NewSplitGroupDto {
  @ApiProperty()
  @IsString()
  name: string;

  @ApiPropertyOptional({ enum: LedgerGroupType })
  @IsOptional()
  @IsEnum(LedgerGroupType)
  type?: LedgerGroupType;

  @ApiProperty({ type: [SplitParticipantDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SplitParticipantDto)
  participants: SplitParticipantDto[];
}

export class SplitAllocationDto {
  @ApiProperty({ description: 'A transaction_line_items.id belonging to this transaction' })
  @IsUUID('4')
  lineItemId: string;

  @ApiProperty({
    description:
      'Members this line item is split between. Each is a memberId, a userId, or — only ' +
      'when using newGroup — "new:<index>" referencing that position in newGroup.participants.',
    type: [String],
  })
  @IsArray()
  memberIds: string[];

  @ApiPropertyOptional({
    description:
      'Uneven override: memberId/userId -> amount. Omit to split this item equally among memberIds.',
  })
  @IsOptional()
  @IsObject()
  amounts?: Record<string, number>;
}

export class SplitTransactionDto {
  @ApiPropertyOptional({
    description: 'Split with an existing group (mutually exclusive with newGroup)',
  })
  @IsOptional()
  @IsUUID('4')
  groupId?: string;

  @ApiPropertyOptional({
    description: 'Create a new group for this split (mutually exclusive with groupId)',
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => NewSplitGroupDto)
  newGroup?: NewSplitGroupDto;

  @ApiPropertyOptional({
    description:
      'Who paid: a memberId, a userId, or "new:<index>" (see SplitAllocationDto.memberIds). Defaults to the caller.',
  })
  @IsOptional()
  @IsString()
  paidByMemberId?: string;

  @ApiPropertyOptional({
    description:
      'Settlement transactions only: the person paid or paying (memberId, userId or "new:<index>")',
  })
  @IsOptional()
  @IsString()
  withMemberId?: string;

  @ApiProperty({ enum: LedgerSplitType })
  @IsEnum(LedgerSplitType)
  splitType: LedgerSplitType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID('4')
  categoryId?: string;

  @ApiPropertyOptional({
    description: 'Required when splitType is itemized: per-line-item participant allocation',
    type: [SplitAllocationDto],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SplitAllocationDto)
  allocations?: SplitAllocationDto[];

  @ApiPropertyOptional({
    description:
      'Required for non-itemized split types: participant reference (see SplitAllocationDto.memberIds) -> amount owed',
  })
  @IsOptional()
  @IsObject()
  splits?: Record<string, number>;
}
