export const CHAT_LLM_PORT = Symbol('CHAT_LLM_PORT');

export interface ChatLlmMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ChatCompletionRequest {
  messages: ChatLlmMessage[];
  temperature?: number;
  maxTokens?: number;
  /** Ask the provider for a JSON object response when supported. */
  json?: boolean;
}

export interface ChatCompletionResult {
  content: string;
  provider: string;
  model: string;
}

/**
 * Text synthesis port for the tax/revenue assistant (parity with the ASP.NET
 * IChatLlmClient). Never receives DB credentials and never decides authorization.
 */
export interface ChatLlmPort {
  readonly providerName: string;
  isConfigured(): boolean;
  complete(request: ChatCompletionRequest): Promise<ChatCompletionResult>;
}
