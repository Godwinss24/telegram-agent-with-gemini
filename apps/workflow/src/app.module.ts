import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TodoModule } from './todo/todo.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Todo } from './todo/entities/todo.entity';
import { ConfigModule, ConfigService } from '@nestjs/config';

@Module({
  imports: [
    TodoModule,
    ConfigModule.forRoot({
      envFilePath: '.env',
    }),
    TypeOrmModule.forRootAsync({
     imports: [ConfigModule],
     inject: [ConfigService],
     useFactory: (configService:ConfigService) => {
      return {
        type: 'postgres',
        url: configService.get<string>('DATABASE_URL'),
        synchronize: true,
        entities: [Todo]
      }
     }
    }),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
