import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './strategies/jwt.strategy';
import {
  User,
  Account,
  Category,
  Transaction,
  Budget,
  Investment,
  Tag,
  Reminder,
  Notification,
  PhoneVerification,
  OAuthConnection,
} from '@database/entities';
import { SessionsModule } from '@modules/sessions/sessions.module';
import { MailModule } from '@modules/mail/mail.module';
import { SmsModule } from '@modules/sms/sms.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      Account,
      Category,
      Transaction,
      Budget,
      Investment,
      Tag,
      Reminder,
      Notification,
      PhoneVerification,
      OAuthConnection,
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
    SessionsModule,
    MailModule,
    SmsModule,
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy],
  exports: [AuthService, JwtStrategy],
})
export class AuthModule {}
