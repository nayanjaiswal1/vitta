import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsArray,
  IsOptional,
  IsEnum,
  IsBoolean,
  IsDateString,
  MinLength,
} from 'class-validator';
import { TokenScope } from '@database/entities/api-token.entity';

export class CreateApiTokenDto {
  @ApiProperty({ description: 'Name for the API token', example: 'My AI Agent Token' })
  @IsString()
  @MinLength(1)
  name: string;

  @ApiProperty({
    description: 'Scopes for the token',
    enum: TokenScope,
    isArray: true,
    example: [TokenScope.READ, TokenScope.WRITE],
  })
  @IsArray()
  @IsEnum(TokenScope, { each: true })
  scopes: TokenScope[];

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
    enum: TokenScope,
    isArray: true,
  })
  @IsOptional()
  @IsArray()
  @IsEnum(TokenScope, { each: true })
  scopes?: TokenScope[];

  @ApiPropertyOptional({ description: 'Updated expiration date' })
  @IsOptional()
  @IsDateString()
  expiresAt?: string;

  @ApiPropertyOptional({ description: 'Whether the token is active' })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ApiTokenResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  token: string;

  @ApiProperty({ enum: TokenScope, isArray: true })
  scopes: TokenScope[];

  @ApiProperty()
  expiresAt: Date | null;

  @ApiProperty()
  isActive: boolean;

  @ApiProperty()
  lastUsedAt: string | null;

  @ApiProperty()
  createdAt: Date;
}

export class ApiTokenListResponseDto {
  @ApiProperty({ type: [ApiTokenResponseDto] })
  tokens: ApiTokenResponseDto[];

  @ApiProperty()
  total: number;
}
