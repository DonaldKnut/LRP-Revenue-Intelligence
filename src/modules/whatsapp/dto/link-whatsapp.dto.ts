import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Length } from 'class-validator';

export class LinkWhatsAppDto {
  @ApiProperty({ example: '+2348012345678' })
  @IsString()
  @IsNotEmpty()
  phone!: string;

  @ApiProperty({
    description: 'OTP proving ownership of the WhatsApp number',
  })
  @IsString()
  @Length(4, 10)
  code!: string;
}