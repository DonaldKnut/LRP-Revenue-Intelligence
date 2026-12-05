import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GeographicUnit, UserGeoPermission } from '../../database/entities';
import { GeographyService } from './geography.service';

@Module({
  imports: [TypeOrmModule.forFeature([GeographicUnit, UserGeoPermission])],
  providers: [GeographyService],
  exports: [GeographyService],
})
export class GeographyModule {}