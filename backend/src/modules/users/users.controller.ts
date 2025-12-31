import { Controller, Get, Query, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { UsersService } from './users.service';

@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  /**
   * GET /users/me
   * Get current user profile
   */
  @Get('me')
  async getCurrentUser(@Request() req: any) {
    const userId = req.user?.id || req.user?.userId;
    return this.usersService.findById(userId);
  }

  /**
   * GET /users/search
   * Search for users by email, name, or username
   */
  @Get('search')
  @ApiQuery({ name: 'query', required: true, description: 'Search query' })
  @ApiQuery({ name: 'limit', required: false, description: 'Max results', type: Number })
  async searchUsers(
    @Query('query') query: string,
    @Query('limit') limit?: number,
  ) {
    if (!query || query.length < 2) {
      return [];
    }

    return this.usersService.searchUsers(query, limit || 10);
  }

  /**
   * GET /users/:id
   * Get user by ID (for mentions, etc.)
   */
  @Get(':id')
  async getUserById(@Request() req: any, @Query('id') id: string) {
    return this.usersService.findById(id);
  }
}
