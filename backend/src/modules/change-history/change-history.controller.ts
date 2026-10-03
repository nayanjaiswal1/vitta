import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { BlockDemo } from '@common/decorators/block-demo.decorator';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { ChangeHistoryService } from './change-history.service';

@ApiTags('Change History')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('change-history')
export class ChangeHistoryController {
  constructor(private readonly changeHistoryService: ChangeHistoryService) {}

  @Get()
  @ApiOperation({ summary: 'Recent batch changes (newest first), optionally for one source' })
  list(
    @CurrentUser('id') userId: string,
    @Query('source') source?: string,
    @Query('offset') offset?: string,
  ) {
    return this.changeHistoryService.list(userId, source, Math.max(Number(offset) || 0, 0));
  }

  @Post(':id/revert')
  @BlockDemo()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Go back to the state before this change (also undoes newer ones)' })
  revert(@CurrentUser('id') userId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.changeHistoryService.revert(userId, id);
  }
}
