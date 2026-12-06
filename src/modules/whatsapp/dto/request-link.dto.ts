import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class RequestLinkDto {
  @ApiProperty({ example: '+2348012345678', description: 'WhatsApp number to link' })
  @IsString()
  @MinLength(8)
  @MaxLength(20)
  phone!: string;
}
