import { Injectable } from '@angular/core';
import { GoogleGenAI, Type, SchemaType } from '@google/genai';

@Injectable({
  providedIn: 'root'
})
export class GeminiService {
  private ai: GoogleGenAI;
  private readonly MODEL_TEXT = 'gemini-2.5-flash';

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: process.env['API_KEY'] || '' });
  }

  /**
   * Generates a new draft based on prompt and optional images.
   */
  async generateDraft(prompt: string, images: { data: string, mimeType: string }[] = []): Promise<string> {
    try {
      const parts: any[] = [{ text: prompt }];
      
      images.forEach(img => {
        parts.push({
          inlineData: {
            mimeType: img.mimeType,
            data: img.data
          }
        });
      });

      const response = await this.ai.models.generateContent({
        model: this.MODEL_TEXT,
        contents: { parts },
        config: {
          systemInstruction: 'You are an expert writer and editor. Generate clean, well-structured, HTML-ready content (using <p>, <h2>, <ul>, etc.) without markdown code blocks.',
        }
      });

      return response.text || '';
    } catch (error) {
      console.error('Draft generation failed', error);
      throw error;
    }
  }

  /**
   * Refines a specific selection of text based on user instruction.
   */
  async refineSelection(fullContext: string, selection: string, instruction: string): Promise<string> {
    try {
      const prompt = `
        Context of the document: "${fullContext.substring(0, 1000)}..."
        
        The user wants to change this specific text: "${selection}"
        
        Instruction: ${instruction}
        
        Return ONLY the rewritten version of the text. Do not add quotes or explanations.
      `;

      const response = await this.ai.models.generateContent({
        model: this.MODEL_TEXT,
        contents: prompt
      });

      return response.text || selection;
    } catch (error) {
      console.error('Refinement failed', error);
      throw error;
    }
  }

  /**
   * Proactively analyzes text for improvements.
   */
  async analyzeContent(text: string): Promise<Array<{ original: string, suggestion: string, reason: string }>> {
    try {
      const response = await this.ai.models.generateContent({
        model: this.MODEL_TEXT,
        contents: `Analyze this text and suggest 3-5 improvements for clarity, tone, or grammar. 
                   Return a JSON list. Text: "${text.substring(0, 3000)}"`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                original: { type: Type.STRING, description: "The exact substring from the text to be changed" },
                suggestion: { type: Type.STRING, description: "The improved version" },
                reason: { type: Type.STRING, description: "Why this change is recommended" }
              }
            }
          }
        }
      });

      const jsonStr = response.text || '[]';
      return JSON.parse(jsonStr);
    } catch (error) {
      console.error('Analysis failed', error);
      return [];
    }
  }
}