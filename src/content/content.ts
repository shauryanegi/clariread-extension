// Content script - runs in webpage context
// Extracts article content using Readability-like approach

interface ExtractedContent {
    title: string;
    content: string;
    url: string;
    headings: string[];
    selectedText?: string;
}

interface ExtractRequest {
    type: 'EXTRACT_CONTENT';
    includeSelection: boolean;
}

interface ExtractResponse {
    success: boolean;
    data?: ExtractedContent;
    error?: string;
}

// Simple content extraction without external library
function extractContent(includeSelection: boolean): ExtractedContent {
    const title = document.title || 'Untitled';
    const url = window.location.href;

    // Get selected text if any
    const selection = window.getSelection();
    const selectedText = includeSelection && selection && selection.toString().trim()
        ? selection.toString().trim()
        : undefined;

    // If there's selected text, use that as the content
    if (selectedText && selectedText.length > 50) {
        return {
            title,
            url,
            content: selectedText,
            headings: [],
            selectedText
        };
    }

    // Otherwise extract the main article content
    const content = extractMainContent();
    const headings = extractHeadings();

    return {
        title,
        url,
        content,
        headings,
        selectedText
    };
}

function extractMainContent(): string {
    // Try common article selectors first
    const articleSelectors = [
        'article',
        '[role="main"]',
        'main',
        '.post-content',
        '.article-content',
        '.entry-content',
        '.content',
        '#content',
        '.post',
        '.article'
    ];

    let mainElement: Element | null = null;

    for (const selector of articleSelectors) {
        const el = document.querySelector(selector);
        if (el && el.textContent && el.textContent.trim().length > 200) {
            mainElement = el;
            break;
        }
    }

    // Fallback to body
    if (!mainElement) {
        mainElement = document.body;
    }

    // Clone to avoid modifying original
    const clone = mainElement.cloneNode(true) as Element;

    // Remove unwanted elements
    const unwantedSelectors = [
        'script', 'style', 'nav', 'header', 'footer', 'aside',
        '.nav', '.navigation', '.menu', '.sidebar', '.ad', '.ads',
        '.advertisement', '.social', '.share', '.comments', '.related',
        '[role="navigation"]', '[role="banner"]', '[role="complementary"]'
    ];

    unwantedSelectors.forEach(selector => {
        clone.querySelectorAll(selector).forEach(el => el.remove());
    });

    // Get text content with some structure preservation
    let text = '';
    const walk = (node: Node) => {
        if (node.nodeType === Node.TEXT_NODE) {
            const content = node.textContent?.trim();
            if (content) {
                text += content + ' ';
            }
        } else if (node.nodeType === Node.ELEMENT_NODE) {
            const el = node as Element;
            const tagName = el.tagName.toLowerCase();

            // Add line breaks for block elements
            if (['p', 'div', 'br', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'].includes(tagName)) {
                text += '\n';
            }

            // Add bullet for list items
            if (tagName === 'li') {
                text += '• ';
            }

            // Recurse into children
            node.childNodes.forEach(walk);

            // Double line break after paragraphs and headings
            if (['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'].includes(tagName)) {
                text += '\n';
            }
        }
    };

    walk(clone);

    // Clean up excessive whitespace
    return text
        .replace(/\n{3,}/g, '\n\n')
        .replace(/[ \t]+/g, ' ')
        .trim();
}

function extractHeadings(): string[] {
    const headings: string[] = [];
    document.querySelectorAll('h1, h2, h3').forEach(h => {
        const text = h.textContent?.trim();
        if (text && text.length > 2 && text.length < 200) {
            headings.push(text);
        }
    });
    return headings.slice(0, 10); // Limit to first 10 headings
}

// Listen for messages from background script
chrome.runtime.onMessage.addListener((
    message: ExtractRequest,
    _sender,
    _sendResponse
) => {
    if (message.type === 'EXTRACT_CONTENT') {
        console.log('[ClariRead Content] Received extraction request');
        try {
            const data = extractContent(message.includeSelection ?? true);
            console.log('[ClariRead Content] Extracted content length:', data.content.length);

            // Send extracted content to background
            chrome.runtime.sendMessage({
                type: 'CONTENT_EXTRACTED',
                data: data
            });
        } catch (error) {
            console.error('[ClariRead Content] Extraction error:', error);
            chrome.runtime.sendMessage({
                type: 'EXTRACTION_ERROR',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }
    return true;
});

// Also expose for debugging
(window as unknown as { clarireadExtract: () => ExtractedContent }).clarireadExtract = () => extractContent(true);

console.log('[ClariRead Content] Content script loaded');
