import { IsString, IsNotEmpty, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class GoogleOAuthDto {
  @ApiProperty({
    description: 'Authorization code from Google OAuth',
    example: '4/0AfJohXk...',
  })
  @IsString()
  @IsNotEmpty({ message: 'Authorization code is required' })
  code: string;

  @ApiPropertyOptional({
    description: 'State parameter from OAuth for CSRF validation',
    example: 'eyJ0aW1lc3RhbXAiOjE3MD...',
  })
  @IsString()
  @IsOptional()
  state?: string;
}
