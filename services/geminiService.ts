
import { GoogleGenAI, Chat, GenerateContentResponse } from '@google/genai';
import { Message } from '../types.ts';

let ai: GoogleGenAI | null = null;
let chat: Chat | null = null;

const getAi = (): GoogleGenAI => {
  if (!ai) {
    if (!process.env.API_KEY) {
      // This is a mock environment, so we'll proceed.
      // In a real app, you'd want to handle this more gracefully.
      console.warn("API_KEY environment variable not set. Using a mock response.");
    }
    ai = new GoogleGenAI({ apiKey: process.env.API_KEY || "mock_api_key", vertexai: true });
  }
  return ai;
};

const getChat = (): Chat => {
  if (!chat) {
    const aiInstance = getAi();
    chat = aiInstance.chats.create({
      model: 'gemini-2.5-flash',
      config: {
        systemInstruction: 'あなたは、企業の問い合わせ対応を行う優秀なAIアシスタントです。提供されたナレッジベースの情報を元に、丁寧かつ正確に回答してください。',
      },
    });
  }
  return chat;
};

export const resetChatSession = () => {
  chat = null;
};

export const streamChatResponse = async (
  history: Message[],
  newMessage: string,
  onChunk: (text: string) => void
): Promise<void> => {
  try {
    if (!process.env.API_KEY) {
        // Mock streaming response
        const mockResponse = `これは「${newMessage}」に対するストリーミング応答のモックです。`;
        for (let i = 0; i < mockResponse.length; i++) {
            await new Promise(res => setTimeout(res, 20));
            onChunk(mockResponse[i]);
        }
        return;
    }

    const chatInstance = getChat();
    const stream = await chatInstance.sendMessageStream({ message: newMessage });

    for await (const chunk of stream) {
      const chunkText = chunk.text;
      if (chunkText) {
        onChunk(chunkText);
      }
    }
  } catch (error) {
    console.error("Error streaming chat response:", error);
    onChunk("申し訳ありません、エラーが発生しました。しばらくしてからもう一度お試しください。");
  }
};

export const summarizeForFaq = async (conversation: string): Promise<string> => {
  try {
    if (!process.env.API_KEY) {
        await new Promise(res => setTimeout(res, 1000));
        const qMatch = conversation.match(/ユーザー: (.+)/);
        const aMatch = conversation.match(/AI: (.+)/);
        return `質問：${qMatch ? qMatch[1] : '不明な質問'}\n回答：${aMatch ? aMatch[1] : '不明な回答'}`;
    }

    const aiInstance = getAi();
    const prompt = `以下の対話履歴を分析し、FAQ形式に要約してください。最終的な出力は「質問：～」「回答：～」の形式で、簡潔にまとめてください。\n\n---\n${conversation}\n---`;

    const response: GenerateContentResponse = await aiInstance.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: { role: 'user', parts: [{ text: prompt }] },
    });

    return response.text;
  } catch (error) {
    console.error("Error summarizing for FAQ:", error);
    return "要約中にエラーが発生しました。";
  }
};
