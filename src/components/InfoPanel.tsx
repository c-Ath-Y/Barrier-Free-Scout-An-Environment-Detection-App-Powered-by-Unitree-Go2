import React, { useState, useRef, useEffect } from 'react';
import { ArchNode, ChatMessage } from '../types';
import { X, Send, Bot, User, Sparkles } from 'lucide-react';
import { sendMessageToGemini } from '../services/geminiService';

interface Props {
  selectedNode: ArchNode | null;
  onClose: () => void;
}

const InfoPanel: React.FC<Props> = ({ selectedNode, onClose }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'model', text: 'Hello! I am your ROS2 Architecture Assistant. Select a node to learn more, or ask me how to optimize this Go2 robot system.' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom of chat
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Contextual Greeting when node changes
  useEffect(() => {
    if (selectedNode) {
        // Optional: Trigger a specific explanation about the node from AI automatically
        // For now, we just keep the chat persistent or reset if desired. 
        // Let's add a small system note to chat without clearing history.
        // setMessages(prev => [...prev, { role: 'model', text: `You selected: ${selectedNode.label}. How can I help with this component?` }]);
    }
  }, [selectedNode]);

  const handleSend = async () => {
    if (!input.trim()) return;
    
    const userMsg = input;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsLoading(true);

    // Prepare history for API (formatting)
    const history = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
    }));
    
    // Inject context about the selected node if available
    let prompt = userMsg;
    if (selectedNode) {
        prompt = `[Context: User has selected ${selectedNode.label} - ${selectedNode.description}] ${userMsg}`;
    }

    const response = await sendMessageToGemini(history, prompt);
    
    setMessages(prev => [...prev, { role: 'model', text: response || "I'm having trouble connecting right now." }]);
    setIsLoading(false);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-full bg-ros-panel border-l border-slate-700 shadow-xl">
      {/* Header */}
      <div className="p-4 border-b border-slate-700 flex justify-between items-center bg-ros-dark">
        <h2 className="text-lg font-bold flex items-center gap-2 text-white">
          <Sparkles className="w-5 h-5 text-yellow-400" />
          AI Architect
        </h2>
        <button onClick={onClose} className="p-1 hover:bg-slate-700 rounded text-slate-400 hover:text-white">
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Selected Node Details */}
      {selectedNode && (
        <div className="p-4 bg-slate-800/50 border-b border-slate-700">
          <h3 className="text-emerald-400 font-mono text-sm uppercase mb-1">Active Selection</h3>
          <h4 className="text-xl font-bold text-white mb-2">{selectedNode.label}</h4>
          <p className="text-slate-300 text-sm leading-relaxed">
            {selectedNode.description}
          </p>
        </div>
      )}

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4" ref={scrollRef}>
        {messages.map((msg, idx) => (
          <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] rounded-lg p-3 text-sm ${
              msg.role === 'user' 
                ? 'bg-blue-600 text-white rounded-br-none' 
                : 'bg-slate-700 text-slate-200 rounded-bl-none'
            }`}>
               {msg.role === 'model' && <Bot className="w-4 h-4 mb-1 text-slate-400 inline-block mr-2" />}
               {msg.text}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
             <div className="bg-slate-700 text-slate-200 rounded-lg rounded-bl-none p-3 text-sm flex items-center gap-2">
                <Bot className="w-4 h-4 text-slate-400" />
                <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></span>
                <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-75"></span>
                <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-150"></span>
             </div>
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="p-4 border-t border-slate-700 bg-ros-dark">
        <div className="flex items-center gap-2 bg-slate-800 rounded-lg p-2 border border-slate-600 focus-within:border-blue-500 transition-colors">
          <input
            type="text"
            className="flex-1 bg-transparent text-white outline-none placeholder-slate-500 text-sm"
            placeholder={selectedNode ? `Ask about ${selectedNode.label}...` : "Ask about the architecture..."}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyPress}
          />
          <button 
            onClick={handleSend}
            disabled={isLoading || !input.trim()}
            className="p-2 bg-blue-600 hover:bg-blue-500 rounded text-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
        <div className="mt-2 text-xs text-slate-500 text-center">
          Gemini 2.5 Flash • Optimized for Systems Engineering
        </div>
      </div>
    </div>
  );
};

export default InfoPanel;
