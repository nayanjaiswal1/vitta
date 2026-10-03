import {
  IsArray,
  IsBoolean,
  IsIn,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export const WIDGET_SIZES = ['small', 'medium', 'large', 'full-width'] as const;
export type WidgetSize = (typeof WIDGET_SIZES)[number];

export type WidgetConfig = {
  id: string;
  type: string;
  position: number;
  size: WidgetSize;
  visible: boolean;
  config?: Record<string, unknown>;
};

class WidgetConfigDto implements WidgetConfig {
  @IsString()
  id: string;

  @IsString()
  type: string;

  @IsNumber()
  position: number;

  @IsIn(WIDGET_SIZES)
  size: WidgetSize;

  @IsBoolean()
  visible: boolean;

  @IsOptional()
  @IsObject()
  config?: Record<string, unknown>;
}

export class UpdateDashboardPreferencesDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WidgetConfigDto)
  widgets: WidgetConfig[];

  @IsOptional()
  @IsNumber()
  gridColumns?: number;
}
