import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  MessageSquare,
  X,
  Send,
  RotateCcw,
  Trash2,
  ChevronLeft,
  Bot,
  Sparkles,
  HelpCircle,
  Layout,
  Shield,
  Database,
  Info,
  IndianRupee
} from 'lucide-react';

const ANSWER_REGISTRY = {
  vcn: {
    q: 'What do acronyms like VCN mean?',
    a: 'VCN (Vessel Call Number): Unique trip token generated per distinct voyage instance. Party Name: Corporate shipping agency responsible for invoice clearance pipelines.',
  },
  drill: {
    q: 'How do I drill down or clear filters?',
    a: "Drill Down: Click any slice inside the 'Vessel Type Mix' donut chart. The layout adapts automatically. To reset, use the '🔄 Reset Global Filters' button above the main metrics block.",
  },

  rev_sources: {
    q: 'What are the primary sources of revenue tracked?',
    a: 'Revenue is split across two core operational metrics: vessel-based charges (berthing, wharfage, pilotage, etc.) and shore/land-based cargo processing handling tariffs.',
  },
  rev_breakdown: {
    q: 'How do I view revenue breakdowns by agents and tariffs?',
    a: "Clearance volumes and tariff breakdown details are mapped under the 'Revenue' tab in the sidebar. This tab displays tables ranking top charges and top shipping agents by clearance volume.",
  },
  berth_rev: {
    q: 'Where can I find berth allocation revenue logs?',
    a: "Detailed berth revenue distributions, including top ranked berths and cumulative invoicing timelines, are displayed under the 'Analytics' tab inside the sidebar layout.",
  },

  rls: {
    q: 'Why am I only seeing subset data rows?',
    a: null, // Dynamic — injected at runtime
  },
  hashing: {
    q: 'How are my login passwords stored?',
    a: 'Credentials are run locally through an irreversible SHA-256 signature wrapper pipeline, producing an irreversible 64-character hash signature on disk.',
  },
  update_pin: {
    q: 'Where do I update my access PIN?',
    a: 'Navigate directly into Tab 3: 🛡️ Security form panel inside the primary dashboard layout cluster to modify active authentication codes.',
  },
  ingest: {
    q: 'How do I ingest new FY sheets?',
    a: null, // Dynamic — admin check
  },
  schema: {
    q: 'What schemas do uploaded files require?',
    a: "The data extraction engine ignores meta-headers, reading matrices from index row 7. The sheet must provide an exact column header named 'Invoice Amount'.",
  },
  pins_log: {
    q: 'Where are client access PINs generated?',
    a: null, // Dynamic — admin check
  },
};

const NAV_NODES = {
  main: {
    label: 'Main Menu',
    buttons: [
      { label: 'UI & Interactive Filtering Queries', target: 'ui_queries', icon: Layout },
      { label: 'Revenue & Operations Inquiries', target: 'rev_queries', icon: IndianRupee },
      { label: 'Security & Row-Level Isolation', target: 'sec_queries', icon: Shield },
      { label: 'Administrative Ingestion (ETL)', target: 'admin_queries', icon: Database },
    ],
  },
  ui_queries: {
    label: 'UI & Filtering',
    back: 'main',
    buttons: [
      { label: ANSWER_REGISTRY.vcn.q, key: 'vcn' },
      { label: ANSWER_REGISTRY.drill.q, key: 'drill' },
    ],
  },
  rev_queries: {
    label: 'Revenue & Operations',
    back: 'main',
    buttons: [
      { label: ANSWER_REGISTRY.rev_sources.q, key: 'rev_sources' },
      { label: ANSWER_REGISTRY.rev_breakdown.q, key: 'rev_breakdown' },
      { label: ANSWER_REGISTRY.berth_rev.q, key: 'berth_rev' },
    ],
  },
  sec_queries: {
    label: 'Security & RLS',
    back: 'main',
    buttons: [
      { label: ANSWER_REGISTRY.rls.q, key: 'rls' },
      { label: ANSWER_REGISTRY.hashing.q, key: 'hashing' },
      { label: ANSWER_REGISTRY.update_pin.q, key: 'update_pin' },
    ],
  },
  admin_queries: {
    label: 'Admin & ETL',
    back: 'main',
    buttons: [
      { label: ANSWER_REGISTRY.ingest.q, key: 'ingest' },
      { label: ANSWER_REGISTRY.schema.q, key: 'schema' },
      { label: ANSWER_REGISTRY.pins_log.q, key: 'pins_log' },
    ],
  },
};

const KEYWORD_MAP = [
  { pattern: /vcn|party|acronym/i, key: 'vcn' },
  { pattern: /drill|filter|clear|chart/i, key: 'drill' },
  { pattern: /rls|subset|row|tenant|isolation/i, key: 'rls' },
  { pattern: /hash|crypto|store|password/i, key: 'hashing' },
  { pattern: /update|change|pin|credentials/i, key: 'update_pin' },
  { pattern: /ingest|add|financial|fy/i, key: 'ingest' },
  { pattern: /schema|format|column|row 7/i, key: 'schema' },
  { pattern: /log|registry|map|generate/i, key: 'pins_log' },
  { pattern: /source|charge|operational|revenue/i, key: 'rev_sources' },
  { pattern: /breakdown|agent|tariff/i, key: 'rev_breakdown' },
  { pattern: /berth|cumulative/i, key: 'berth_rev' },
];

export default function CPAIChat() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'Admin';
  const [isOpen, setIsOpen] = useState(false);
  const [activeNode, setActiveNode] = useState('main');
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const dialogueRef = useRef(null);

  useEffect(() => {
    if (dialogueRef.current) {
      dialogueRef.current.scrollTop = dialogueRef.current.scrollHeight;
    }
  }, [messages, activeNode, isOpen]);

  function getAnswer(key) {
    switch (key) {
      case 'rls':
        return `The architecture implements server-side Row-Level Security (RLS) evaluated against your active session role context: ${user?.role || 'Unknown'}. System routines isolate rows to prevent multi-tenant cargo visibility leakage.`;
      case 'ingest':
        return isAdmin
          ? 'Authorized: Access Tab 4: Control Panel to parse Excel sheets directly into tables.'
          : 'Access Restricted: Administrative permissions required.';
      case 'pins_log':
        return isAdmin
          ? 'Authorized: Scroll down inside Tab 4: Control Panel to query the global access control registry maps.'
          : 'Access Restricted: Administrator credentials required.';
      default:
        return ANSWER_REGISTRY[key]?.a || 'Information not available.';
    }
  }

  function addMessages(userText, botText) {
    setMessages((prev) => [
      ...prev,
      { from: 'user', text: userText },
      { from: 'bot', text: botText },
    ]);
  }

  function handleQuestionClick(key) {
    const question = ANSWER_REGISTRY[key]?.q || key;
    const answer = getAnswer(key);
    addMessages(question, answer);
  }

  function handleNavClick(target) {
    setActiveNode(target);
  }

  function handleSend() {
    const text = inputText.trim();
    if (!text) return;
    setInputText('');

    let matchedKey = null;
    for (const mapping of KEYWORD_MAP) {
      if (mapping.pattern.test(text)) {
        matchedKey = mapping.key;
        break;
      }
    }

    if (matchedKey) {
      const answer = getAnswer(matchedKey);
      addMessages(text, answer);
    } else {
      addMessages(
        text,
        "I couldn't match your query to a known topic. Please use the navigation buttons above or try keywords like: VCN, drill, RLS, password, PIN, ingest, schema, log, revenue, agents, berths."
      );
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSend();
    }
  }

  function clearChat() {
    setMessages([]);
    setActiveNode('main');
  }

  const node = NAV_NODES[activeNode];

  return (
    <>
      {/* Launcher Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 w-14 h-14 rounded-full bg-gradient-to-br from-[#14506e] to-[#003366] text-white shadow-xl hover:shadow-[0_8px_30px_rgba(20,80,110,0.5)] flex items-center justify-center z-50 transition-all duration-300 transform hover:-translate-y-1 group"
          title="Open CPAI Chat"
        >
          <MessageSquare className="w-6 h-6 transition-transform duration-300 group-hover:scale-110" />
          <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-orange-500"></span>
          </span>
        </button>
      )}

      {/* Chat Card */}
      {isOpen && (
        <div
          className="fixed bottom-6 right-6 w-[420px] h-[600px] bg-white border border-slate-100 rounded-3xl shadow-2xl flex flex-col overflow-hidden z-50 transition-all duration-300 ease-out origin-bottom-right animate-fadeInUp"
          style={{
            animation: 'fadeInUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-[#003366] via-[#14506e] to-[#00509d] text-white px-5 py-4 flex items-center justify-between shadow-sm flex-shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="bg-white/10 p-1.5 rounded-lg">
                <Bot className="w-5 h-5 text-orange-400 animate-pulse" />
              </div>
              <div>
                <h3 className="font-bold text-sm leading-tight flex items-center gap-1.5">
                  Chat Assistant
                  <Sparkles className="w-3.5 h-3.5 text-orange-300" />
                </h3>
                <p className="text-[10px] text-sky-200/90 font-medium">Virtual Operations Guide</p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="bg-white/10 hover:bg-white/20 text-white rounded-lg p-1.5 transition-colors duration-200 focus:outline-none"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Dialogue Area */}
          <div
            ref={dialogueRef}
            className="flex-1 overflow-y-auto p-4 bg-slate-50/60 custom-scrollbar flex flex-col gap-4"
          >
            {/* Welcome Message */}
            <div className="bg-white border-l-4 border-orange-500 rounded-2xl rounded-tl-none p-3.5 shadow-sm text-slate-600 text-xs leading-relaxed flex flex-col gap-1.5">
              <p>
                Welcome back, <strong className="text-slate-800">{user?.username || 'User'}</strong>!
              </p>
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#14506e] bg-sky-50 px-2 py-0.5 rounded-md w-max">
                <Shield className="w-3 h-3" />
                Role: {user?.role || 'Guest'}
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Select a guide topic below or ask your query in the input field.
              </p>
            </div>

            {/* Navigation Buttons */}
            <div className="flex flex-col gap-2">
              {node.back && (
                <button
                  onClick={() => handleNavClick(node.back)}
                  className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 font-bold transition-colors w-max px-1 py-0.5"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Back to Main Menu
                </button>
              )}
              
              <div className="flex flex-col gap-1.5">
                {node.buttons.map((btn, i) => {
                  const BtnIcon = btn.icon;
                  return btn.target ? (
                    <button
                      key={i}
                      onClick={() => handleNavClick(btn.target)}
                      className="w-full flex items-center justify-between text-left text-xs font-bold bg-white text-[#003366] hover:bg-sky-50 hover:text-[#00509d] border border-sky-100/80 rounded-xl px-4 py-3 shadow-sm hover:shadow-md transition-all duration-200 transform hover:-translate-y-[1px]"
                    >
                      <span className="flex items-center gap-2">
                        {BtnIcon && <BtnIcon className="w-4 h-4 text-orange-400" />}
                        {btn.label}
                      </span>
                      <span className="text-[10px] text-slate-400 font-bold">Explore →</span>
                    </button>
                  ) : (
                    <button
                      key={i}
                      onClick={() => handleQuestionClick(btn.key)}
                      className="w-full text-left text-xs font-semibold bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 border border-slate-100 rounded-xl px-4 py-3 shadow-sm hover:shadow-md transition-all duration-200 flex items-start gap-2.5"
                    >
                      <HelpCircle className="w-4 h-4 text-sky-500 flex-shrink-0 mt-0.5" />
                      <span className="leading-normal">{btn.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Message History */}
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`flex w-full ${msg.from === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] px-4 py-3 rounded-2xl text-xs leading-relaxed shadow-sm ${
                    msg.from === 'user'
                      ? 'bg-gradient-to-br from-[#14506e] to-[#003366] text-white rounded-tr-none font-medium'
                      : 'bg-white text-slate-700 border border-slate-100 rounded-tl-none font-normal'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}
          </div>

          {/* Pill Shelf */}
          <div className="flex gap-2 px-4 py-2 border-t border-slate-100 bg-white flex-shrink-0">
            <button
              onClick={() => setActiveNode('main')}
              className="flex items-center gap-1.5 bg-slate-50 hover:bg-slate-100 text-slate-500 hover:text-slate-700 border border-slate-200/50 rounded-full px-3 py-1.5 text-[11px] font-bold transition-all"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Main Menu
            </button>
            <button
              onClick={clearChat}
              className="flex items-center gap-1.5 bg-slate-50 hover:bg-slate-100 text-slate-500 hover:text-slate-700 border border-slate-200/50 rounded-full px-3 py-1.5 text-[11px] font-bold transition-all"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Chat
            </button>
          </div>

          {/* Input Dock */}
          <div className="flex items-center gap-2 p-3 border-t border-slate-100 bg-white flex-shrink-0">
            <input
              type="text"
              placeholder="Ask a question..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              className="flex-1 bg-slate-50 border border-slate-200 text-xs rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-[#14506e] focus:border-transparent transition-all placeholder:text-slate-400"
            />
            <button
              onClick={handleSend}
              disabled={!inputText.trim()}
              className="bg-[#14506e] hover:bg-[#00509d] text-white p-3 rounded-xl transition-colors duration-200 shadow-md hover:shadow-lg disabled:opacity-50 disabled:pointer-events-none"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Keyframe Animation */}
      <style>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px) scale(0.95);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
      `}</style>
    </>
  );
}
