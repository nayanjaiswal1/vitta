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
exports.GroupsController = void 0;
const common_1 = require('@nestjs/common');
const swagger_1 = require('@nestjs/swagger');
const groups_service_1 = require('./groups.service');
const group_comments_service_1 = require('./group-comments.service');
const recurring_group_transactions_service_1 = require('./recurring-group-transactions.service');
const group_budgets_service_1 = require('./group-budgets.service');
const group_dto_1 = require('./dto/group.dto');
const group_transaction_dto_1 = require('./dto/group-transaction.dto');
const group_comment_dto_1 = require('./dto/group-comment.dto');
const recurring_group_transaction_dto_1 = require('./dto/recurring-group-transaction.dto');
const group_budget_dto_1 = require('./dto/group-budget.dto');
const jwt_auth_guard_1 = require('../../common/guards/jwt-auth.guard');
const current_user_decorator_1 = require('../../common/decorators/current-user.decorator');
let GroupsController = class GroupsController {
  constructor(
    groupsService,
    groupCommentsService,
    recurringTransactionsService,
    groupBudgetsService,
  ) {
    this.groupsService = groupsService;
    this.groupCommentsService = groupCommentsService;
    this.recurringTransactionsService = recurringTransactionsService;
    this.groupBudgetsService = groupBudgetsService;
  }
  create(userId, createDto) {
    return this.groupsService.create(userId, createDto);
  }
  findAll(userId, search, limit, offset, sortByRecent) {
    return this.groupsService.findAllWithMembers(userId, {
      search,
      limit,
      offset,
      sortByRecent: sortByRecent === 'true',
    });
  }
  getUnifiedBalances(userId) {
    return this.groupsService.getUnifiedBalances(userId);
  }
  findOne(id, userId) {
    return this.groupsService.findOne(id, userId);
  }
  update(id, userId, updateDto) {
    return this.groupsService.update(id, userId, updateDto);
  }
  remove(id, userId) {
    return this.groupsService.remove(id, userId);
  }
  getMembers(id, userId) {
    return this.groupsService.getMembers(id, userId);
  }
  addMember(id, userId, addMemberDto) {
    return this.groupsService.addMember(id, userId, addMemberDto);
  }
  removeMember(id, memberId, userId) {
    return this.groupsService.removeMember(id, userId, memberId);
  }
  getTransactions(id, userId) {
    return this.groupsService.getTransactions(id, userId);
  }
  addTransaction(id, userId, createDto) {
    return this.groupsService.addTransaction(id, userId, createDto);
  }
  updateTransaction(id, transactionId, userId, updateDto) {
    return this.groupsService.updateTransaction(id, transactionId, userId, updateDto);
  }
  deleteTransaction(id, transactionId, userId) {
    return this.groupsService.deleteTransaction(id, transactionId, userId);
  }
  getBalances(id, userId) {
    return this.groupsService.getBalances(id, userId);
  }
  getSettlements(id, userId) {
    return this.groupsService.getSettlementSuggestions(id, userId);
  }
  settleUp(id, userId, settleDto) {
    return this.groupsService.settleUp(id, userId, settleDto);
  }
  getComments(id, userId) {
    return this.groupCommentsService.findAll(id, userId);
  }
  createComment(id, userId, createDto) {
    return this.groupCommentsService.create(id, userId, createDto);
  }
  updateComment(commentId, userId, updateDto) {
    return this.groupCommentsService.update(commentId, userId, updateDto);
  }
  deleteComment(commentId, userId) {
    return this.groupCommentsService.remove(commentId, userId);
  }
  getRecurringTransactions(id, userId) {
    return this.recurringTransactionsService.findAll(id, userId);
  }
  createRecurringTransaction(id, userId, createDto) {
    return this.recurringTransactionsService.create(id, userId, createDto);
  }
  updateRecurringTransaction(recurringId, userId, updateDto) {
    return this.recurringTransactionsService.update(recurringId, userId, updateDto);
  }
  deleteRecurringTransaction(recurringId, userId) {
    return this.recurringTransactionsService.remove(recurringId, userId);
  }
  pauseRecurringTransaction(recurringId, userId) {
    return this.recurringTransactionsService.pause(recurringId, userId);
  }
  resumeRecurringTransaction(recurringId, userId) {
    return this.recurringTransactionsService.resume(recurringId, userId);
  }
  getGroupBudgets(id, userId) {
    return this.groupBudgetsService.findAll(id, userId);
  }
  createGroupBudget(id, userId, createDto) {
    return this.groupBudgetsService.create(id, userId, createDto);
  }
  getGroupBudget(budgetId, userId) {
    return this.groupBudgetsService.findOne(budgetId, userId);
  }
  getGroupBudgetProgress(budgetId, userId) {
    return this.groupBudgetsService.getProgress(budgetId, userId);
  }
  updateGroupBudget(budgetId, userId, updateDto) {
    return this.groupBudgetsService.update(budgetId, userId, updateDto);
  }
  deleteGroupBudget(budgetId, userId) {
    return this.groupBudgetsService.remove(budgetId, userId);
  }
};
exports.GroupsController = GroupsController;
__decorate(
  [
    (0, common_1.Post)(),
    (0, swagger_1.ApiOperation)({ summary: 'Create a new group' }),
    (0, swagger_1.ApiResponse)({ status: 201, description: 'LedgerGroup created successfully' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, group_dto_1.CreateGroupDto]),
    __metadata('design:returntype', void 0),
  ],
  GroupsController.prototype,
  'create',
  null,
);
__decorate(
  [
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({ summary: 'Get all groups user is a member of' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Query)('search')),
    __param(2, (0, common_1.Query)('limit')),
    __param(3, (0, common_1.Query)('offset')),
    __param(4, (0, common_1.Query)('sortByRecent')),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String, Number, Number, String]),
    __metadata('design:returntype', void 0),
  ],
  GroupsController.prototype,
  'findAll',
  null,
);
__decorate(
  [
    (0, common_1.Get)('unified-balances'),
    (0, swagger_1.ApiOperation)({
      summary: 'Get unified balances across all groups and lend/borrow',
    }),
    (0, swagger_1.ApiResponse)({
      status: 200,
      description: 'Returns combined balances from groups and lend/borrow',
    }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String]),
    __metadata('design:returntype', void 0),
  ],
  GroupsController.prototype,
  'getUnifiedBalances',
  null,
);
__decorate(
  [
    (0, common_1.Get)(':id'),
    (0, swagger_1.ApiOperation)({ summary: 'Get a group by ID' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String]),
    __metadata('design:returntype', void 0),
  ],
  GroupsController.prototype,
  'findOne',
  null,
);
__decorate(
  [
    (0, common_1.Patch)(':id'),
    (0, swagger_1.ApiOperation)({ summary: 'Update a group (admin only)' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String, group_dto_1.UpdateGroupDto]),
    __metadata('design:returntype', void 0),
  ],
  GroupsController.prototype,
  'update',
  null,
);
__decorate(
  [
    (0, common_1.Delete)(':id'),
    (0, swagger_1.ApiOperation)({ summary: 'Delete a group (admin only)' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String]),
    __metadata('design:returntype', void 0),
  ],
  GroupsController.prototype,
  'remove',
  null,
);
__decorate(
  [
    (0, common_1.Get)(':id/members'),
    (0, swagger_1.ApiOperation)({ summary: 'Get all group members' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String]),
    __metadata('design:returntype', void 0),
  ],
  GroupsController.prototype,
  'getMembers',
  null,
);
__decorate(
  [
    (0, common_1.Post)(':id/members'),
    (0, swagger_1.ApiOperation)({ summary: 'Add a member to the group (admin only)' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String, group_dto_1.AddMemberDto]),
    __metadata('design:returntype', void 0),
  ],
  GroupsController.prototype,
  'addMember',
  null,
);
__decorate(
  [
    (0, common_1.Delete)(':id/members/:memberId'),
    (0, swagger_1.ApiOperation)({ summary: 'Remove a member from the group (admin only)' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('memberId')),
    __param(2, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String, String]),
    __metadata('design:returntype', void 0),
  ],
  GroupsController.prototype,
  'removeMember',
  null,
);
__decorate(
  [
    (0, common_1.Get)(':id/transactions'),
    (0, swagger_1.ApiOperation)({ summary: 'Get all group transactions' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String]),
    __metadata('design:returntype', void 0),
  ],
  GroupsController.prototype,
  'getTransactions',
  null,
);
__decorate(
  [
    (0, common_1.Post)(':id/transactions'),
    (0, swagger_1.ApiOperation)({ summary: 'Add a transaction to the group' }),
    (0, swagger_1.ApiResponse)({ status: 201, description: 'Transaction added successfully' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [
      String,
      String,
      group_transaction_dto_1.CreateGroupTransactionDto,
    ]),
    __metadata('design:returntype', void 0),
  ],
  GroupsController.prototype,
  'addTransaction',
  null,
);
__decorate(
  [
    (0, common_1.Patch)(':id/transactions/:transactionId'),
    (0, swagger_1.ApiOperation)({ summary: 'Update a group transaction' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('transactionId')),
    __param(2, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(3, (0, common_1.Body)()),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [
      String,
      String,
      String,
      group_transaction_dto_1.UpdateGroupTransactionDto,
    ]),
    __metadata('design:returntype', void 0),
  ],
  GroupsController.prototype,
  'updateTransaction',
  null,
);
__decorate(
  [
    (0, common_1.Delete)(':id/transactions/:transactionId'),
    (0, swagger_1.ApiOperation)({ summary: 'Delete a group transaction' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Param)('transactionId')),
    __param(2, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String, String]),
    __metadata('design:returntype', void 0),
  ],
  GroupsController.prototype,
  'deleteTransaction',
  null,
);
__decorate(
  [
    (0, common_1.Get)(':id/balances'),
    (0, swagger_1.ApiOperation)({ summary: 'Get member balances' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns balance for each member' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String]),
    __metadata('design:returntype', void 0),
  ],
  GroupsController.prototype,
  'getBalances',
  null,
);
__decorate(
  [
    (0, common_1.Get)(':id/settlements'),
    (0, swagger_1.ApiOperation)({ summary: 'Get settlement suggestions' }),
    (0, swagger_1.ApiResponse)({
      status: 200,
      description: 'Returns optimal settlement suggestions',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String]),
    __metadata('design:returntype', void 0),
  ],
  GroupsController.prototype,
  'getSettlements',
  null,
);
__decorate(
  [
    (0, common_1.Post)(':id/settle'),
    (0, swagger_1.ApiOperation)({ summary: 'Record a settlement payment' }),
    (0, swagger_1.ApiResponse)({ status: 201, description: 'Settlement recorded successfully' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String, group_transaction_dto_1.SettleUpDto]),
    __metadata('design:returntype', void 0),
  ],
  GroupsController.prototype,
  'settleUp',
  null,
);
__decorate(
  [
    (0, common_1.Get)(':id/comments'),
    (0, swagger_1.ApiOperation)({ summary: 'Get all comments in a group' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String]),
    __metadata('design:returntype', void 0),
  ],
  GroupsController.prototype,
  'getComments',
  null,
);
__decorate(
  [
    (0, common_1.Post)(':id/comments'),
    (0, swagger_1.ApiOperation)({ summary: 'Add a comment to the group' }),
    (0, swagger_1.ApiResponse)({ status: 201, description: 'Comment created successfully' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String, group_comment_dto_1.CreateGroupCommentDto]),
    __metadata('design:returntype', void 0),
  ],
  GroupsController.prototype,
  'createComment',
  null,
);
__decorate(
  [
    (0, common_1.Patch)('comments/:commentId'),
    (0, swagger_1.ApiOperation)({ summary: 'Update a comment' }),
    __param(0, (0, common_1.Param)('commentId')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String, group_comment_dto_1.UpdateGroupCommentDto]),
    __metadata('design:returntype', void 0),
  ],
  GroupsController.prototype,
  'updateComment',
  null,
);
__decorate(
  [
    (0, common_1.Delete)('comments/:commentId'),
    (0, swagger_1.ApiOperation)({ summary: 'Delete a comment' }),
    __param(0, (0, common_1.Param)('commentId')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String]),
    __metadata('design:returntype', void 0),
  ],
  GroupsController.prototype,
  'deleteComment',
  null,
);
__decorate(
  [
    (0, common_1.Get)(':id/recurring'),
    (0, swagger_1.ApiOperation)({ summary: 'Get all recurring transactions for a group' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String]),
    __metadata('design:returntype', void 0),
  ],
  GroupsController.prototype,
  'getRecurringTransactions',
  null,
);
__decorate(
  [
    (0, common_1.Post)(':id/recurring'),
    (0, swagger_1.ApiOperation)({ summary: 'Create a recurring transaction' }),
    (0, swagger_1.ApiResponse)({
      status: 201,
      description: 'Recurring transaction created successfully',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [
      String,
      String,
      recurring_group_transaction_dto_1.CreateRecurringGroupTransactionDto,
    ]),
    __metadata('design:returntype', void 0),
  ],
  GroupsController.prototype,
  'createRecurringTransaction',
  null,
);
__decorate(
  [
    (0, common_1.Patch)('recurring/:recurringId'),
    (0, swagger_1.ApiOperation)({ summary: 'Update a recurring transaction' }),
    __param(0, (0, common_1.Param)('recurringId')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [
      String,
      String,
      recurring_group_transaction_dto_1.UpdateRecurringGroupTransactionDto,
    ]),
    __metadata('design:returntype', void 0),
  ],
  GroupsController.prototype,
  'updateRecurringTransaction',
  null,
);
__decorate(
  [
    (0, common_1.Delete)('recurring/:recurringId'),
    (0, swagger_1.ApiOperation)({ summary: 'Delete a recurring transaction' }),
    __param(0, (0, common_1.Param)('recurringId')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String]),
    __metadata('design:returntype', void 0),
  ],
  GroupsController.prototype,
  'deleteRecurringTransaction',
  null,
);
__decorate(
  [
    (0, common_1.Post)('recurring/:recurringId/pause'),
    (0, swagger_1.ApiOperation)({ summary: 'Pause a recurring transaction' }),
    __param(0, (0, common_1.Param)('recurringId')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String]),
    __metadata('design:returntype', void 0),
  ],
  GroupsController.prototype,
  'pauseRecurringTransaction',
  null,
);
__decorate(
  [
    (0, common_1.Post)('recurring/:recurringId/resume'),
    (0, swagger_1.ApiOperation)({ summary: 'Resume a paused recurring transaction' }),
    __param(0, (0, common_1.Param)('recurringId')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String]),
    __metadata('design:returntype', void 0),
  ],
  GroupsController.prototype,
  'resumeRecurringTransaction',
  null,
);
__decorate(
  [
    (0, common_1.Get)(':id/budgets'),
    (0, swagger_1.ApiOperation)({ summary: 'Get all budgets for a group' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String]),
    __metadata('design:returntype', void 0),
  ],
  GroupsController.prototype,
  'getGroupBudgets',
  null,
);
__decorate(
  [
    (0, common_1.Post)(':id/budgets'),
    (0, swagger_1.ApiOperation)({ summary: 'Create a group budget' }),
    (0, swagger_1.ApiResponse)({ status: 201, description: 'Budget created successfully' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String, group_budget_dto_1.CreateGroupBudgetDto]),
    __metadata('design:returntype', void 0),
  ],
  GroupsController.prototype,
  'createGroupBudget',
  null,
);
__decorate(
  [
    (0, common_1.Get)('budgets/:budgetId'),
    (0, swagger_1.ApiOperation)({ summary: 'Get a specific group budget' }),
    __param(0, (0, common_1.Param)('budgetId')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String]),
    __metadata('design:returntype', void 0),
  ],
  GroupsController.prototype,
  'getGroupBudget',
  null,
);
__decorate(
  [
    (0, common_1.Get)('budgets/:budgetId/progress'),
    (0, swagger_1.ApiOperation)({ summary: 'Get budget progress and status' }),
    __param(0, (0, common_1.Param)('budgetId')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String]),
    __metadata('design:returntype', void 0),
  ],
  GroupsController.prototype,
  'getGroupBudgetProgress',
  null,
);
__decorate(
  [
    (0, common_1.Patch)('budgets/:budgetId'),
    (0, swagger_1.ApiOperation)({ summary: 'Update a group budget' }),
    __param(0, (0, common_1.Param)('budgetId')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String, group_budget_dto_1.UpdateGroupBudgetDto]),
    __metadata('design:returntype', void 0),
  ],
  GroupsController.prototype,
  'updateGroupBudget',
  null,
);
__decorate(
  [
    (0, common_1.Delete)('budgets/:budgetId'),
    (0, swagger_1.ApiOperation)({ summary: 'Delete a group budget' }),
    __param(0, (0, common_1.Param)('budgetId')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata('design:type', Function),
    __metadata('design:paramtypes', [String, String]),
    __metadata('design:returntype', void 0),
  ],
  GroupsController.prototype,
  'deleteGroupBudget',
  null,
);
exports.GroupsController = GroupsController = __decorate(
  [
    (0, swagger_1.ApiTags)('Groups'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Controller)('groups'),
    __metadata('design:paramtypes', [
      groups_service_1.GroupsService,
      group_comments_service_1.GroupCommentsService,
      recurring_group_transactions_service_1.RecurringGroupTransactionsService,
      group_budgets_service_1.GroupBudgetsService,
    ]),
  ],
  GroupsController,
);
