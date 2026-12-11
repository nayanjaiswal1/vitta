import { IsString, IsOptional, IsNumber, IsArray, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * The lucide-react icon component names actually used for `Category.icon` (see
 * `backend/src/database/seeds/default-categories.seed.ts`). Distinct from AI_ICON_KEYS above,
 * which is a smaller semantic vocabulary for transaction display icons. Used to constrain the
 * AI category-recalibration icon suggestions to real, renderable icon names.
 */
export const CATEGORY_ICON_VOCABULARY = [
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
  'HandHeart',
  'MoreHorizontal',
] as const;

/**
 * Icons the AI may give a purchased item (transaction line item): the category icons plus
 * common products. All exist in the frontend's lucide-react, so any of them renders.
 */
export const ITEM_ICON_VOCABULARY = [
  ...CATEGORY_ICON_VOCABULARY,
  'Milk',
  'Egg',
  'Apple',
  'Cherry',
  'Grape',
  'Citrus',
  'Carrot',
  'Salad',
  'Wheat',
  'Leaf',
  'Beef',
  'Drumstick',
  'Fish',
  'Croissant',
  'Sandwich',
  'Soup',
  'Cookie',
  'Candy',
  'CupSoda',
  'Wine',
  'Beer',
  'Baby',
  'Dog',
  'Cat',
  'Bath',
  'ShowerHead',
  'Droplet',
  'Brush',
  'Lightbulb',
  'Battery',
  'Plug',
  'Cable',
  'Flame',
  'Headphones',
  'Watch',
  'Glasses',
  'Footprints',
  'Gem',
  'Tv',
  'Printer',
  'Bike',
  'Sofa',
  'Bed',
  'Lamp',
  'Book',
  'Package',
] as const;

export class AutoCategorizeDto {
  @ApiProperty({ example: 'Starbucks Coffee Purchase' })
  @IsString()
  description: string;

  @ApiProperty({ example: 12.5 })
  @IsNumber()
  amount: number;

  @ApiPropertyOptional({ example: 'Starbucks Seattle' })
  @IsOptional()
  @IsString()
  merchantName?: string;
}

export class ParseReceiptDto {
  @ApiProperty({ example: 'Receipt text content or base64 image...' })
  @IsString()
  receiptData: string;

  @ApiPropertyOptional({ example: 'text', enum: ['text', 'image'] })
  @IsOptional()
  @IsString()
  dataType?: 'text' | 'image';
}

export class DetectDuplicatesDto {
  @ApiPropertyOptional({ example: 60, description: 'Minimum confidence threshold (0-100)' })
  @IsOptional()
  @IsNumber()
  threshold?: number;

  @ApiPropertyOptional({ example: 3, description: 'Time window in days' })
  @IsOptional()
  @IsNumber()
  timeWindow?: number;

  @ApiPropertyOptional({ example: true, description: 'Include category matching' })
  @IsOptional()
  includeCategories?: boolean;
}

export class GenerateInsightsDto {
  @ApiPropertyOptional({ example: '2025-01-01' })
  @IsOptional()
  @IsString()
  startDate?: string;

  @ApiPropertyOptional({ example: '2025-01-31' })
  @IsOptional()
  @IsString()
  endDate?: string;
}

export class NaturalLanguageQueryDto {
  @ApiProperty({ example: 'How much did I spend on food this month?' })
  @IsString()
  query: string;
}

export class BulkEditPromptDto {
  @ApiProperty({
    description: 'The AI bulk-edit prompt built by the client (transactions table + task)',
  })
  @IsString()
  @MaxLength(200_000)
  prompt: string;
}

export class SmartSuggestionsDto {
  @ApiPropertyOptional({ example: 3 })
  @IsOptional()
  @IsNumber()
  limit?: number;
}

export class GenerateBudgetDto {
  @ApiProperty({ example: 5000, description: 'Monthly income' })
  @IsNumber()
  monthlyIncome: number;

  @ApiPropertyOptional({ example: 1000, description: 'Monthly savings goal' })
  @IsOptional()
  @IsNumber()
  savingsGoal?: number;

  @ApiPropertyOptional({ example: 500, description: 'Monthly debt payments' })
  @IsOptional()
  @IsNumber()
  debtPayments?: number;

  @ApiPropertyOptional({
    example: ['Rent: $1200', 'Car Payment: $350'],
    description: 'List of regular monthly expenses',
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  regularExpenses?: string[];

  @ApiPropertyOptional({
    example: 'I have a family of 4 and want to save for a vacation',
    description: 'Additional context about financial situation',
  })
  @IsOptional()
  @IsString()
  additionalContext?: string;
}
