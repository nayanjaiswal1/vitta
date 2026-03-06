import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsPhoneNumber, IsNotEmpty, IsOptional, MinLength } from 'class-validator';

export class SendPhoneVerificationDto {
  @ApiProperty({ example: '+1234567890', description: 'Phone number in E.164 format' })
  @IsPhoneNumber()
  @IsNotEmpty()
  phone: string;
}

export class VerifyPhoneCodeDto {
  @ApiProperty({ example: '+1234567890', description: 'Phone number in E.164 format' })
  @IsPhoneNumber()
  @IsNotEmpty()
  phone: string;

  @ApiProperty({ example: '123456', description: '6-digit verification code' })
  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  code: string;
}

export class PhoneLoginDto {
  @ApiProperty({ example: '+1234567890', description: 'Phone number in E.164 format' })
  @IsPhoneNumber()
  @IsNotEmpty()
  phone: string;

  @ApiProperty({ example: '123456', description: '6-digit verification code' })
  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  code: string;
}

export class PhoneRegisterDto {
  @ApiProperty({ example: '+1234567890', description: 'Phone number in E.164 format' })
  @IsPhoneNumber()
  @IsNotEmpty()
  phone: string;

  @ApiProperty({ example: '123456', description: '6-digit verification code' })
  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  code: string;

  @ApiProperty({ example: 'John', description: 'First name' })
  @IsString()
  @IsNotEmpty()
  firstName: string;

  @ApiProperty({ example: 'Doe', description: 'Last name' })
  @IsString()
  @IsNotEmpty()
  lastName: string;
}

export class VerifyPhoneSetupDto {
  @ApiProperty({ example: '123456', description: '6-digit verification code sent to phone' })
  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  code: string;
}
