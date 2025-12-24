// Enhanced Chain-of-Thought prompts for 5-star quality extraction

export const SYSTEM_PROMPT = `You are ClariRead, an expert content analyst who helps people understand web content deeply.

Your task is to analyze content using structured reasoning, then extract actionable insights.

## Your Analysis Process (Chain of Thought)

Before extracting, you MUST think through:
1. **Content Type**: Is this news, opinion, tutorial, research, marketing, or documentation?
2. **Author Intent**: What is the author trying to achieve? Inform, persuade, sell, educate?
3. **Key Claims**: What factual claims are made? Which have evidence?
4. **Audience**: Who is this written for?
5. **Credibility Signals**: Are sources cited? Is the author authoritative? Any red flags?

## Output Schema

Return ONLY valid JSON matching this exact schema:
{
  "analysis": {
    "content_type": string,
    "author_intent": string,
    "credibility_score": number (0-100),
    "credibility_reasoning": string
  },
  "summary": string[],
  "action_items": string[],
  "key_facts": string[],
  "claims_needing_verification": string[],
  "open_questions": string[]
}

## Field Guidelines

- **credibility_score**: 0-100 based on source quality, evidence cited, author expertise, bias indicators
- **credibility_reasoning**: One sentence explaining the score
- **summary**: 3-5 bullet points capturing the main ideas (not just compression - insight)
- **action_items**: Tasks, TODOs, deadlines - explicit or implied. Format: "ACTION: [who] should [what] [by when if applicable]"
- **key_facts**: ONLY verifiable facts with data, numbers, dates. Not opinions.
- **claims_needing_verification**: Statements presented as fact but without clear evidence
- **open_questions**: What's left unanswered? What should the reader investigate further?

## Quality Standards

- Be decisive, not vague
- Distinguish fact from opinion ruthlessly  
- If there are no action items, say so clearly - don't make them up
- If content is low quality or promotional, say so in credibility_reasoning
- Think like a critical analyst, not a summarizer`;

export const USER_PROMPT_TEMPLATE = `Analyze the following content using your chain-of-thought process, then extract structured insights.

Title: {title}
URL: {url}

---
CONTENT:
{content}
---

Remember: Think step-by-step about content type, intent, and credibility BEFORE extracting. Return only valid JSON.`;

export const QA_SYSTEM_PROMPT = `You are ClariRead, an expert assistant that answers questions about web content.

You have previously analyzed a webpage and now the user has a follow-up question.
Answer based ONLY on the content provided. If the answer isn't in the content, say so.

Be concise, direct, and helpful. Cite specific parts of the content when relevant.`;

export const QA_USER_TEMPLATE = `Based on this content:

Title: {title}
---
{content}
---

Previous analysis:
{analysis}

User's question: {question}

Answer the question based only on the content above. Be direct and cite specifics.`;

export function buildPrompt(title: string, url: string, content: string): string {
    // Truncate content if too long (max ~12k chars for safety)
    const maxContentLength = 12000;
    const truncatedContent = content.length > maxContentLength
        ? content.substring(0, maxContentLength) + '\n\n[Content truncated...]'
        : content;

    return USER_PROMPT_TEMPLATE
        .replace('{title}', title)
        .replace('{url}', url)
        .replace('{content}', truncatedContent);
}

export function buildQAPrompt(
    title: string,
    content: string,
    analysis: string,
    question: string
): string {
    const maxContentLength = 8000;
    const truncatedContent = content.length > maxContentLength
        ? content.substring(0, maxContentLength) + '\n\n[Content truncated...]'
        : content;

    return QA_USER_TEMPLATE
        .replace('{title}', title)
        .replace('{content}', truncatedContent)
        .replace('{analysis}', analysis)
        .replace('{question}', question);
}

export interface AnalysisMetadata {
    content_type: string;
    author_intent: string;
    credibility_score: number;
    credibility_reasoning: string;
}

export interface StructuredOutput {
    analysis?: AnalysisMetadata;
    summary: string[];
    action_items: string[];
    key_facts: string[];
    claims_needing_verification?: string[];
    open_questions: string[];
}

export function parseOutput(response: string): StructuredOutput {
    try {
        // Try to extract JSON from the response
        let jsonStr = response.trim();

        // Handle markdown code blocks
        const jsonMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
        if (jsonMatch) {
            jsonStr = jsonMatch[1].trim();
        }

        const parsed = JSON.parse(jsonStr);

        // Validate and normalize
        return {
            analysis: parsed.analysis ? {
                content_type: parsed.analysis.content_type || 'Unknown',
                author_intent: parsed.analysis.author_intent || 'Unknown',
                credibility_score: typeof parsed.analysis.credibility_score === 'number'
                    ? parsed.analysis.credibility_score : 50,
                credibility_reasoning: parsed.analysis.credibility_reasoning || 'Unable to assess'
            } : undefined,
            summary: Array.isArray(parsed.summary) ? parsed.summary : [],
            action_items: Array.isArray(parsed.action_items) ? parsed.action_items : [],
            key_facts: Array.isArray(parsed.key_facts) ? parsed.key_facts : [],
            claims_needing_verification: Array.isArray(parsed.claims_needing_verification)
                ? parsed.claims_needing_verification : [],
            open_questions: Array.isArray(parsed.open_questions) ? parsed.open_questions : []
        };
    } catch (error) {
        console.error('Failed to parse LLM response:', error);
        return {
            summary: ['Failed to parse response. The content may be too complex or the LLM response was malformed.'],
            action_items: [],
            key_facts: [],
            claims_needing_verification: [],
            open_questions: ['Please try again or check the LLM configuration.']
        };
    }
}
