import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

/** Dev-only: replay an inbound WhatsApp message through the bot pipeline. */
export class SimulateInboundDto {
  @ApiProperty({ example: '+2348012345678' })
  @IsString()
  @MinLength(8)
  @MaxLength(20)
  from!: string;

  @ApiProperty({ example: 'Explain PAYE remittance duties and penalties' })
  @IsString()
  @MinLength(2)
  @MaxLength(1000)
  text!: string;
}
