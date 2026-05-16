import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserSetting } from '@database/entities';
import { UserSettingsService } from './user-settings.service';
import { SettingsController } from './settings.controller';

@Module({
  imports: [TypeOrmModule.forFeature([UserSetting])],
  controllers: [SettingsController],
  providers: [UserSettingsService],
  exports: [UserSettingsService],
})
export class SettingsModule {}
