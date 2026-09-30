import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SplitwiseConnectKeyDto {
  @ApiProperty({ description: 'Personal Splitwise API key, used directly as the bearer token' })
  @IsString()
  @IsNotEmpty()
  apiKey!: string;
}
