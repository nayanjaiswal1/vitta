import { IsEmail, IsString, IsNotEmpty, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class Login2FADto {
  @ApiProperty({ example: 'john@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'StrongPass123!' })
  @IsString()
  password: string;

  @ApiProperty({
    example: '123456',
    description: '6-digit TOTP code, or an 8-character backup code',
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^\s*(\d{6}|[0-9a-f]{8})\s*$/i, {
    message: 'Enter a 6-digit code or an 8-character backup code',
  })
  twoFactorCode: string;
}
