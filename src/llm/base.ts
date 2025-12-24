import { StructuredOutput, SYSTEM_PROMPT, buildPrompt, parseOutput } from '../utils/prompts';

export interface PromptInput {
    title: string;
    url: string;
    content: string;
}

export interface LLMProvider {
    name: string;
    requiresKey: boolean;
    isFree: boolean;
    generate(input: PromptInput, apiKey?: string): Promise<StructuredOutput>;
    validateKey(apiKey: string): Promise<boolean>;
}

export abstract class BaseLLMProvider implements LLMProvider {
    abstract name: string;
    abstract requiresKey: boolean;
    abstract isFree: boolean;

    abstract generate(input: PromptInput, apiKey?: string): Promise<StructuredOutput>;
    abstract validateKey(apiKey: string): Promise<boolean>;

    protected buildMessages(input: PromptInput): { role: string; content: string }[] {
        return [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: buildPrompt(input.title, input.url, input.content) }
        ];
    }

    protected parseResponse(response: string): StructuredOutput {
        return parseOutput(response);
    }
}

// Export types for use elsewhere
export type { StructuredOutput };
