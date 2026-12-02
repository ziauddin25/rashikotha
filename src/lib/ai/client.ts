import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";

const aiConfigSchema = z.object({
  ANTHROPIC_API_KEY: z.string().min(1),
  AI_MODEL_WRITER: z.string().min(1).default("claude-sonnet-4-5-20250929"),
});

function aiConfig() {
  return aiConfigSchema.parse({
    ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
    AI_MODEL_WRITER: process.env.AI_MODEL_WRITER?.trim() || undefined,
  });
}

export interface StructuredMessageRequest {
  model: string;
  maxTokens: number;
  system: string;
  prompt: string;
  toolName: string;
  toolDescription: string;
  schema: {
    type: "object";
    properties: Record<string, unknown>;
    required: string[];
    additionalProperties?: boolean;
  };
}

export interface StructuredMessageResult {
  value: unknown;
  inputTokens: number;
  outputTokens: number;
}

export interface StructuredAiClient {
  createStructuredMessage(
    request: StructuredMessageRequest,
  ): Promise<StructuredMessageResult>;
}

export function getWriterModel(): string {
  return aiConfig().AI_MODEL_WRITER;
}

export function createAnthropicClient(): StructuredAiClient {
  const config = aiConfig();
  const anthropic = new Anthropic({ apiKey: config.ANTHROPIC_API_KEY });

  return {
    async createStructuredMessage(request) {
      const response = await anthropic.messages.create({
        model: request.model,
        max_tokens: request.maxTokens,
        system: request.system,
        messages: [{ role: "user", content: request.prompt }],
        tools: [
          {
            name: request.toolName,
            description: request.toolDescription,
            input_schema: request.schema,
          },
        ],
        tool_choice: { type: "tool", name: request.toolName },
      });

      const toolUse = response.content.find(
        (block) => block.type === "tool_use",
      );
      if (!toolUse || toolUse.type !== "tool_use") {
        throw new Error(
          "Anthropic did not return the required structured output",
        );
      }

      return {
        value: toolUse.input,
        inputTokens: response.usage.input_tokens,
        outputTokens: response.usage.output_tokens,
      };
    },
  };
}
