
export type Page = 'chat' | 'admin' | 'analysis';

export interface Message {
  id: string;
  text: string;
  sender: 'user' | 'bot';
  isQuoteStep?: boolean;
  quoteOptions?: QuoteOption[];
  finalQuote?: {
    cost: string;
    remarks: string;
  };
}

export interface QuoteOption {
  label: string;
  value: string;
}

export interface QuoteState {
  isActive: boolean;
  step: number;
  selections: string[];
}

export interface KnowledgeSource {
  id: string;
  type: 'file' | 'url' | 'gdrive' | 'faq';
  name: string;
  status: 'Synced' | 'Pending';
  createdAt: string;
}

export interface ChatSession {
  id: string;
  startTime: string;
  messages: Message[];
}

export interface QuoteDataRow {
  category: string;
  product: string;
  repair: string;
  cost: string;
  remarks: string;
}
