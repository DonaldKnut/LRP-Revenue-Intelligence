import { Injectable } from '@nestjs/common';
import {
  ChatCompletionRequest,
  ChatCompletionResult,
  ChatLlmPort,
} from './chat-llm.port';

/**
 * No-key fallback. Reports "not configured" so the chat service uses its
 * deterministic, grounded knowledge-base answer instead of generative output.
 */
@Injectable()
export class StubChatLlmProvider implements ChatLlmPort {
  readonly providerName = 'stub';

  isConfigured(): boolean {
    return false;
  }

  async complete(_request: ChatCompletionRequest): Promise<ChatCompletionResult> {
    throw new Error('LLM provider is not configured');
  }
}
