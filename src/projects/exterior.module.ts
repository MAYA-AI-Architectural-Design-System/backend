import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Exterior } from './exterior.entity';
import { ExteriorService } from './exterior.service';
import { ExteriorController } from './exterior.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Exterior])],
  providers: [ExteriorService],
  controllers: [ExteriorController],
  exports: [ExteriorService],
})
export class ExteriorModule {}
