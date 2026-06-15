import { Module, Global } from '@nestjs/common';
import { WinstonLoggerService } from './winston-logger.service';

@Global()
@Module({
  providers: [
    {
      provide: 'LOGGER_SERVICE',
      useFactory: () => {
        return new WinstonLoggerService('Application');
      },
    },
    WinstonLoggerService,
  ],
  exports: ['LOGGER_SERVICE', WinstonLoggerService],
})
export class LoggerModule {}
