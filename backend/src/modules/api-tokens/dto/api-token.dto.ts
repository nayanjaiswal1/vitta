import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsArray,
  IsOptional,
  IsEnum,
  IsBoolean,
  IsDateString,
  MinLength,
  ArrayMinSize,
  ArrayMaxSize,
  IsUUID,
} from 'class-validator';
import { ApiTokenScope } from '@database/entities';

// backward-compat alias
export { ApiTokenScope as TokenScope };

export class CreateApiTokenDto {
  @ApiProperty({ description: 'Name for the API token', example: 'My AI Agent Token' })
  @IsString()
  @MinLength(1)
  name: string;

  @ApiProperty({
    description: 'Scopes for the token',
    enum: ApiTokenScope,
    isArray: true,
    example: [ApiTokenScope.READ, ApiTokenScope.WRITE],
  })
  @IsArray()
  @IsEnum(ApiTokenScope, { each: true })
  scopes: ApiTokenScope[];

  @ApiPropertyOptional({
    description: 'Token expiration date',
    example: '2025-12-31T23:59:59Z',
  })
  @IsOptional()
  @IsDateString()
  expiresAt?: string;
}

export class UpdateApiTokenDto {
  @ApiPropertyOptional({ description: 'Updated name for the token' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({
    description: 'Updated scopes',
    enum: ApiTokenScope,
    isArray: true,
  })
  @IsOptional()
  @IsArray()
  @IsEnum(ApiTokenScope, { each: true })
  scopes?: ApiTokenScope[];

  @ApiPropertyOptional({ description: 'Updated expiration date' })
  @IsOptional()
  @IsDateString()
  expiresAt?: string;

  @ApiPropertyOptional({ description: 'Whether the token is active (false = revoke)' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ApiTokenResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiPropertyOptional({ description: 'Raw token value - only shown on creation' })
  token?: string;

  @ApiProperty()
  tokenPrefix: string;

  @ApiProperty({ enum: ApiTokenScope, isArray: true })
  scopes: ApiTokenScope[];

  @ApiProperty()
  expiresAt: Date | null;

  @ApiProperty({ description: 'Active when revokedAt is null' })
  isActive: boolean;

  @ApiProperty()
  lastUsedAt: Date | null;

  @ApiProperty()
  createdAt: Date;
}

export class ApiTokenListResponseDto {
  @ApiProperty({ type: [ApiTokenResponseDto] })
  tokens: ApiTokenResponseDto[];

  @ApiProperty()
  total: number;
}

export class BulkDeleteApiTokensDto {
  @ApiProperty({ description: 'Ids of the tokens to delete', type: [String] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @IsUUID('all', { each: true })
  ids: string[];
}
