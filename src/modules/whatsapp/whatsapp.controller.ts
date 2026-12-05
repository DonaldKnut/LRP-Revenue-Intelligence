import {
  Body,
  Controller,
  Get,
  Headers,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import type { RequestUser } from '../../common/guards/jwt-auth.guard';
import { LinkWhatsAppDto } from './dto/link-whatsapp.dto';
import { WhatsAppService } from './whatsapp.service';

@ApiTags('whatsapp')
@Controller('whatsapp')
export class WhatsAppController {
  constructor(private readonly whatsappService: WhatsAppService) {}

  @Public()
  @Get('webhook')
  @ApiOperation({ summary: 'Meta WhatsApp webhook verification' })
  verify(
    @Query('hub.mode') mode: string,
    @Query('hub.verify_token') token: string,
    @Query('hub.challenge') challenge: string,
  ) {
    return this.whatsappService.verifyWebhook(mode, token, challenge);
  }

  @Public()
  @Post('webhook')
  @ApiOperation({ summary: 'Meta WhatsApp inbound webhook' })
  async webhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('x-hub-signature-256') signature: string | undefined,
    @Body() body: Record<string, unknown>,
  ) {
    const raw =
      req.rawBody ??
      Buffer.from(typeof body === 'string' ? body : JSON.stringify(body));
    this.whatsappService.validateSignature(raw, signature);
    return this.whatsappService.handleInbound(body);
  }

  @ApiBearerAuth()
  @Post('link')
  @ApiOperation({
    summary: 'Link WhatsApp phone to account after ownership verification',
  })
  link(@CurrentUser() user: RequestUser, @Body() dto: LinkWhatsAppDto) {
    return this.whatsappService.linkPhone(user.userId, dto.phone, dto.code);
  }
}