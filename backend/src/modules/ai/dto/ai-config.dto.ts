import {
  IsIn,
  IsString,
  IsOptional,
  IsBoolean,
  IsNumber,
  ValidateNested,
  Max,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { AIProvider } from '@database/entities';

/** The providers `AiProviderService` can call. */
const SUPPORTED_PROVIDERS = [AIProvider.NONE, AIProvider.OLLAMA, AIProvider.OPENAI];

export class ModelParametersDto {
  @IsOptional()
  @IsNumber()
  @Min(0)
  temperature?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  maxTokens?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  topP?: number;

  @IsOptional()
  @IsNumber()
  frequencyPenalty?: number;

  @IsOptional()
  @IsNumber()
  presencePenalty?: number;

  @IsOptional()
  @IsString()
  systemPrompt?: string;
}

export class FeaturesDto {
  @IsOptional()
  @IsBoolean()
  emailParsing?: boolean;
}

export class UpdateAiConfigDto {
  @IsOptional()
  @IsIn(SUPPORTED_PROVIDERS)
  provider?: AIProvider;

  @IsOptional()
  @IsString()
  model?: string;

  @IsOptional()
  @IsString()
  apiKey?: string;

  @IsOptional()
  @IsNumber()
  @Min(1000)
  @Max(120000)
  timeout?: number;

  @IsOptional()
  @ValidateNested()
  @Type(() => ModelParametersDto)
  modelParameters?: ModelParametersDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => FeaturesDto)
  features?: FeaturesDto;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
