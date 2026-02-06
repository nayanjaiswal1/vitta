import { IsEnum, IsBoolean, IsArray, IsOptional, IsDate, IsObject, IsUUID } from 'class-validator';
import { Type } from 'class-transformer';
import { PrivacyRuleType, MaskingOptions } from '../entities/transaction-privacy-rule.entity';

export class CreatePrivacyRuleDto {
  @IsUUID()
  transactionId: string;

  @IsEnum(PrivacyRuleType)
  type: PrivacyRuleType;

  @IsArray()
  @IsUUID('4', { each: true })
  hiddenFrom: string[];

  @IsOptional()
  @IsBoolean()
  hideDetails?: boolean;

  @IsOptional()
  @IsObject()
  maskingOptions?: MaskingOptions;

  @IsOptional()
  @IsDate()
  @Type(() => Date)
  expiresAt?: Date;
}
