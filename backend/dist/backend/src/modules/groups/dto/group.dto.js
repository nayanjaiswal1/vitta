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
exports.AddMemberDto = exports.UpdateGroupDto = exports.CreateGroupDto = void 0;
const class_validator_1 = require('class-validator');
const enums_1 = require('../../../database/entities/enums');
const swagger_1 = require('@nestjs/swagger');
class CreateGroupDto {}
exports.CreateGroupDto = CreateGroupDto;
__decorate(
  [
    (0, swagger_1.ApiProperty)({ example: 'Weekend Trip 2025' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata('design:type', String),
  ],
  CreateGroupDto.prototype,
  'name',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      enum: [enums_1.LedgerGroupType.GROUP, enums_1.LedgerGroupType.ONE_TO_ONE],
      description: 'one_to_one creates a ledger with a single person, named after them',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)([
      enums_1.LedgerGroupType.GROUP,
      enums_1.LedgerGroupType.ONE_TO_ONE,
    ]),
    __metadata('design:type', String),
  ],
  CreateGroupDto.prototype,
  'type',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ description: 'Email of the person (one_to_one only)' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEmail)(),
    __metadata('design:type', String),
  ],
  CreateGroupDto.prototype,
  'contactEmail',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ example: 'Shared expenses for our weekend trip' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata('design:type', String),
  ],
  CreateGroupDto.prototype,
  'description',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ example: '🏖️' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata('design:type', String),
  ],
  CreateGroupDto.prototype,
  'icon',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ example: '#3B82F6' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata('design:type', String),
  ],
  CreateGroupDto.prototype,
  'color',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ example: 'USD' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata('design:type', String),
  ],
  CreateGroupDto.prototype,
  'currency',
  void 0,
);
class UpdateGroupDto {}
exports.UpdateGroupDto = UpdateGroupDto;
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata('design:type', String),
  ],
  UpdateGroupDto.prototype,
  'name',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata('design:type', String),
  ],
  UpdateGroupDto.prototype,
  'description',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata('design:type', String),
  ],
  UpdateGroupDto.prototype,
  'icon',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata('design:type', String),
  ],
  UpdateGroupDto.prototype,
  'color',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata('design:type', Boolean),
  ],
  UpdateGroupDto.prototype,
  'isActive',
  void 0,
);
class AddMemberDto {}
exports.AddMemberDto = AddMemberDto;
__decorate(
  [
    (0, swagger_1.ApiProperty)({ example: 'user-uuid' }),
    (0, class_validator_1.IsString)(),
    __metadata('design:type', String),
  ],
  AddMemberDto.prototype,
  'userId',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ example: 'member' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata('design:type', String),
  ],
  AddMemberDto.prototype,
  'role',
  void 0,
);
