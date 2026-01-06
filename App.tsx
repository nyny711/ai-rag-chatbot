
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Page, Message, QuoteState, KnowledgeSource, ChatSession, QuoteOption, QuoteDataRow } from './types.ts';
import { ICONS, BOT_GREETING_MESSAGE, INITIAL_KNOWLEDGE_SOURCES, INITIAL_CHAT_HISTORY, INITIAL_QUOTE_SPREADSHEET_DATA } from './constants.tsx';
import { streamChatResponse, summarizeForFaq, resetChatSession } from './services/geminiService.ts';

// ========= Hooks =========

function useLocalStorage<T>(key: string, initialValue: T) {
  const [storedValue, setStoredValue] = useState<T>(() => {
    if (typeof window === 'undefined') return initialValue;
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.error(error);
      return initialValue;
    }
  });

  const setValue = (value: T | ((val: T) => T)) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(key, JSON.stringify(valueToStore));
      }
    } catch (error) {
      console.error(error);
    }
  };
  return [storedValue, setValue] as const;
}

const useDarkMode = (): [boolean, React.Dispatch<React.SetStateAction<boolean>>] => {
    const [isDarkMode, setIsDarkMode] = useLocalStorage<boolean>('darkMode', false);

    useEffect(() => {
        const root = window.document.documentElement;
        root.classList.toggle('dark', isDarkMode);
    }, [isDarkMode]);

    return [isDarkMode, setIsDarkMode];
};


// ========= UI Components =========

const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`bg-white dark:bg-gray-800 shadow-lg rounded-xl overflow-hidden ${className}`}>
    {children}
  </div>
);

const Button: React.FC<{ onClick: (e?: React.MouseEvent<HTMLButtonElement>) => void; children: React.ReactNode; className?: string; disabled?: boolean }> = ({ onClick, children, className = '', disabled = false }) => (
  <button
    onClick={onClick}
    disabled={disabled}
    className={`inline-flex items-center justify-center px-4 py-2 font-semibold text-white bg-blue-600 rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-opacity-75 transition-colors duration-200 disabled:bg-gray-400 disabled:cursor-not-allowed ${className}`}
  >
    {children}
  </button>
);

const Modal: React.FC<{ isOpen: boolean; onClose: () => void; title: string; children: React.ReactNode; size?: 'md' | 'lg' | 'xl' | '2xl' }> = ({ isOpen, onClose, title, children, size = '2xl' }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center p-4" aria-modal="true" role="dialog">
      <Card className={`w-full max-w-${size}`}>
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
          <h2 className="text-xl font-bold">{title}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
            {ICONS.close}
          </button>
        </div>
        <div className="p-6">{children}</div>
      </Card>
    </div>
  );
};

// ========= Header Component =========

const Header: React.FC<{ 
  currentPage: Page; 
  onNavigate: (page: Page) => void; 
  isDarkMode: boolean; 
  toggleDarkMode: () => void; 
  isAuthenticated: boolean;
  onLogout: () => void;
}> = ({ currentPage, onNavigate, isDarkMode, toggleDarkMode, isAuthenticated, onLogout }) => {
  const navItems: { id: Page; icon: JSX.Element; label: string }[] = [
    { id: 'chat', icon: ICONS.chat, label: 'チャット' },
    { id: 'admin', icon: ICONS.admin, label: '情報登録・管理' },
    { id: 'analysis', icon: ICONS.analysis, label: '問い合わせ分析' },
  ];

  return (
    <header className="bg-white dark:bg-gray-800 shadow-md">
      <nav className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center">
            <span className="font-bold text-xl text-blue-600 dark:text-blue-400">RAG Chatbot</span>
          </div>
          <div className="flex items-center space-x-1 sm:space-x-2">
            {navItems.map(item => (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`flex flex-col sm:flex-row items-center px-3 py-2 rounded-md text-sm font-medium transition-colors duration-200 ${
                  currentPage === item.id
                    ? 'text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-gray-700'
                    : 'text-gray-500 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}
                aria-current={currentPage === item.id ? 'page' : undefined}
              >
                {item.icon}
                <span className="mt-1 sm:mt-0 sm:ml-2">{item.label}</span>
              </button>
            ))}
            {isAuthenticated && (
              <button onClick={onLogout} title="ログアウト" className="p-2 rounded-full text-gray-500 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700">
                {ICONS.logout}
              </button>
            )}
            <button onClick={toggleDarkMode} title="ダークモード切替" className="p-2 rounded-full text-gray-500 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700">
              {isDarkMode ? ICONS.sun : ICONS.moon}
            </button>
          </div>
        </div>
      </nav>
    </header>
  );
};

// ========= Login Page Component =========
const LoginPage: React.FC<{ onLoginSuccess: () => void }> = ({ onLoginSuccess }) => {
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const hardcodedPassword = 'vertexai'; // プロトタイプ用の簡易パスワード

    const handleLogin = (e: React.FormEvent) => {
        e.preventDefault();
        if (password === hardcodedPassword) {
            onLoginSuccess();
        } else {
            setError('パスワードが正しくありません。');
            setPassword('');
        }
    };

    return (
        <div className="flex items-center justify-center h-full bg-gray-100 dark:bg-gray-900">
            <Card className="w-full max-w-sm">
                <form onSubmit={handleLogin} className="p-8">
                    <h2 className="text-2xl font-bold text-center mb-6">管理者ログイン</h2>
                    <div className="mb-4">
                        <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">パスワード</label>
                        <input
                            id="password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600"
                        />
                    </div>
                    {error && <p className="text-red-500 text-sm mb-4">{error}</p>}
                    <Button onClick={handleLogin} className="w-full">ログイン</Button>
                </form>
            </Card>
        </div>
    );
};


// ========= Chat Page Components =========

const ChatMessage: React.FC<{ message: Message; onQuoteSelect?: (option: QuoteOption) => void }> = ({ message, onQuoteSelect }) => {
  const isBot = message.sender === 'bot';
  return (
    <div className={`flex items-start gap-3 my-4 ${isBot ? '' : 'flex-row-reverse'}`}>
      <div className={`p-2 rounded-full ${isBot ? 'bg-blue-200 dark:bg-blue-800 text-blue-600 dark:text-blue-300' : 'bg-gray-200 dark:bg-gray-700'}`}>
        {isBot ? ICONS.bot : ICONS.user}
      </div>
      <div className={`max-w-lg p-4 rounded-xl ${isBot ? 'bg-white dark:bg-gray-800 shadow' : 'bg-blue-600 text-white'}`}>
        <p className="whitespace-pre-wrap">{message.text}</p>
        {message.isQuoteStep && message.quoteOptions && onQuoteSelect && (
          <div className="mt-4 flex flex-wrap gap-2">
            {message.quoteOptions.map(option => (
              <button
                key={option.value}
                onClick={() => onQuoteSelect(option)}
                className="px-3 py-1.5 text-sm font-semibold bg-blue-100 text-blue-800 rounded-full hover:bg-blue-200 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600 transition-colors"
              >
                {option.label}
              </button>
            ))}
          </div>
        )}
        {message.finalQuote && (
          <div className="mt-4 p-4 border-t border-blue-500 dark:border-blue-400">
            <p className="font-bold text-lg">概算費用: {message.finalQuote.cost}</p>
            <p className="text-sm mt-1">備考: {message.finalQuote.remarks}</p>
          </div>
        )}
      </div>
    </div>
  );
};

const ChatInput: React.FC<{ onSend: (text: string) => void; isLoading: boolean; onNewChat: () => void; }> = ({ onSend, isLoading, onNewChat }) => {
  const [text, setText] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim() && !isLoading) {
      onSend(text.trim());
      setText('');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="p-4 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
      <div className="flex items-center space-x-3">
        <button
          type="button"
          onClick={onNewChat}
          className="p-3 bg-gray-200 text-gray-600 rounded-full hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600 transition-colors"
          aria-label="新しいチャット"
        >
          {ICONS.newChat}
        </button>
        <input
          type="text"
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder="メッセージを入力..."
          className="flex-1 w-full px-4 py-2 bg-gray-100 dark:bg-gray-700 border border-transparent rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500"
          disabled={isLoading}
        />
        <button
          type="submit"
          disabled={isLoading || !text.trim()}
          className="p-3 bg-blue-600 text-white rounded-full hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-transform duration-200 hover:scale-110"
          aria-label="送信"
        >
          {isLoading ? ICONS.spinner : ICONS.send}
        </button>
      </div>
    </form>
  );
};

const ChatPage: React.FC<{
  messages: Message[];
  isLoading: boolean;
  onSend: (text: string) => void;
  onQuoteSelect: (option: QuoteOption) => void;
  onNewChat: () => void;
}> = ({ messages, isLoading, onSend, onQuoteSelect, onNewChat }) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        {messages.map(msg => (
          <ChatMessage key={msg.id} message={msg} onQuoteSelect={onQuoteSelect} />
        ))}
        {isLoading && messages[messages.length - 1]?.sender === 'user' && (
           <div className="flex items-start gap-3 my-4">
             <div className="p-2 rounded-full bg-blue-200 dark:bg-blue-800 text-blue-600 dark:text-blue-300">{ICONS.bot}</div>
             <div className="max-w-lg p-4 rounded-xl bg-white dark:bg-gray-800 shadow flex items-center">
                <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce [animation-delay:-0.15s] mx-1"></div>
                <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce"></div>
             </div>
           </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      <ChatInput onSend={onSend} isLoading={isLoading} onNewChat={onNewChat} />
    </div>
  );
};

// ========= Admin Page Components =========

const KnowledgeManager: React.FC<{ 
  sources: KnowledgeSource[]; 
  onAddSource: (source: KnowledgeSource) => void;
  onAddSources: (sources: KnowledgeSource[]) => void;
}> = ({ sources, onAddSource, onAddSources }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const faqCsvInputRef = useRef<HTMLInputElement>(null);
  const [faqQuestion, setFaqQuestion] = useState('');
  const [faqAnswer, setFaqAnswer] = useState('');

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const newFile: KnowledgeSource = { id: `ks-${Date.now()}`, type: 'file', name: file.name, status: 'Pending', createdAt: new Date().toISOString().split('T')[0] };
      onAddSource(newFile);
    }
    if(fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleAddFaq = () => {
    if (!faqQuestion.trim() || !faqAnswer.trim()) {
      alert('質問と回答の両方を入力してください。');
      return;
    }
    const newFaq: KnowledgeSource = {
      id: `faq-${Date.now()}`,
      type: 'faq',
      name: faqQuestion.trim(),
      status: 'Pending',
      createdAt: new Date().toISOString().split('T')[0],
    };
    onAddSource(newFaq);
    setFaqQuestion('');
    setFaqAnswer('');
    alert('FAQがナレッジソースとして追加されました。');
  };

  const handleFaqCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const csvText = event.target?.result as string;
      if (!csvText) return;

      const newFaqs: KnowledgeSource[] = [];
      const lines = csvText.trim().split('\n');
      
      const startLine = (lines[0].toLowerCase().includes('質問') || lines[0].toLowerCase().includes('question')) ? 1 : 0;

      for (let i = startLine; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        
        const parts = line.split(',');
        const question = parts[0]?.trim().replace(/^"|"$/g, '');
        const answer = parts.slice(1).join(',').trim().replace(/^"|"$/g, '');

        if (question && answer) {
          newFaqs.push({
            id: `faq-csv-${Date.now()}-${i}`,
            type: 'faq',
            name: question,
            status: 'Pending',
            createdAt: new Date().toISOString().split('T')[0],
          });
        }
      }

      if (newFaqs.length > 0) {
        onAddSources(newFaqs);
        alert(`${newFaqs.length}件のFAQがCSVから一括登録されました。`);
      } else {
        alert('CSVから有効なFAQを読み込めませんでした。形式が「質問,回答」となっているか確認してください。');
      }
    };
    reader.readAsText(file, 'utf-8');

    if (faqCsvInputRef.current) faqCsvInputRef.current.value = '';
  };

  return (
    <Card>
      <div className="p-6">
        <h3 className="text-xl font-bold mb-6">ナレッジ管理</h3>
        
        <div className="pb-6 border-b border-gray-200 dark:border-gray-700">
            <h4 className="text-lg font-semibold mb-4">ソースの追加</h4>
            <div className="flex flex-wrap gap-4">
                <input type="file" ref={fileInputRef} onChange={handleFileSelect} className="hidden" />
                <Button onClick={() => fileInputRef.current?.click()}>
                    {ICONS.upload} ファイルをアップロード
                </Button>
                <Button onClick={() => alert('外部連携設定はモックです。')}>
                    外部連携を設定
                </Button>
                <input type="file" ref={faqCsvInputRef} onChange={handleFaqCsvUpload} className="hidden" accept=".csv" />
                <Button onClick={() => faqCsvInputRef.current?.click()}>
                    {ICONS.upload} FAQをCSVで一括登録
                </Button>
            </div>
        </div>

        <div className="py-6 border-b border-gray-200 dark:border-gray-700">
          <h4 className="text-lg font-semibold mb-4">手動でFAQを追加</h4>
          <div className="space-y-4">
            <div>
              <label htmlFor="faq-question" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">質問</label>
              <textarea
                id="faq-question"
                rows={2}
                className="w-full p-2 border rounded-md bg-gray-50 dark:bg-gray-700 dark:border-gray-600 focus:ring-blue-500 focus:border-blue-500"
                placeholder="例：製品の保証期間は？"
                value={faqQuestion}
                onChange={(e) => setFaqQuestion(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="faq-answer" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">回答</label>
              <textarea
                id="faq-answer"
                rows={3}
                className="w-full p-2 border rounded-md bg-gray-50 dark:bg-gray-700 dark:border-gray-600 focus:ring-blue-500 focus:border-blue-500"
                placeholder="例：ご購入から1年間です。"
                value={faqAnswer}
                onChange={(e) => setFaqAnswer(e.target.value)}
              />
            </div>
            <Button onClick={handleAddFaq}>FAQを登録</Button>
          </div>
        </div>

        <div className="pt-6">
          <h4 className="text-lg font-semibold mb-4">現在のナレッジソース</h4>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="border-b dark:border-gray-700">
                <tr>
                  <th className="p-2">名前</th>
                  <th className="p-2">タイプ</th>
                  <th className="p-2">ステータス</th>
                  <th className="p-2">登録日</th>
                </tr>
              </thead>
              <tbody>
                {sources.map(source => (
                  <tr key={source.id} className="border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <td className="p-2 font-medium">{source.name}</td>
                    <td className="p-2 capitalize">{source.type}</td>
                    <td className="p-2">
                      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${source.status === 'Synced' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300'}`}>
                        {source.status}
                      </span>
                    </td>
                    <td className="p-2 text-sm text-gray-500 dark:text-gray-400">{source.createdAt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Card>
  );
};

const ScenarioManager: React.FC<{ data: QuoteDataRow[]; onSync: (data: QuoteDataRow[]) => void; }> = ({ data, onSync }) => {
  const [csvText, setCsvText] = useState('');

  const parseCsvToQuoteData = (csv: string): QuoteDataRow[] => {
    const lines = csv.trim().split('\n');
    if (lines.length < 2) return [];
    return lines.slice(1).map(line => {
      const values = line.split(',').map(v => v.trim().replace(/"/g, ''));
      return { category: values[0] || '', product: values[1] || '', repair: values[2] || '', cost: values[3] || '', remarks: values[4] || '' };
    });
  };

  const handleSync = () => {
    const newData = parseCsvToQuoteData(csvText);
    if (newData.length > 0) {
      onSync(newData);
      alert(`${newData.length}件の見積もりデータが同期されました。`);
    } else {
      alert('有効なデータが見つかりませんでした。CSV形式を確認してください。');
    }
  };

  const buildTree = (rows: QuoteDataRow[]) => {
    const tree: any = {};
    rows.forEach(row => {
      if (!tree[row.category]) tree[row.category] = {};
      if (!tree[row.category][row.product]) tree[row.category][row.product] = {};
      tree[row.category][row.product][row.repair] = { cost: row.cost, remarks: row.remarks };
    });
    return tree;
  };
  const treeData = buildTree(data);

  const TreeView: React.FC<{ data: any; level?: number }> = ({ data, level = 0 }) => (
    <ul className={level > 0 ? 'pl-6' : ''}>
      {Object.keys(data).map(key => (
        <li key={key} className="my-1">
          <span className="font-semibold">{key}</span>
          {typeof data[key] === 'object' && !data[key].cost && <TreeView data={data[key]} level={level + 1} />}
        </li>
      ))}
    </ul>
  );

  return (
    <Card>
      <div className="p-4">
        <h3 className="text-lg font-semibold mb-4">シナリオ管理</h3>
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">スプレッドシートからコピーしたCSVデータを貼り付け</label>
          <textarea
            rows={5}
            className="w-full p-2 border rounded-md bg-gray-50 dark:bg-gray-700 dark:border-gray-600"
            placeholder="層1:カテゴリ,層2:製品・品目,層3:修理内容,概算費用,備考..."
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
          />
          <Button onClick={handleSync} className="mt-2">
            {ICONS.sync} 同期
          </Button>
        </div>
        <div className="p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
          <h4 className="font-semibold mb-2">同期された階層プレビュー</h4>
          <TreeView data={treeData} />
        </div>
      </div>
    </Card>
  );
};

const AdminPage: React.FC<{
  knowledgeSources: KnowledgeSource[];
  onAddSource: (source: KnowledgeSource) => void;
  onAddSources: (sources: KnowledgeSource[]) => void;
  quoteData: QuoteDataRow[];
  onQuoteDataSync: (data: QuoteDataRow[]) => void;
}> = ({ knowledgeSources, onAddSource, onAddSources, quoteData, onQuoteDataSync }) => {
  const [activeTab, setActiveTab] = useState<'knowledge' | 'scenario'>('knowledge');

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="mb-6 border-b border-gray-200 dark:border-gray-700">
        <nav className="-mb-px flex space-x-8" aria-label="Tabs">
          <button onClick={() => setActiveTab('knowledge')} className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'knowledge' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>
            ナレッジ管理
          </button>
          <button onClick={() => setActiveTab('scenario')} className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${activeTab === 'scenario' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}>
            シナリオ管理
          </button>
        </nav>
      </div>
      {activeTab === 'knowledge' && <KnowledgeManager sources={knowledgeSources} onAddSource={onAddSource} onAddSources={onAddSources} />}
      {activeTab === 'scenario' && <ScenarioManager data={quoteData} onSync={onQuoteDataSync} />}
    </div>
  );
};

// ========= Analysis Page Components =========

const ChatHistoryViewModal: React.FC<{ session: ChatSession | null; onClose: () => void; }> = ({ session, onClose }) => {
  if (!session) return null;

  return (
    <Modal isOpen={!!session} onClose={onClose} title={`チャット履歴: ${session.startTime}`}>
      <div className="max-h-[60vh] overflow-y-auto p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
        {session.messages.map(msg => (
          <ChatMessage key={msg.id} message={msg} />
        ))}
      </div>
      <div className="mt-6 flex justify-end">
        <Button onClick={onClose} className="bg-gray-200 text-gray-800 hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-200 dark:hover:bg-gray-500">
          閉じる
        </Button>
      </div>
    </Modal>
  );
};

const FaqModal: React.FC<{
  session: ChatSession | null;
  onClose: () => void;
  onSave: (faq: { q: string; a: string }) => void;
}> = ({ session, onClose, onSave }) => {
  const [summary, setSummary] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (session) {
      setIsLoading(true);
      const conversationText = session.messages.map(m => `${m.sender === 'user' ? 'ユーザー' : 'AI'}: ${m.text}`).join('\n');
      summarizeForFaq(conversationText).then(result => {
        setSummary(result);
        setIsLoading(false);
      });
    }
  }, [session]);

  const handleSave = () => {
    const qMatch = summary.match(/質問：([\s\S]+)回答：/);
    const aMatch = summary.match(/回答：([\s\S]+)/);
    if (qMatch && aMatch) {
      onSave({ q: qMatch[1].trim(), a: aMatch[1].trim() });
    } else {
      alert('「質問：」「回答：」の形式で保存してください。');
    }
  };

  return (
    <Modal isOpen={!!session} onClose={onClose} title="FAQ昇格">
      {isLoading ? (
        <div className="flex justify-center items-center h-40">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          <p className="ml-4">Geminiが対話を要約中...</p>
        </div>
      ) : (
        <div>
          <p className="mb-2 text-sm text-gray-600 dark:text-gray-400">Geminiによって生成されたFAQ候補です。必要に応じて編集してください。</p>
          <textarea
            value={summary}
            onChange={e => setSummary(e.target.value)}
            rows={10}
            className="w-full p-2 border rounded-md bg-gray-50 dark:bg-gray-700 dark:border-gray-600"
          />
          <div className="mt-4 flex justify-end space-x-3">
            <Button onClick={onClose} className="bg-gray-200 text-gray-800 hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-200 dark:hover:bg-gray-500">キャンセル</Button>
            <Button onClick={handleSave}>FAQとして登録</Button>
          </div>
        </div>
      )}
    </Modal>
  );
};

const AnalysisPage: React.FC<{
  history: ChatSession[];
  onPromote: (session: ChatSession) => void;
  onView: (session: ChatSession) => void;
}> = ({ history, onPromote, onView }) => {
  const downloadCsv = () => {
    let csvContent = "data:text/csv;charset=utf-8,セッションID,開始時刻,発言者,メッセージ\n";
    [...history].reverse().forEach(session => {
      session.messages.forEach(msg => {
        const row = [session.id, session.startTime, msg.sender, `"${msg.text.replace(/"/g, '""')}"`].join(',');
        csvContent += row + "\r\n";
      });
    });
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "chat_history.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <Card>
        <div className="p-4 flex justify-between items-center">
          <h3 className="text-lg font-semibold">問い合わせ履歴</h3>
          <Button onClick={downloadCsv}>
            {ICONS.download} CSVダウンロード
          </Button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="border-b dark:border-gray-700">
              <tr>
                <th className="p-3">開始時刻</th>
                <th className="p-3">最初の問い合わせ</th>
                <th className="p-3">操作</th>
              </tr>
            </thead>
            <tbody>
              {[...history].reverse().map(session => (
                <tr key={session.id} onClick={() => onView(session)} className="border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer">
                  <td className="p-3 text-sm text-gray-500 dark:text-gray-400">{session.startTime}</td>
                  <td className="p-3 font-medium">{session.messages[0]?.text.substring(0, 50)}...</td>
                  <td className="p-3">
                    <Button 
                      onClick={(e) => {
                        e.stopPropagation();
                        onPromote(session);
                      }} 
                      className="bg-green-500 hover:bg-green-600 text-sm py-1 px-3"
                    >
                      {ICONS.faq} FAQ昇格
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

// ========= Main App Component =========

export default function App() {
  const [currentPage, setCurrentPage] = useState<Page>('chat');
  const [messages, setMessages] = useLocalStorage<Message[]>('chat-messages', [BOT_GREETING_MESSAGE]);
  const [isLoading, setIsLoading] = useState(false);
  const [quoteState, setQuoteState] = useState<QuoteState>({ isActive: false, step: 0, selections: [] });
  const [knowledgeSources, setKnowledgeSources] = useLocalStorage<KnowledgeSource[]>('knowledge-sources', INITIAL_KNOWLEDGE_SOURCES);
  const [chatHistory, setChatHistory] = useLocalStorage<ChatSession[]>('chat-history', INITIAL_CHAT_HISTORY);
  const [quoteData, setQuoteData] = useLocalStorage<QuoteDataRow[]>('quote-data', INITIAL_QUOTE_SPREADSHEET_DATA);
  const [sessionToPromote, setSessionToPromote] = useState<ChatSession | null>(null);
  const [viewingSession, setViewingSession] = useState<ChatSession | null>(null);
  const [isDarkMode, setIsDarkMode] = useDarkMode();
  const [isAuthenticated, setIsAuthenticated] = useLocalStorage('isAdminAuthenticated', false);

  const archiveCurrentChat = useCallback(() => {
    if (messages.length > 1) {
      const newSession: ChatSession = {
        id: `session-${Date.now()}`,
        startTime: new Date().toLocaleString('ja-JP'),
        messages: messages,
      };
      setChatHistory(prev => [...prev, newSession]);
    }
  }, [messages, setChatHistory]);

  const handleNewChat = useCallback(() => {
    archiveCurrentChat();
    resetChatSession();
    setMessages([BOT_GREETING_MESSAGE]);
    setQuoteState({ isActive: false, step: 0, selections: [] });
  }, [archiveCurrentChat, setMessages]);

  const addMessage = (sender: 'user' | 'bot', text: string, options: Partial<Message> = {}) => {
    setMessages(prev => [...prev, { id: `msg-${Date.now()}-${Math.random()}`, sender, text, ...options }]);
  };

  const startQuoteFlow = useCallback(() => {
    setQuoteState({ isActive: true, step: 1, selections: [] });
    const categories = [...new Set(quoteData.map(d => d.category))];
    const options: QuoteOption[] = categories.map(c => ({ label: c, value: c }));
    addMessage('bot', 'カテゴリを選択してください。', { isQuoteStep: true, quoteOptions: options });
  }, [quoteData]);

  const handleSendMessage = useCallback(async (text: string) => {
    addMessage('user', text);
    
    if (text.includes('見積もり') && !quoteState.isActive) {
      startQuoteFlow();
      return;
    }

    setIsLoading(true);
    const currentBotMessageId = `msg-${Date.now()}`;
    addMessage('bot', '', { id: currentBotMessageId });

    try {
      await streamChatResponse(messages, text, (chunk) => {
        setMessages(prev => prev.map(m => 
          m.id === currentBotMessageId ? { ...m, text: m.text + chunk } : m
        ));
      });
    } catch (error) {
      console.error(error);
      setMessages(prev => prev.map(m => 
        m.id === currentBotMessageId ? { ...m, text: 'エラーが発生しました。' } : m
      ));
    } finally {
      setIsLoading(false);
    }
  }, [messages, quoteState.isActive, startQuoteFlow, setMessages]);

  const handleQuoteSelect = useCallback((option: QuoteOption) => {
    addMessage('user', option.label);
    const newSelections = [...quoteState.selections, option.value];
    const nextStep = quoteState.step + 1;

    if (nextStep === 2) { // Product selection
      setQuoteState({ isActive: true, step: nextStep, selections: newSelections });
      const products = [...new Set(quoteData.filter(d => d.category === newSelections[0]).map(d => d.product))];
      const options: QuoteOption[] = products.map(p => ({ label: p, value: p }));
      addMessage('bot', '製品を選択してください。', { isQuoteStep: true, quoteOptions: options });
    } else if (nextStep === 3) { // Repair selection
      setQuoteState({ isActive: true, step: nextStep, selections: newSelections });
      const repairs = [...new Set(quoteData.filter(d => d.category === newSelections[0] && d.product === newSelections[1]).map(d => d.repair))];
      const options: QuoteOption[] = repairs.map(r => ({ label: r, value: r }));
      addMessage('bot', '修理内容を選択してください。', { isQuoteStep: true, quoteOptions: options });
    } else if (nextStep === 4) { // Final quote
      const finalSelection = quoteData.find(d => d.category === newSelections[0] && d.product === newSelections[1] && d.repair === newSelections[2]);
      if (finalSelection) {
        addMessage('bot', '概算費用は以下の通りです。', { finalQuote: { cost: finalSelection.cost, remarks: finalSelection.remarks } });
      } else {
        addMessage('bot', '申し訳ありません、該当する見積もりが見つかりませんでした。');
      }
      setQuoteState({ isActive: false, step: 0, selections: [] });
    }
  }, [quoteState, quoteData]);

  const handleAddSource = (source: KnowledgeSource) => {
    setKnowledgeSources(prev => [...prev, source]);
  };

  const handleAddSources = (newSources: KnowledgeSource[]) => {
    setKnowledgeSources(prev => [...prev, ...newSources]);
  };

  const handlePromoteToFaq = (session: ChatSession) => {
    setSessionToPromote(session);
  };

  const handleViewSession = (session: ChatSession) => {
    setViewingSession(session);
  };

  const handleSaveFaq = ({ q, a }: { q: string; a: string }) => {
    const newFaq: KnowledgeSource = {
      id: `faq-${Date.now()}`,
      type: 'faq',
      name: q,
      status: 'Pending',
      createdAt: new Date().toISOString().split('T')[0],
    };
    handleAddSource(newFaq);
    setSessionToPromote(null);
    alert(`FAQ「${q}」がナレッジベースに追加されました。`);
  };

  const handleLoginSuccess = () => {
    setIsAuthenticated(true);
    setCurrentPage('admin');
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setCurrentPage('chat');
  };

  const renderPage = () => {
    const isProtectedRoute = currentPage === 'admin' || currentPage === 'analysis';

    if (isProtectedRoute && !isAuthenticated) {
        return <LoginPage onLoginSuccess={handleLoginSuccess} />;
    }

    switch (currentPage) {
      case 'admin':
        return <AdminPage 
                  knowledgeSources={knowledgeSources} 
                  onAddSource={handleAddSource} 
                  onAddSources={handleAddSources}
                  quoteData={quoteData} 
                  onQuoteDataSync={setQuoteData} 
                />;
      case 'analysis':
        return <AnalysisPage history={chatHistory} onPromote={handlePromoteToFaq} onView={handleViewSession} />;
      case 'chat':
      default:
        return <ChatPage messages={messages} isLoading={isLoading} onSend={handleSendMessage} onQuoteSelect={handleQuoteSelect} onNewChat={handleNewChat} />;
    }
 };

  return (
    <div className="h-screen w-screen flex flex-col bg-gray-100 dark:bg-gray-900">
      <Header 
        currentPage={currentPage} 
        onNavigate={setCurrentPage} 
        isDarkMode={isDarkMode} 
        toggleDarkMode={() => setIsDarkMode(!isDarkMode)}
        isAuthenticated={isAuthenticated}
        onLogout={handleLogout}
      />
      <main className="flex-1 overflow-hidden">
        {renderPage()}
      </main>
      <FaqModal session={sessionToPromote} onClose={() => setSessionToPromote(null)} onSave={handleSaveFaq} />
      <ChatHistoryViewModal session={viewingSession} onClose={() => setViewingSession(null)} />
    </div>
  );
}
