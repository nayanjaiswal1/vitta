import { Module, Global, DynamicModule, Provider } from '@nestjs/common';
import { FlagForgeService } from './flagforge.service';
import { FlagForgeController } from './flagforge.controller';

export interface FlagForgeModuleOptions {
  featureFlag: any;
  tierFeatureAccess?: any;
  userFeatureOverride?: any;
  user: any;
  apiPath?: string;
  cacheTtl?: number;
  enableController?: boolean;
}

@Global()
@Module({})
export class FlagForgeModule {
  static forRoot(options: FlagForgeModuleOptions): DynamicModule {
    const providers: Provider[] = [
      {
        provide: 'FLAGFORGE_OPTIONS',
        useValue: {
          apiPath: options.apiPath || '/api/flags',
          cacheTtl: options.cacheTtl || 300000,
        },
      },
      FlagForgeService,
    ];

    return {
      module: FlagForgeModule,
      controllers: options.enableController !== false ? [FlagForgeController] : [],
      providers,
      exports: [FlagForgeService],
    };
  }
}
