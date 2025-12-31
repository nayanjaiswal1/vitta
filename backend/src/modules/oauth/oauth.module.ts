import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OAuthController } from './oauth.controller';
import { OAuthService } from './oauth.service';
import { OAuthConnection } from '@database/entities/oauth-connection.entity';
import { User } from '@database/entities/user.entity';

@Module({
  imports: [TypeOrmModule.forFeature([OAuthConnection, User])],
  controllers: [OAuthController],
  providers: [OAuthService],
  exports: [OAuthService],
})
export class OAuthModule {}
