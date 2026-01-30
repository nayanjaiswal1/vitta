import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserSettings } from '@database/entities/user-settings.entity';
import { UserSettingsService } from './user-settings.service';
import { SettingsController } from './settings.controller';

@Module({
  imports: [TypeOrmModule.forFeature([UserSettings])],
  controllers: [SettingsController],
  providers: [UserSettingsService],
  exports: [UserSettingsService],
})
export class SettingsModule {}
