import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { config } from "../config.ts";

let client: Anthropic | null = null;

export function claude(): Anthropic {
  if (!client) client = new Anthropic({ maxRetries: 3 });
  return client;
}

export class ClaudeError extends Error {}

type Effort = "low" | "medium" | "high" | "xhigh" | "max";

type SystemBlock = Anthropic.Beta.BetaTextBlockParam;

/** Monta o system prompt em blocos; o último bloco fixo recebe cache. */
export function systemBlocks(stable: string[], variable?: string): SystemBlock[] {
  const blocks: SystemBlock[] = stable.map((text) => ({ type: "text", text }));
  if (blocks.length) blocks[blocks.length - 1].cache_control = { type: "ephemeral" };
  if (variable) blocks.push({ type: "text", text: variable });
  return blocks;
}

function friendlyError(error: unknown): ClaudeError {
  if (error instanceof Anthropic.AuthenticationError) {
    return new ClaudeError("A chave da API do Claude é inválida ou não foi configurada.");
  }
  if (error instanceof Anthropic.RateLimitError) {
    return new ClaudeError("Limite de uso do Claude atingido. Tente de novo em alguns minutos.");
  }
  if (error instanceof Anthropic.BadRequestError) {
    return new ClaudeError(`O Claude recusou o pedido: ${error.message}`);
  }
  if (error instanceof Anthropic.APIError) {
    return new ClaudeError(`Erro do Claude (${error.status ?? "rede"}): ${error.message}`);
  }
  return error instanceof Error ? new ClaudeError(error.message) : new ClaudeError(String(error));
}

/**
 * Chamada estruturada: devolve um objeto validado pelo schema.
 * Usa streaming (saídas longas), refusal fallback e esforço configurável.
 */
export async function generateStructured<S extends z.ZodType>(opts: {
  schema: S;
  system: SystemBlock[];
  messages: Anthropic.Beta.BetaMessageParam[];
  effort?: Effort;
  maxTokens?: number;
}): Promise<z.infer<S>> {
  if (!config.hasClaudeKey) {
    throw new ClaudeError("Configure ANTHROPIC_API_KEY para usar o Claude.");
  }
  try {
    const stream = claude().beta.messages.stream({
      model: config.model,
      max_tokens: opts.maxTokens ?? 64000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: opts.system,
      messages: opts.messages,
      output_config: {
        effort: opts.effort ?? "high",
        format: betaZodOutputFormat(opts.schema),
      },
    });
    const message = await stream.finalMessage();
    if (message.stop_reason === "refusal") {
      throw new ClaudeError("O Claude recusou este pedido. Reformule o tema e tente de novo.");
    }
    if (message.stop_reason === "max_tokens") {
      throw new ClaudeError("A resposta ficou longa demais e foi cortada. Tente com menos páginas.");
    }
    if (message.parsed_output == null) {
      throw new ClaudeError("O Claude devolveu um formato inesperado. Tente de novo.");
    }
    return message.parsed_output as z.infer<S>;
  } catch (error) {
    if (error instanceof ClaudeError) throw error;
    throw friendlyError(error);
  }
}

/** Chamada de texto livre (conversa). */
export async function generateText(opts: {
  system: SystemBlock[];
  messages: Anthropic.Beta.BetaMessageParam[];
  effort?: Effort;
  maxTokens?: number;
}): Promise<string> {
  if (!config.hasClaudeKey) {
    throw new ClaudeError("Configure ANTHROPIC_API_KEY para usar o Claude.");
  }
  try {
    const stream = claude().beta.messages.stream({
      model: config.model,
      max_tokens: opts.maxTokens ?? 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: opts.system,
      messages: opts.messages,
      output_config: { effort: opts.effort ?? "medium" },
    });
    const message = await stream.finalMessage();
    if (message.stop_reason === "refusal") {
      throw new ClaudeError("O Claude recusou responder. Reformule e tente de novo.");
    }
    return message.content
      .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
      .map((b) => b.text)
      .join("\n")
      .trim();
  } catch (error) {
    if (error instanceof ClaudeError) throw error;
    throw friendlyError(error);
  }
}

export type ImageBlock = Anthropic.Beta.BetaImageBlockParam;

export function pngBlock(buffer: Buffer, mediaType: "image/png" | "image/jpeg" | "image/webp" = "image/png"): ImageBlock {
  return { type: "image", source: { type: "base64", media_type: mediaType, data: buffer.toString("base64") } };
}
