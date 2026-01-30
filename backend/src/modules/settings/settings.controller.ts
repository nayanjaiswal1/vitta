import { Controller, Get, Patch, Post, Body, UseGuards, Request, Logger } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { UserSettingsService } from './user-settings.service';
import { UpdateSettingsDto } from './dto/settings.dto';

@ApiTags('Settings')
@Controller('settings')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class SettingsController {
  private readonly logger = new Logger(SettingsController.name);

  constructor(private readonly settingsService: UserSettingsService) {}

  @Get()
  @ApiOperation({ summary: 'Get user settings' })
  @ApiResponse({ status: 200, description: 'Returns user settings' })
  async getSettings(@Request() req) {
    return this.settingsService.getSettings(req.user.userId);
  }

  @Patch()
  @ApiOperation({ summary: 'Update user settings' })
  @ApiResponse({ status: 200, description: 'Settings updated successfully' })
  async updateSettings(@Request() req, @Body() dto: UpdateSettingsDto) {
    return this.settingsService.updateSettings(req.user.userId, dto);
  }

  @Post('gmail/enable')
  @ApiOperation({ summary: 'Enable Gmail integration' })
  @ApiResponse({ status: 200, description: 'Gmail integration enabled' })
  async enableGmailIntegration(@Request() req) {
    return this.settingsService.enableGmailIntegration(req.user.userId);
  }

  @Post('gmail/disable')
  @ApiOperation({ summary: 'Disable Gmail integration' })
  @ApiResponse({ status: 200, description: 'Gmail integration disabled' })
  async disableGmailIntegration(@Request() req) {
    return this.settingsService.disableGmailIntegration(req.user.userId);
  }
}
