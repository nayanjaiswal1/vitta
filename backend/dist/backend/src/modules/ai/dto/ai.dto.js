"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GenerateBudgetDto = exports.SmartSuggestionsDto = exports.BulkEditPromptDto = exports.NaturalLanguageQueryDto = exports.GenerateInsightsDto = exports.DetectDuplicatesDto = exports.ParseReceiptDto = exports.AutoCategorizeDto = exports.CATEGORY_ICON_VOCABULARY = exports.AI_ICON_KEYS = void 0;
const class_validator_1 = require("class-validator");
const swagger_1 = require("@nestjs/swagger");
exports.AI_ICON_KEYS = [
    'shopping',
    'home',
    'transport',
    'food',
    'coffee',
    'phone',
    'health',
    'work',
    'gift',
    'utilities',
    'salary',
    'groceries',
    'travel',
    'entertainment',
    'fuel',
    'pharmacy',
    'education',
    'subscription',
    'rent',
    'insurance',
    'misc',
];
exports.CATEGORY_ICON_VOCABULARY = [
    'Wallet',
    'Briefcase',
    'Building2',
    'TrendingUp',
    'Gift',
    'Banknote',
    'Utensils',
    'ShoppingCart',
    'UtensilsCrossed',
    'Coffee',
    'Pizza',
    'Car',
    'Fuel',
    'Bus',
    'CarTaxiFront',
    'Wrench',
    'ShoppingBag',
    'Shirt',
    'Laptop',
    'Home',
    'Film',
    'Clapperboard',
    'Gamepad2',
    'Trophy',
    'Palette',
    'HeartPulse',
    'Stethoscope',
    'Pill',
    'ShieldPlus',
    'Dumbbell',
    'Receipt',
    'Zap',
    'Droplets',
    'Wifi',
    'Smartphone',
    'Key',
    'Landmark',
    'Hammer',
    'FileText',
    'GraduationCap',
    'School',
    'BookOpen',
    'MonitorPlay',
    'Pencil',
    'Sparkles',
    'Scissors',
    'Flower2',
    'SprayCan',
    'Plane',
    'PlaneTakeoff',
    'Hotel',
    'Ticket',
    'Shield',
    'Percent',
    'PiggyBank',
    'CreditCard',
    'Heart',
    'MoreHorizontal',
];
class AutoCategorizeDto {
}
exports.AutoCategorizeDto = AutoCategorizeDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Starbucks Coffee Purchase' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], AutoCategorizeDto.prototype, "description", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 12.5 }),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], AutoCategorizeDto.prototype, "amount", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'Starbucks Seattle' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], AutoCategorizeDto.prototype, "merchantName", void 0);
class ParseReceiptDto {
}
exports.ParseReceiptDto = ParseReceiptDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Receipt text content or base64 image...' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ParseReceiptDto.prototype, "receiptData", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'text', enum: ['text', 'image'] }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ParseReceiptDto.prototype, "dataType", void 0);
class DetectDuplicatesDto {
}
exports.DetectDuplicatesDto = DetectDuplicatesDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 60, description: 'Minimum confidence threshold (0-100)' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], DetectDuplicatesDto.prototype, "threshold", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 3, description: 'Time window in days' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], DetectDuplicatesDto.prototype, "timeWindow", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: true, description: 'Include category matching' }),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", Boolean)
], DetectDuplicatesDto.prototype, "includeCategories", void 0);
class GenerateInsightsDto {
}
exports.GenerateInsightsDto = GenerateInsightsDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '2025-01-01' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], GenerateInsightsDto.prototype, "startDate", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '2025-01-31' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], GenerateInsightsDto.prototype, "endDate", void 0);
class NaturalLanguageQueryDto {
}
exports.NaturalLanguageQueryDto = NaturalLanguageQueryDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'How much did I spend on food this month?' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], NaturalLanguageQueryDto.prototype, "query", void 0);
class BulkEditPromptDto {
}
exports.BulkEditPromptDto = BulkEditPromptDto;
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'The AI bulk-edit prompt built by the client (transactions table + task)',
    }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(200_000),
    __metadata("design:type", String)
], BulkEditPromptDto.prototype, "prompt", void 0);
class SmartSuggestionsDto {
}
exports.SmartSuggestionsDto = SmartSuggestionsDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 3 }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], SmartSuggestionsDto.prototype, "limit", void 0);
class GenerateBudgetDto {
}
exports.GenerateBudgetDto = GenerateBudgetDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 5000, description: 'Monthly income' }),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], GenerateBudgetDto.prototype, "monthlyIncome", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 1000, description: 'Monthly savings goal' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], GenerateBudgetDto.prototype, "savingsGoal", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 500, description: 'Monthly debt payments' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], GenerateBudgetDto.prototype, "debtPayments", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        example: ['Rent: $1200', 'Car Payment: $350'],
        description: 'List of regular monthly expenses',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.IsString)({ each: true }),
    __metadata("design:type", Array)
], GenerateBudgetDto.prototype, "regularExpenses", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        example: 'I have a family of 4 and want to save for a vacation',
        description: 'Additional context about financial situation',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], GenerateBudgetDto.prototype, "additionalContext", void 0);
