import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { createDatabaseOptions, databaseEntities } from './database.config';
import { DatabaseSeedService } from './database-seed.service';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) =>
        createDatabaseOptions({
          nodeEnv: configService.get<string>('app.nodeEnv', 'development'),
          type: configService.get<string>('database.type'),
          host: configService.get<string>('database.host', 'localhost'),
          port: configService.get<number>('database.port', 1433),
          name: configService.get<string>('database.name', 'employee_monitoring'),
          user: configService.get<string>('database.user', 'sa'),
          password: configService.get<string>('database.password', 'change_me'),
          file: configService.get<string>('database.file', '.data/employee-monitoring.sqlite'),
        }),
    }),
    TypeOrmModule.forFeature(databaseEntities),
  ],
  providers: [DatabaseSeedService],
  exports: [TypeOrmModule],
})
export class DatabaseModule {}
