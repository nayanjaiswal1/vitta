import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { BullModule } from '@nestjs/bull';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { AuthJobsProcessor } from './auth-jobs.processor';
import { JwtStrategy } from './strategies/jwt.strategy';
import {
  User,
  Account,
  Category,
  Transaction,
  Budget,
  InvestmentLot,
  Tag,
  Reminder,
  Notification,
  PhoneVerification,
  OAuthConnection,
  TwoFactorBackupCode,
  Subscription,
} from '@database/entities';
import { SessionsModule } from '@modules/sessions/sessions.module';
import { MailModule } from '@modules/mail/mail.module';
import { SmsModule } from '@modules/sms/sms.module';
import { AUTH_JOBS_QUEUE } from './auth-jobs.processor';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      Account,
      Category,
      Transaction,
      Budget,
      InvestmentLot,
      Tag,
      Reminder,
      Notification,
      PhoneVerification,
      OAuthConnection,
      TwoFactorBackupCode,
      Subscription,
    ]),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('jwt.secret'),
        signOptions: {
          expiresIn: configService.get<string>('jwt.expiresIn'),
        },
      }),
      inject: [ConfigService],
    }),
    ThrottlerModule.forRoot([
      {
        name: 'short',
        ttl: 1000,
        limit: 3,
      },
      {
        name: 'medium',
        ttl: 60000,
        limit: 20,
      },
    ]),
    BullModule.registerQueue({
      name: AUTH_JOBS_QUEUE,
    }),
    SessionsModule,
    MailModule,
    SmsModule,
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    AuthJobsProcessor,
    JwtStrategy,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
  exports: [AuthService, JwtStrategy],
})
export class AuthModule {}
