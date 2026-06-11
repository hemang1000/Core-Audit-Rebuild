import React, { useState, useRef, useEffect } from "react";
import { Layout } from "@/components/layout";
import { useAiQuery } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Bot, User, Send, Server, Loader2, Sparkles } from "lucide-react";
import { useUser } from "@clerk/react";

type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  relatedHosts?: string[];
};

export default function AiAssistant() {
  const { user } = useUser();
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'init',
      role: 'assistant',
      content: "Hello! I'm your AI monitoring assistant. You can ask me questions about your infrastructure, like:\n\n• Which hosts are currently offline?\n• What was the uptime for api.production.com last week?\n• Are there any active incidents?",
    }
  ]);
  const scrollRef = useRef<HTMLDivElement>(null);
  
  const aiQuery = useAiQuery();

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, aiQuery.isPending]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || aiQuery.isPending) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
    };
    
    setMessages(prev => [...prev, userMessage]);
    setInput("");

    aiQuery.mutate({ data: { question: userMessage.content } }, {
      onSuccess: (data) => {
        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          role: 'assistant',
          content: data.answer,
          relatedHosts: data.relatedHosts
        }]);
      },
      onError: (err) => {
        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          role: 'assistant',
          content: `Sorry, I encountered an error: ${err?.error || "Unable to process query."}`
        }]);
      }
    });
  };

  return (
    <Layout>
      <div className="p-6 md:p-8 max-w-4xl mx-auto h-[calc(100vh-theme(spacing.16))] md:h-screen flex flex-col py-8">
        <div className="mb-6 shrink-0">
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-emerald-500" />
            AI Assistant
          </h1>
          <p className="text-slate-400 text-sm mt-1">Query your infrastructure data in plain English</p>
        </div>

        <Card className="flex-1 bg-[#0f172a] border-slate-800 flex flex-col overflow-hidden shadow-2xl shadow-emerald-900/5">
          <div 
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 scroll-smooth"
          >
            {messages.map((msg) => (
              <div key={msg.id} className={`flex gap-4 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {msg.role === 'assistant' && (
                  <div className="w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center shrink-0 mt-1">
                    <Bot className="h-4 w-4 text-emerald-500" />
                  </div>
                )}
                
                <div className={`max-w-[85%] rounded-2xl p-4 ${
                  msg.role === 'user' 
                    ? 'bg-emerald-600 text-white rounded-tr-sm' 
                    : 'bg-[#1e293b] border border-slate-700 text-slate-200 rounded-tl-sm'
                }`}>
                  <div className="whitespace-pre-wrap leading-relaxed text-sm">
                    {msg.content}
                  </div>
                  
                  {msg.relatedHosts && msg.relatedHosts.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-slate-700/50 flex flex-wrap gap-2">
                      <span className="text-xs text-slate-400 w-full mb-1">Related Hosts:</span>
                      {msg.relatedHosts.map((host, i) => (
                        <div key={i} className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#0f172a] border border-slate-700 text-xs text-slate-300 font-mono">
                          <Server className="h-3 w-3 text-emerald-500" />
                          {host}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {msg.role === 'user' && (
                  <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0 mt-1 overflow-hidden">
                     {user?.imageUrl ? (
                       <img src={user.imageUrl} alt="User" className="w-full h-full object-cover" />
                     ) : (
                       <User className="h-4 w-4 text-slate-400" />
                     )}
                  </div>
                )}
              </div>
            ))}
            
            {aiQuery.isPending && (
              <div className="flex gap-4 justify-start">
                <div className="w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center shrink-0 mt-1">
                  <Bot className="h-4 w-4 text-emerald-500" />
                </div>
                <div className="bg-[#1e293b] border border-slate-700 rounded-2xl rounded-tl-sm p-4 flex items-center gap-3">
                  <Loader2 className="h-4 w-4 text-emerald-500 animate-spin" />
                  <span className="text-slate-400 text-sm">Analyzing infrastructure data...</span>
                </div>
              </div>
            )}
          </div>

          <div className="p-4 bg-[#020617] border-t border-slate-800 shrink-0">
            <form onSubmit={handleSubmit} className="flex gap-2">
              <Input 
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about offline hosts, response times, or incidents..." 
                className="bg-[#0f172a] border-slate-700 text-white focus-visible:ring-emerald-500 h-12"
                disabled={aiQuery.isPending}
              />
              <Button 
                type="submit" 
                disabled={!input.trim() || aiQuery.isPending}
                className="h-12 w-12 shrink-0 bg-emerald-600 hover:bg-emerald-500 text-white"
                size="icon"
              >
                <Send className="h-5 w-5" />
              </Button>
            </form>
          </div>
        </Card>
      </div>
    </Layout>
  );
}
