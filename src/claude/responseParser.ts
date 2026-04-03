import { ClaudeResponse, SpecUpdate } from '../types';

export class ResponseParser {

  static parse(rawResponse: string): ClaudeResponse {
    const specUpdates = this.extractSpecUpdates(rawResponse);
    const cleanResponse = this.removeSpecUpdates(rawResponse);
    const { code, language } = this.extractCode(cleanResponse);
    const explanation = this.extractExplanation(cleanResponse);
    const filesAffected = specUpdates.map(u => u.fileName);

    return { code, explanation, specUpdates, filesAffected, language };
  }

  private static extractSpecUpdates(response: string): SpecUpdate[] {
    const updates: SpecUpdate[] = [];
    const specBlock = response.match(/<spec_updates>([\s\S]*?)<\/spec_updates>/);

    if (!specBlock) return updates;

    const fileMatches = specBlock[1].matchAll(
      /<file\s+name="([^"]+)"\s+operation="([^"]+)">([\s\S]*?)<\/file>/g
    );

    for (const match of fileMatches) {
      const [, fileName, operation, content] = match;
      updates.push({
        fileName: fileName.trim(),
        operation: operation.trim() as 'append' | 'update' | 'replace',
        content: content.trim(),
      });
    }

    return updates;
  }

  private static removeSpecUpdates(response: string): string {
    return response.replace(/<spec_updates>[\s\S]*?<\/spec_updates>/g, '').trim();
  }

  private static extractCode(response: string): { code: string; language: string } {
    const codeMatch = response.match(/```(\w+)?\n([\s\S]*?)```/);
    if (codeMatch) {
      return {
        language: codeMatch[1] || 'plaintext',
        code: codeMatch[2].trim(),
      };
    }
    return { code: '', language: 'plaintext' };
  }

  private static extractExplanation(response: string): string {
    // Remove code blocks, return remaining text
    return response
      .replace(/```[\s\S]*?```/g, '')
      .replace(/\*\*What this does:\*\*/g, '')
      .replace(/\*\*How it fits the spec:\*\*/g, '')
      .trim();
  }
}
