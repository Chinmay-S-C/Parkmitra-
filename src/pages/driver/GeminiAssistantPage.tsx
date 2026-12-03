import React, { useState } from 'react';
import { Bot, Globe2, Send, Sparkles } from 'lucide-react';
import { useParkMitra } from '../../context/ParkMitraContext';
import { getMultilingualAssistantReply } from '../../services/parkLogic';
import type { SupportedLanguage } from '../../types';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  lang: SupportedLanguage;
}

const QUICK_PROMPTS: Record<SupportedLanguage, string[]> = {
  en: [
    'Best ParkFit space in Kasba Peth?',
    'Find parking near FC Road for SUV',
    'How does Actual-Time billing work?',
    'I need ParkRescue emergency parking',
  ],
  hi: [
    'कसबा पेठ में सबसे अच्छी पार्किंग कौन सी है?',
    'FC Road के पास पार्किंग बताओ',
    'Actual-Time किराया कैसे जुड़ता है?',
    'मुझे तुरंत ParkRescue मदद चाहिए',
  ],
  mr: [
    'कसबा पेठ मध्ये गाडीसाठी सुरक्षित जागा सुचवा',
    'FC Road जवळ पार्किंग कुठे मिळेल?',
    'Actual-Time बिलिंगचे दर कसे असतात?',
    'मला तात्काळ ParkRescue मदत हवी आहे',
  ],
};

export function GeminiAssistantPage() {
  const { currentUser, listings, bookings, defaultVehicle, setLanguage } = useParkMitra();
  const lang: SupportedLanguage = currentUser?.preferredLanguage ?? 'en';

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      sender: 'assistant',
      lang,
      text:
        lang === 'hi'
          ? 'नमस्ते! मैं ParkMitra Gemini Assistant हूँ। पुणे में आपकी गाड़ी के लिए सही पार्किंग और किराया जानने के लिए पूछें।'
          : lang === 'mr'
            ? 'नमस्कार! मी ParkMitra Gemini Assistant आहे. पुण्यात तुमच्या गाडीसाठी अचूक पार्किंग शोधण्यासाठी मला विचारा.'
            : 'Namaskar! I am your Multilingual ParkMitra Gemini Assistant. Ask me about Pune parking spaces, ParkFit compatibility, LaneIQ roads, or Actual-Time billing in English, Hindi, or Marathi.',
    },
  ]);
  const [input, setInput] = useState('');

  const sendPrompt = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const activeBooking = bookings.find(
      (b) => b.driverId === currentUser?.uid && b.status === 'checked-in'
    );

    const reply = getMultilingualAssistantReply(trimmed, lang, {
      listings,
      vehicle: defaultVehicle,
      userId: currentUser?.uid,
      activeBooking,
    });

    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: 'user', text: trimmed, lang },
      { id: `a-${Date.now() + 1}`, sender: 'assistant', text: reply, lang },
    ]);
    setInput('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendPrompt(input);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-navy-900 to-teal-600 text-white shadow">
            <Bot className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-extrabold text-navy-900">
              Multilingual Gemini Assistant
            </h1>
            <p className="text-xs text-slate-600">
              Grounded in live Pune spaces &amp; your {defaultVehicle?.name ?? 'vehicle'} profile.
            </p>
          </div>
        </div>

        {/* Language Switcher */}
        <div className="inline-flex items-center gap-1 rounded-2xl border border-slate-200 bg-white p-1 shadow-sm">
          <Globe2 className="ml-2 h-4 w-4 text-teal-600" />
          {(
            [
              { code: 'en', label: 'English' },
              { code: 'hi', label: 'हिंदी' },
              { code: 'mr', label: 'मराठी' },
            ] as { code: SupportedLanguage; label: string }[]
          ).map((item) => (
            <button
              key={item.code}
              type="button"
              onClick={() => setLanguage(item.code)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                lang === item.code
                  ? 'bg-navy-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Chat Container */}
      <div className="rounded-3xl border border-slate-200 bg-white shadow-sm overflow-hidden flex flex-col h-[520px]">
        <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-slate-50/60">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
                  m.sender === 'user'
                    ? 'bg-navy-900 text-white rounded-br-sm'
                    : 'bg-white text-slate-800 border border-slate-200 rounded-bl-sm'
                }`}
              >
                {m.sender === 'assistant' && (
                  <div className="mb-1 flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-teal-700">
                    <Sparkles className="h-3 w-3" /> ParkMitra AI ({m.lang.toUpperCase()})
                  </div>
                )}
                {m.text}
              </div>
            </div>
          ))}
        </div>

        {/* Quick Prompts */}
        <div className="border-t border-slate-100 bg-white px-4 pt-3 pb-2 flex gap-2 overflow-x-auto">
          {QUICK_PROMPTS[lang].map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => sendPrompt(p)}
              className="shrink-0 rounded-full border border-teal-200 bg-teal-50/70 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100 transition"
            >
              {p}
            </button>
          ))}
        </div>

        <form
          onSubmit={handleSubmit}
          className="border-t border-slate-200 bg-white p-3 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              lang === 'hi'
                ? 'पुणे में पार्किंग के बारे में पूछें...'
                : lang === 'mr'
                  ? 'पुण्यातील पार्किंगबद्दल विचारा...'
                  : 'Ask in English, Hindi, or Marathi...'
            }
            className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-700 transition"
          >
            <Send className="h-4 w-4" />
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
