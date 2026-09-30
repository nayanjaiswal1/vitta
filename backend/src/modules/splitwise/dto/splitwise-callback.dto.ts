import { IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SplitwiseCallbackDto {
  @ApiProperty({ description: 'Authorization code returned by Splitwise' })
  @IsString()
  code!: string;

  @ApiProperty({ description: 'Signed state returned by Splitwise, from GET /splitwise/connect' })
  @IsString()
  state!: string;
}
