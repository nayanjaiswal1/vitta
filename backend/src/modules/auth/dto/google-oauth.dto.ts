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
    example: 'eyJ0aW1lc3RhbXAiOjE3M...',
  })
  @IsString()
  @IsOptional()
  state?: string;

  @ApiPropertyOptional({
    description: 'Redirect URI used in the OAuth request (required for mobile)',
    example: 'fms://auth/callback/google',
  })
  @IsString()
  @IsOptional()
  redirectUri?: string;
}
