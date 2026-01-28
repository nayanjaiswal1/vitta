import { IsString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class GoogleOAuthDto {
  @ApiProperty({
    description: 'Authorization code from Google OAuth',
    example: '4/0AfJohXk...',
  })
  @IsString()
  @IsNotEmpty({ message: 'Authorization code is required' })
  code: string;
}
