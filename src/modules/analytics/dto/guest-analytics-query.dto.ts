import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

/** Public guest question — demo agency scope, no user geography supplied. */
export class GuestAnalyticsQueryDto {
  @ApiProperty({
    example: 'Explain PAYE remittance duties and penalties',
    description: 'Natural-language question in English',
  })
  @IsString()
  @MinLength(3)
  @MaxLength(1000)
  question!: string;
}
