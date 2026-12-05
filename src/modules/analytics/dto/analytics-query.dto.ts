import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

export class AnalyticsQueryDto {
  @ApiProperty({
    example: 'What was total revenue last month by LGA?',
    description: 'Natural-language question in English',
  })
  @IsString()
  @MinLength(3)
  @MaxLength(1000)
  question!: string;

  @ApiPropertyOptional({
    type: [String],
    description: 'Optional geographic unit UUID filters',
  })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  geographicUnitIds?: string[];
}