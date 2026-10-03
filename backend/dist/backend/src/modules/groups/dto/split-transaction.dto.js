'use strict';
var __decorate =
  (this && this.__decorate) ||
  function (decorators, target, key, desc) {
    var c = arguments.length,
      r =
        c < 3
          ? target
          : desc === null
            ? (desc = Object.getOwnPropertyDescriptor(target, key))
            : desc,
      d;
    if (typeof Reflect === 'object' && typeof Reflect.decorate === 'function')
      r = Reflect.decorate(decorators, target, key, desc);
    else
      for (var i = decorators.length - 1; i >= 0; i--)
        if ((d = decorators[i]))
          r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return (c > 3 && r && Object.defineProperty(target, key, r), r);
  };
var __metadata =
  (this && this.__metadata) ||
  function (k, v) {
    if (typeof Reflect === 'object' && typeof Reflect.metadata === 'function')
      return Reflect.metadata(k, v);
  };
Object.defineProperty(exports, '__esModule', { value: true });
exports.SplitTransactionDto =
  exports.SplitAllocationDto =
  exports.NewSplitGroupDto =
  exports.SplitParticipantDto =
    void 0;
const class_validator_1 = require('class-validator');
const class_transformer_1 = require('class-transformer');
const swagger_1 = require('@nestjs/swagger');
const entities_1 = require('../../../database/entities');
class SplitParticipantDto {}
exports.SplitParticipantDto = SplitParticipantDto;
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description: 'Existing app user to add as a participant',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)('4'),
    __metadata('design:type', String),
  ],
  SplitParticipantDto.prototype,
  'userId',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description: 'Display name for an external (non-app) participant',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata('design:type', String),
  ],
  SplitParticipantDto.prototype,
  'displayName',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata('design:type', String),
  ],
  SplitParticipantDto.prototype,
  'email',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata('design:type', String),
  ],
  SplitParticipantDto.prototype,
  'phone',
  void 0,
);
class NewSplitGroupDto {}
exports.NewSplitGroupDto = NewSplitGroupDto;
__decorate(
  [
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    __metadata('design:type', String),
  ],
  NewSplitGroupDto.prototype,
  'name',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ enum: entities_1.LedgerGroupType }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(entities_1.LedgerGroupType),
    __metadata('design:type', String),
  ],
  NewSplitGroupDto.prototype,
  'type',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiProperty)({ type: [SplitParticipantDto] }),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => SplitParticipantDto),
    __metadata('design:type', Array),
  ],
  NewSplitGroupDto.prototype,
  'participants',
  void 0,
);
class SplitAllocationDto {}
exports.SplitAllocationDto = SplitAllocationDto;
__decorate(
  [
    (0, swagger_1.ApiProperty)({
      description: 'A transaction_line_items.id belonging to this transaction',
    }),
    (0, class_validator_1.IsUUID)('4'),
    __metadata('design:type', String),
  ],
  SplitAllocationDto.prototype,
  'lineItemId',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiProperty)({
      description:
        'Members this line item is split between. Each is a memberId, a userId, or — only ' +
        'when using newGroup — "new:<index>" referencing that position in newGroup.participants.',
      type: [String],
    }),
    (0, class_validator_1.IsArray)(),
    __metadata('design:type', Array),
  ],
  SplitAllocationDto.prototype,
  'memberIds',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description:
        'Uneven override: memberId/userId -> amount. Omit to split this item equally among memberIds.',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsObject)(),
    __metadata('design:type', Object),
  ],
  SplitAllocationDto.prototype,
  'amounts',
  void 0,
);
class SplitTransactionDto {}
exports.SplitTransactionDto = SplitTransactionDto;
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description: 'Split with an existing group (mutually exclusive with newGroup)',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)('4'),
    __metadata('design:type', String),
  ],
  SplitTransactionDto.prototype,
  'groupId',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description: 'Create a new group for this split (mutually exclusive with groupId)',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateNested)(),
    (0, class_transformer_1.Type)(() => NewSplitGroupDto),
    __metadata('design:type', NewSplitGroupDto),
  ],
  SplitTransactionDto.prototype,
  'newGroup',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description:
        'Who paid: a memberId, a userId, or "new:<index>" (see SplitAllocationDto.memberIds). Defaults to the caller.',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata('design:type', String),
  ],
  SplitTransactionDto.prototype,
  'paidByMemberId',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description:
        'Settlement transactions only: the person paid or paying (memberId, userId or "new:<index>")',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata('design:type', String),
  ],
  SplitTransactionDto.prototype,
  'withMemberId',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiProperty)({ enum: entities_1.LedgerSplitType }),
    (0, class_validator_1.IsEnum)(entities_1.LedgerSplitType),
    __metadata('design:type', String),
  ],
  SplitTransactionDto.prototype,
  'splitType',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)('4'),
    __metadata('design:type', String),
  ],
  SplitTransactionDto.prototype,
  'categoryId',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description: 'Required when splitType is itemized: per-line-item participant allocation',
      type: [SplitAllocationDto],
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => SplitAllocationDto),
    __metadata('design:type', Array),
  ],
  SplitTransactionDto.prototype,
  'allocations',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description:
        'Required for non-itemized split types: participant reference (see SplitAllocationDto.memberIds) -> amount owed',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsObject)(),
    __metadata('design:type', Object),
  ],
  SplitTransactionDto.prototype,
  'splits',
  void 0,
);
