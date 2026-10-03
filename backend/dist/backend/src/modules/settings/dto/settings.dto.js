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
exports.ParsingPreferencesDto = exports.UpdateSettingsDto = void 0;
const class_validator_1 = require('class-validator');
const swagger_1 = require('@nestjs/swagger');
const DAY = /^\d{4}-\d{2}-\d{2}$/;
class UpdateSettingsDto {}
exports.UpdateSettingsDto = UpdateSettingsDto;
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata('design:type', String),
  ],
  UpdateSettingsDto.prototype,
  'locale',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata('design:type', String),
  ],
  UpdateSettingsDto.prototype,
  'timezone',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Matches)(/^[A-Z]{3}$/, {
      message: 'currency must be an ISO 4217 code like INR',
    }),
    __metadata('design:type', String),
  ],
  UpdateSettingsDto.prototype,
  'currency',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata('design:type', String),
  ],
  UpdateSettingsDto.prototype,
  'theme',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata('design:type', Boolean),
  ],
  UpdateSettingsDto.prototype,
  'analyticsEnabled',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ description: 'Enable or disable Gmail integration' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata('design:type', Boolean),
  ],
  UpdateSettingsDto.prototype,
  'gmailIntegrationEnabled',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ description: 'Start date for email sync (YYYY-MM-DD)' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata('design:type', Date),
  ],
  UpdateSettingsDto.prototype,
  'emailStartDate',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ description: 'End date for email sync (YYYY-MM-DD)' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata('design:type', Date),
  ],
  UpdateSettingsDto.prototype,
  'emailEndDate',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description: 'List of sender emails to track',
      type: [String],
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.IsString)({ each: true }),
    __metadata('design:type', Array),
  ],
  UpdateSettingsDto.prototype,
  'trackedSenderEmails',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description: 'Automatically create transactions from emails',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata('design:type', Boolean),
  ],
  UpdateSettingsDto.prototype,
  'autoCreateTransactions',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description: 'Send notifications for new transactions from emails',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata('design:type', Boolean),
  ],
  UpdateSettingsDto.prototype,
  'notifyOnNewTransactions',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ description: 'Parsing preferences' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsObject)(),
    __metadata('design:type', Object),
  ],
  UpdateSettingsDto.prototype,
  'parsingPreferences',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ description: 'Saved monthly income for budget tools' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    __metadata('design:type', Number),
  ],
  UpdateSettingsDto.prototype,
  'monthlyIncome',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description: 'Saved recurring/fixed monthly expenses for budget tools',
      type: [String],
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.IsString)({ each: true }),
    __metadata('design:type', Array),
  ],
  UpdateSettingsDto.prototype,
  'fixedExpenses',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description: 'Transactions page: hide transactions smaller than this amount (0 = show all)',
      minimum: 0,
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    __metadata('design:type', Number),
  ],
  UpdateSettingsDto.prototype,
  'hideAmountsBelow',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description: 'Tracking starts here (YYYY-MM-DD): older rows are skipped/refused; null clears',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Matches)(DAY, { message: 'trackingStartDate must be YYYY-MM-DD' }),
    __metadata('design:type', String),
  ],
  UpdateSettingsDto.prototype,
  'trackingStartDate',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description: 'Transactions up to and including this day (YYYY-MM-DD) are locked; null clears',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Matches)(DAY, { message: 'lockedUntil must be YYYY-MM-DD' }),
    __metadata('design:type', String),
  ],
  UpdateSettingsDto.prototype,
  'lockedUntil',
  void 0,
);
class ParsingPreferencesDto {}
exports.ParsingPreferencesDto = ParsingPreferencesDto;
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description: 'Minimum confidence score (0-1)',
      minimum: 0,
      maximum: 1,
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    (0, class_validator_1.Max)(1),
    __metadata('design:type', Number),
  ],
  ParsingPreferencesDto.prototype,
  'minConfidenceScore',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ description: 'Skip duplicate transactions' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata('design:type', Boolean),
  ],
  ParsingPreferencesDto.prototype,
  'skipDuplicates',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ description: 'Default account ID for transactions' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata('design:type', String),
  ],
  ParsingPreferencesDto.prototype,
  'defaultAccountId',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ description: 'Email-to-category mapping' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsObject)(),
    __metadata('design:type', Object),
  ],
  ParsingPreferencesDto.prototype,
  'categories',
  void 0,
);
