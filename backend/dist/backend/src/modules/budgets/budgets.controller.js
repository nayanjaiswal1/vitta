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
exports.BudgetsController = void 0;
const common_1 = require('@nestjs/common');
const swagger_1 = require('@nestjs/swagger');
const budgets_service_1 = require('./budgets.service');
const budget_dto_1 = require('./dto/budget.dto');
const jwt_auth_guard_1 = require('../../common/guards/jwt-auth.guard');
const current_user_decorator_1 = require('../../common/decorators/current-user.decorator');
let BudgetsController = class BudgetsController {
  constructor(budgetsService) {
    this.budgetsService = budgetsService;
  }
  create(userId, createDto) {
    return this.budgetsService.create(userId, createDto);
  }
  findAll(userId, isActive, search, categoryId, limit, offset) {
    return this.budgetsService.findAll(userId, { isActive, search, categoryId, limit, offset });
  }
  findActive(userId) {
    return this.budgetsService.findActive(userId);
  }
  getSummary(userId) {
    return this.budgetsService.getBudgetSummary(userId);
  }
  getMonthlySummaries(userId, year) {
    return this.budgetsService.getMonthlySummaries(userId, year);
  }
  getBudgetsByMonth(userId, year, month) {
    return this.budgetsService.getBudgetsByMonth(userId, year, month);
  }
  checkAlerts(userId) {
    return this.budgetsService.checkBudgetAlerts(userId);
  }
  getBudgetsByYear(userId, year) {
    return this.budgetsService.getBudgetsByYear(userId, year);
  }
  findOne(id, userId) {
    return this.budgetsService.findOne(id, userId);
  }
  update(id, userId, updateDto) {
    return this.budgetsService.update(id, userId, updateDto);
  }
  remove(id, userId) {
    return this.budgetsService.remove(id, userId);
  }
  duplicateToNextMonth(id, userId) {
    return this.budgetsService.duplicateToNextMonth(id, userId);
  }
  refreshSpending(id, _userId) {
    return this.budgetsService.updateSpentAmount(id);
  }
};
exports.BudgetsController = BudgetsController;
__decorate(
  [
    (0, common_1.Post)(),
    (0, swagger_1.ApiOperation)({ summary: 'Create a new budget' }),
    (0, swagger_1.ApiResponse)({ status: 201, description: 'Budget created successfully' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, budget_dto_1.CreateBudgetDto]),
    __metadata('design:returntype', void 0),
  ],
  BudgetsController.prototype,
  'create',
  null,
);
__decorate(
  [
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({ summary: 'Get all budgets' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Query)('isActive')),
    __param(2, (0, common_1.Query)('search')),
    __param(3, (0, common_1.Query)('categoryId')),
    __param(4, (0, common_1.Query)('limit')),
    __param(5, (0, common_1.Query)('offset')),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, Boolean, String, String, Number, Number]),
    __metadata('design:returntype', void 0),
  ],
  BudgetsController.prototype,
  'findAll',
  null,
);
__decorate(
  [
    (0, common_1.Get)('active'),
    (0, swagger_1.ApiOperation)({ summary: 'Get active budgets for current period' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String]),
    __metadata('design:returntype', void 0),
  ],
  BudgetsController.prototype,
  'findActive',
  null,
);
__decorate(
  [
    (0, common_1.Get)('summary'),
    (0, swagger_1.ApiOperation)({ summary: 'Get budget summary' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String]),
    __metadata('design:returntype', void 0),
  ],
  BudgetsController.prototype,
  'getSummary',
  null,
);
__decorate(
  [
    (0, common_1.Get)('monthly-summaries'),
    (0, swagger_1.ApiOperation)({ summary: 'Get monthly budget summaries' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Query)('year')),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, Number]),
    __metadata('design:returntype', void 0),
  ],
  BudgetsController.prototype,
  'getMonthlySummaries',
  null,
);
__decorate(
  [
    (0, common_1.Get)('by-month'),
    (0, swagger_1.ApiOperation)({ summary: 'Get budgets for a specific month' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Query)('year')),
    __param(2, (0, common_1.Query)('month')),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, Number, Number]),
    __metadata('design:returntype', void 0),
  ],
  BudgetsController.prototype,
  'getBudgetsByMonth',
  null,
);
__decorate(
  [
    (0, common_1.Get)('alerts'),
    (0, swagger_1.ApiOperation)({ summary: 'Check budget alerts' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String]),
    __metadata('design:returntype', void 0),
  ],
  BudgetsController.prototype,
  'checkAlerts',
  null,
);
__decorate(
  [
    (0, common_1.Get)('by-year'),
    (0, swagger_1.ApiOperation)({ summary: 'Get all budgets for a specific year' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Query)('year')),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, Number]),
    __metadata('design:returntype', void 0),
  ],
  BudgetsController.prototype,
  'getBudgetsByYear',
  null,
);
__decorate(
  [
    (0, common_1.Get)(':id'),
    (0, swagger_1.ApiOperation)({ summary: 'Get a budget by ID' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String]),
    __metadata('design:returntype', void 0),
  ],
  BudgetsController.prototype,
  'findOne',
  null,
);
__decorate(
  [
    (0, common_1.Patch)(':id'),
    (0, swagger_1.ApiOperation)({ summary: 'Update a budget' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String, budget_dto_1.UpdateBudgetDto]),
    __metadata('design:returntype', void 0),
  ],
  BudgetsController.prototype,
  'update',
  null,
);
__decorate(
  [
    (0, common_1.Delete)(':id'),
    (0, swagger_1.ApiOperation)({ summary: 'Delete a budget' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String]),
    __metadata('design:returntype', void 0),
  ],
  BudgetsController.prototype,
  'remove',
  null,
);
__decorate(
  [
    (0, common_1.Post)(':id/duplicate-next-month'),
    (0, swagger_1.ApiOperation)({ summary: 'Copy a budget into the following month' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String]),
    __metadata('design:returntype', void 0),
  ],
  BudgetsController.prototype,
  'duplicateToNextMonth',
  null,
);
__decorate(
  [
    (0, common_1.Post)(':id/refresh'),
    (0, swagger_1.ApiOperation)({ summary: 'Refresh budget spending calculation' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String]),
    __metadata('design:returntype', void 0),
  ],
  BudgetsController.prototype,
  'refreshSpending',
  null,
);
exports.BudgetsController = BudgetsController = __decorate(
  [
    (0, swagger_1.ApiTags)('Budgets'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Controller)('budgets'),
    __metadata('design:paramtypes', [budgets_service_1.BudgetsService]),
  ],
  BudgetsController,
);
