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
var __param =
  (this && this.__param) ||
  function (paramIndex, decorator) {
    return function (target, key) {
      decorator(target, key, paramIndex);
    };
  };
Object.defineProperty(exports, '__esModule', { value: true });
exports.AccountsController = void 0;
const common_1 = require('@nestjs/common');
const swagger_1 = require('@nestjs/swagger');
const accounts_service_1 = require('./accounts.service');
const jwt_auth_guard_1 = require('../../common/guards/jwt-auth.guard');
const current_user_decorator_1 = require('../../common/decorators/current-user.decorator');
const account_dto_1 = require('./dto/account.dto');
let AccountsController = class AccountsController {
  constructor(accountsService) {
    this.accountsService = accountsService;
  }
  create(userId, createDto) {
    return this.accountsService.create(userId, createDto);
  }
  findAll(
    userId,
    searchTerm,
    accountType,
    reconciliationStatus,
    minBalance,
    maxBalance,
    page,
    limit,
    sortBy,
    sortOrder,
    includeArchived,
  ) {
    return this.accountsService.findAll(userId, {
      searchTerm: searchTerm?.trim() || undefined,
      accountType: accountType?.trim() || undefined,
      reconciliationStatus: reconciliationStatus?.trim() || undefined,
      minBalance: minBalance ? Number(minBalance) : undefined,
      maxBalance: maxBalance ? Number(maxBalance) : undefined,
      page: page ? Math.max(1, Number(page)) : 1,
      limit: limit ? Math.min(100, Math.max(1, Number(limit))) : 50,
      sortBy: sortBy?.trim() || 'createdAt',
      sortOrder: sortOrder === 'asc' ? 'ASC' : 'DESC',
      includeArchived: includeArchived === 'true',
    });
  }
  findOne(id, userId) {
    return this.accountsService.findDetail(id, userId);
  }
  update(id, userId, updateDto) {
    return this.accountsService.update(id, userId, updateDto);
  }
  archive(id, userId) {
    return this.accountsService.archive(id, userId);
  }
  restore(id, userId) {
    return this.accountsService.restore(id, userId);
  }
  hardDelete(id, userId) {
    return this.accountsService.hardDelete(id, userId);
  }
};
exports.AccountsController = AccountsController;
__decorate(
  [
    (0, common_1.Post)(),
    (0, swagger_1.ApiOperation)({ summary: 'Create a new account' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, account_dto_1.CreateAccountDto]),
    __metadata('design:returntype', void 0),
  ],
  AccountsController.prototype,
  'create',
  null,
);
__decorate(
  [
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({
      summary: 'Get all accounts for current user with filters and pagination',
    }),
    (0, swagger_1.ApiQuery)({ name: 'searchTerm', required: false, type: String }),
    (0, swagger_1.ApiQuery)({ name: 'accountType', required: false, type: String }),
    (0, swagger_1.ApiQuery)({ name: 'reconciliationStatus', required: false, type: String }),
    (0, swagger_1.ApiQuery)({ name: 'minBalance', required: false, type: Number }),
    (0, swagger_1.ApiQuery)({ name: 'maxBalance', required: false, type: Number }),
    (0, swagger_1.ApiQuery)({ name: 'page', required: false, type: Number }),
    (0, swagger_1.ApiQuery)({ name: 'limit', required: false, type: Number }),
    (0, swagger_1.ApiQuery)({ name: 'sortBy', required: false, type: String }),
    (0, swagger_1.ApiQuery)({ name: 'sortOrder', required: false, enum: ['asc', 'desc'] }),
    (0, swagger_1.ApiQuery)({
      name: 'includeArchived',
      required: false,
      type: Boolean,
      description: 'Include archived (soft-deleted) accounts. Default: false.',
    }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Query)('searchTerm')),
    __param(2, (0, common_1.Query)('accountType')),
    __param(3, (0, common_1.Query)('reconciliationStatus')),
    __param(4, (0, common_1.Query)('minBalance')),
    __param(5, (0, common_1.Query)('maxBalance')),
    __param(6, (0, common_1.Query)('page')),
    __param(7, (0, common_1.Query)('limit')),
    __param(8, (0, common_1.Query)('sortBy')),
    __param(9, (0, common_1.Query)('sortOrder')),
    __param(10, (0, common_1.Query)('includeArchived')),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [
      String,
      String,
      String,
      String,
      String,
      String,
      String,
      String,
      String,
      String,
      String,
    ]),
    __metadata('design:returntype', void 0),
  ],
  AccountsController.prototype,
  'findAll',
  null,
);
__decorate(
  [
    (0, common_1.Get)(':id'),
    (0, swagger_1.ApiOperation)({ summary: 'Get a specific account (including archived ones)' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String]),
    __metadata('design:returntype', void 0),
  ],
  AccountsController.prototype,
  'findOne',
  null,
);
__decorate(
  [
    (0, common_1.Patch)(':id'),
    (0, swagger_1.ApiOperation)({ summary: 'Update an account' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String, account_dto_1.UpdateAccountDto]),
    __metadata('design:returntype', void 0),
  ],
  AccountsController.prototype,
  'update',
  null,
);
__decorate(
  [
    (0, common_1.Delete)(':id'),
    (0, swagger_1.ApiOperation)({
      summary: 'Archive an account (soft delete) — its transactions are kept, use restore to undo',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String]),
    __metadata('design:returntype', void 0),
  ],
  AccountsController.prototype,
  'archive',
  null,
);
__decorate(
  [
    (0, common_1.Patch)(':id/restore'),
    (0, swagger_1.ApiOperation)({ summary: 'Restore a previously archived account' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String]),
    __metadata('design:returntype', void 0),
  ],
  AccountsController.prototype,
  'restore',
  null,
);
__decorate(
  [
    (0, common_1.Delete)(':id/permanent'),
    (0, swagger_1.ApiOperation)({
      summary: 'Permanently delete an account — only allowed when it has zero transactions',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String]),
    __metadata('design:returntype', void 0),
  ],
  AccountsController.prototype,
  'hardDelete',
  null,
);
exports.AccountsController = AccountsController = __decorate(
  [
    (0, swagger_1.ApiTags)('Accounts'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Controller)('accounts'),
    __metadata('design:paramtypes', [accounts_service_1.AccountsService]),
  ],
  AccountsController,
);
