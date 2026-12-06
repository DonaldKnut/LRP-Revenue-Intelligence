import { Body, Controller, Get, Headers, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { RawBodyRequest } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import type { RequestUser } from '../../common/guards/jwt-auth.guard';
import { LinkWhatsAppDto } from './dto/link-whatsapp.dto';
import { RequestLinkDto } from './dto/request-link.dto';
import { SimulateInboundDto } from './dto/simulate-inbound.dto';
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
  @Post('link/request')
  @ApiOperation({ summary: 'Request a code to link a WhatsApp number' })
  requestLink(@CurrentUser() user: RequestUser, @Body() dto: RequestLinkDto) {
    return this.whatsappService.requestLink(user.userId, dto.phone);
  }

  @ApiBearerAuth()
  @Post('link')
  @ApiOperation({
    summary: 'Link WhatsApp phone to account after ownership verification',
  })
  link(@CurrentUser() user: RequestUser, @Body() dto: LinkWhatsAppDto) {
    return this.whatsappService.linkPhone(user.userId, dto.phone, dto.code);
  }

  @Public()
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @Post('simulate')
  @ApiOperation({
    summary: 'Dev-only: replay an inbound message through the bot (disabled in production)',
  })
  simulate(@Body() dto: SimulateInboundDto) {
    return this.whatsappService.simulateInbound(dto.from, dto.text);
  }
}
