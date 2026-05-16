import { IsArray, IsOptional, ValidateNested, IsString, IsNumber, IsObject } from 'class-validator';
import { Type } from 'class-transformer';

export type WidgetConfig = {
  id: string;
  kind: string;
  position: number;
  config?: Record<string, unknown>;
};

class WidgetConfigDto implements WidgetConfig {
  @IsString()
  id: string;

  @IsString()
  kind: string;

  @IsNumber()
  position: number;

  @IsOptional()
  @IsObject()
  config?: Record<string, unknown>;
}

export class UpdateDashboardPreferencesDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WidgetConfigDto)
  widgets: WidgetConfig[];
}
