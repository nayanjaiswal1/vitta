import { Module, DynamicModule, Provider, Global, Logger } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationsService } from './notifications.service';
import { RemindersService } from './reminders.service';
import { NotificationsController } from './notifications.controller';
import { RemindersController } from './reminders.controller';
import { NotificationsGateway } from './notifications.gateway';
import { Notification, Reminder } from '@database/entities';

@Global()
@Module({})
export class NotificationsModule {
  private static readonly logger = new Logger(NotificationsModule.name);

  static forRoot(): DynamicModule {
    const isWebSocketEnabled = process.env.ENABLE_WEBSOCKET === 'true';

    const providers: Provider[] = [NotificationsService, RemindersService];
    const exports: Array<string | Provider> = [NotificationsService, RemindersService];

    // Conditionally add WebSocket gateway
    if (isWebSocketEnabled) {
      providers.push(NotificationsGateway);
      exports.push(NotificationsGateway);
      this.logger.log('✅ WebSocket Gateway enabled');
    } else {
      this.logger.warn('⚠️  WebSocket Gateway disabled - using polling mode');
    }

    return {
      module: NotificationsModule,
      imports: [TypeOrmModule.forFeature([Notification, Reminder]), ConfigModule],
      controllers: [NotificationsController, RemindersController],
      providers,
      exports,
    };
  }
}
