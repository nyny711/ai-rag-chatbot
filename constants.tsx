
import React from 'react';
import { KnowledgeSource, ChatSession, QuoteDataRow, Message } from './types.ts';

export const BOT_GREETING_MESSAGE: Message = {
    id: 'init-1',
    sender: 'bot',
    text: 'こんにちは！どのようなご用件でしょうか？「見積もり」と入力するか、下のボタンから新しいチャットを開始してください。',
};

export const INITIAL_KNOWLEDGE_SOURCES: KnowledgeSource[] = [
  { id: 'ks-1', type: 'file', name: '製品マニュアル_v3.pdf', status: 'Synced', createdAt: '2023-10-26' },
  { id: 'ks-2', type: 'file', name: '料金表_2024.xlsx', status: 'Synced', createdAt: '2023-10-25' },
  { id: 'ks-3', type: 'url', name: 'https://example.com/faq', status: 'Synced', createdAt: '2023-10-24' },
  { id: 'ks-4', type: 'gdrive', name: '共有ドキュメント', status: 'Synced', createdAt: '2023-10-23' },
];

export const INITIAL_CHAT_HISTORY: ChatSession[] = [
  {
    id: 'session-1',
    startTime: '2023-10-27 10:30',
    messages: [
      { id: 's1-m1', sender: 'user', text: '製品Aの保証期間は？' },
      { id: 's1-m2', sender: 'bot', text: '製品Aの保証期間はご購入から1年間です。' },
    ],
  },
  {
    id: 'session-2',
    startTime: '2023-10-27 11:00',
    messages: [
      { id: 's2-m1', sender: 'user', text: '見積もり' },
      { id: 's2-m2', sender: 'bot', text: 'カテゴリを選択してください。', isQuoteStep: true },
      { id: 's2-m3', sender: 'user', text: 'スマートフォン' },
      { id: 's2-m4', sender: 'bot', text: '製品を選択してください。', isQuoteStep: true },
      { id: 's2-m5', sender: 'user', text: 'モデルX' },
      { id: 's2-m6', sender: 'bot', text: '修理内容を選択してください。', isQuoteStep: true },
      { id: 's2-m7', sender: 'user', text: '画面交換' },
      { id: 's2-m8', sender: 'bot', text: '概算費用は以下の通りです。', finalQuote: { cost: '¥25,000', remarks: '部品の在庫状況により変動する場合があります。' } },
    ],
  },
];

export const INITIAL_QUOTE_SPREADSHEET_DATA: QuoteDataRow[] = [
    { category: 'スマートフォン', product: 'モデルX', repair: '画面交換', cost: '¥25,000', remarks: '部品の在庫状況により変動する場合があります。' },
    { category: 'スマートフォン', product: 'モデルX', repair: 'バッテリー交換', cost: '¥12,000', remarks: '作業時間は約60分です。' },
    { category: 'スマートフォン', product: 'モデルY', repair: '画面交換', cost: '¥30,000', remarks: '有機ELパネルを使用します。' },
    { category: 'スマートフォン', product: 'モデルY', repair: 'バッテリー交換', cost: '¥15,000', remarks: '作業時間は約60分です。' },
    { category: 'ノートPC', product: 'ラップトップ Pro', repair: 'キーボード交換', cost: '¥18,000', remarks: 'US配列、JIS配列の選択が可能です。' },
    { category: 'ノートPC', product: 'ラップトップ Pro', repair: 'SSD換装 (1TB)', cost: '¥35,000', remarks: 'データ移行作業を含みます。' },
    { category: 'ノートPC', product: 'ラップトップ Air', repair: 'バッテリー交換', cost: '¥22,000', remarks: '内蔵バッテリーのため、お預かり修理となります。' },
    { category: 'タブレット', product: 'タブレット 10', repair: '画面交換', cost: '¥20,000', remarks: '部品の在庫状況により変動する場合があります。' },
];

export const ICONS = {
  chat: <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>,
  admin: <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.608 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>,
  analysis: <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>,
  send: <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" /></svg>,
  bot: <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M12 6V5M6.343 6.343l-1.414-1.414m12.728 0l-1.414 1.414M6.343 17.657l-1.414 1.414m12.728 0l-1.414-1.414M12 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>,
  user: <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>,
  upload: <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>,
  sync: <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h5M20 20v-5h-5M4 4l16 16" /></svg>,
  download: <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>,
  faq: <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
  close: <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>,
  spinner: <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>,
  newChat: <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>,
  sun: <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M12 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>,
  moon: <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>,
  logout: <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>,
};
