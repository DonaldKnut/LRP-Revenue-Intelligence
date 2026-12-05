import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataFreshness } from '../../database/entities';
import { GeographyModule } from '../geography/geography.module';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

@Module({
  imports: [GeographyModule, TypeOrmModule.forFeature([DataFreshness])],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}