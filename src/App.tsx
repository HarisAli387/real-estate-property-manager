import React, { useState, useRef, useEffect } from "react";
import { Send, Home, MapPin, BedDouble, Bath, Calendar, CheckCircle2, User, Bot, Loader2, Sparkles } from "lucide-react";
import { cn } from "./lib/utils";
import { properties as allProperties, Property } from "./data/properties";

type MessageRole = "user" | "model" | "system";

interface Message {
  role: MessageRole;
  text: string;
}

export default function App() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "model",
      text: "Hello! I'm your AI Real Estate Assistant. Are you looking to buy a home? To get started, what is your budget and where are you looking to live?",
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [displayedProperties, setDisplayedProperties] = useState<Property[]>([]);
  const [scheduleSuccess, setScheduleSuccess] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (e?: React.FormEvent, customMessage?: string) => {
    if (e) e.preventDefault();
    const textToSend = customMessage || input;
    if (!textToSend.trim() || isLoading) return;

    if (!customMessage) setInput("");
    setIsLoading(true);

    const newMessages = [...messages, { role: "user" as MessageRole, text: textToSend }];
    setMessages(newMessages);

    // Filter out system messages so we only send user and model back to Gemini
    const payloadHistory = newMessages.filter(m => m.role !== "system");

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ history: payloadHistory }),
      });

      const data = await res.json();
      
      const updatedMessages = [
        ...newMessages,
        { role: "model" as MessageRole, text: data.message }
      ];

      if (data.action === "search") {
        setDisplayedProperties(data.properties);
        updatedMessages.push({
          role: "system",
          text: `[Internal System Context: The UI is now displaying ${data.properties.length} properties to the user. IDs: ${data.properties.map((p: Property) => p.id).join(", ")}]`,
        });
      } else if (data.action === "schedule") {
        setScheduleSuccess(data.scheduleSuccess);
        if (data.scheduleSuccess) {
          updatedMessages.push({
            role: "system", 
            text: "[Internal System Context: The visit was successfully scheduled and an email notification has been sent to the agent.]"
          });
        }
      }

      setMessages(updatedMessages);
    } catch (err) {
      console.error(err);
      setMessages([...newMessages, { role: "model", text: "Oops, something went wrong. Let's try again!" }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRequestVisit = (property: Property) => {
    handleSend(undefined, `I am interested in viewing ${property.title} (ID: ${property.id}). I would like to schedule a visit.`);
  };

  return (
    <div className="flex flex-col h-screen w-full bg-[#020617] text-slate-200 font-sans overflow-hidden select-none">
      {/* Top Navigation / Status Bar */}
      <header className="h-16 border-b border-slate-800/60 bg-slate-950/80 backdrop-blur-md flex items-center justify-between px-8 z-10 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-emerald-500 rounded flex items-center justify-center shadow-[0_0_15px_rgba(16,185,129,0.4)]">
            <Home size={20} className="text-slate-950 stroke-[2.5]" />
          </div>
          <span className="text-xl font-bold tracking-tight text-white">EstateSync <span className="text-emerald-400 underline decoration-2 underline-offset-4">AI</span></span>
        </div>
        <div className="flex items-center gap-6">
          <div className="hidden md:flex items-center gap-2 px-3 py-1 bg-slate-900 border border-slate-700 rounded-full text-xs font-mono text-slate-400">
            <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
            API: CONNECTED • Agent Area
          </div>
        </div>
      </header>
      
      <main className="flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Left Panel: AI Chat */}
        <aside className="w-full h-[55vh] md:h-auto md:w-[400px] lg:w-[450px] border-b md:border-b-0 md:border-r border-slate-800/60 bg-slate-950/60 flex flex-col z-10 flex-shrink-0 transition-all">
           <div className="p-6 border-b border-slate-800 flex items-center justify-between flex-shrink-0">
             <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Concierge Bot</span>
             <span className="w-2 h-2 bg-emerald-500 rounded-full shadow-[0_0_5px_#10b981]"></span>
           </div>
           
           {/* Chat Feed */}
           <div className="flex-1 p-6 space-y-6 overflow-y-auto scroll-smooth">
             {messages.filter(m => m.role !== "system").map((msg, i) => (
               <div key={i} className={cn("flex flex-col gap-1", msg.role === "user" ? "items-end" : "items-start")}>
                 <div
                   className={cn(
                     "p-3 text-sm leading-relaxed max-w-[85%]",
                     msg.role === "user"
                       ? "bg-emerald-600/20 border border-emerald-500/30 rounded-tl-xl rounded-b-xl text-emerald-100"
                       : "bg-slate-800/50 rounded-tr-xl rounded-b-xl text-slate-200"
                   )}
                 >
                   {msg.text}
                 </div>
                 <span className={cn("text-[9px] text-slate-600 uppercase mt-1", msg.role === "user" ? "mr-1" : "ml-1")}>
                    {msg.role === "user" ? "Client" : "System Agent"} • {new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                 </span>
               </div>
             ))}
             {isLoading && (
               <div className="flex flex-col gap-1 items-start">
                 <div className="bg-slate-800/50 p-3 rounded-tr-xl rounded-b-xl text-sm leading-relaxed text-slate-400 flex items-center gap-2">
                   <Loader2 size={14} className="animate-spin text-emerald-500" />
                   Analyzing match criteria...
                 </div>
               </div>
             )}
             <div ref={messagesEndRef} />
           </div>
           
           {/* Input Area */}
           <div className="p-4 bg-slate-900 border-t border-slate-800 flex-shrink-0">
              <form
                onSubmit={(e) => handleSend(e, undefined)}
                className="flex items-center gap-2 bg-slate-950 border border-slate-700 rounded-lg p-1.5 pr-1.5 focus-within:border-emerald-500/50 transition-all"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask a question or provide criteria..."
                  className="flex-1 bg-transparent px-3 py-1.5 outline-none text-slate-200 placeholder:text-slate-600 text-sm"
                  disabled={isLoading}
                />
                <button
                  type="submit"
                  disabled={!input.trim() || isLoading}
                  className="bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-600 text-slate-950 p-2 rounded-md transition-colors flex-shrink-0"
                >
                  <Send size={16} />
                </button>
              </form>
           </div>
        </aside>

        {/* Center Content: AI Property Recommendations */}
        <section className="flex flex-1 flex-col p-4 md:p-8 bg-[#020617] relative overflow-y-auto">
          {/* Ambient Background Glow */}
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-emerald-500/5 rounded-full blur-[100px] pointer-events-none z-0"></div>
          
          {scheduleSuccess ? (
              <div className="flex-1 flex items-center justify-center p-8 z-10 relative">
                <div className="bg-slate-900/40 p-10 rounded-2xl backdrop-blur-sm border border-emerald-500/30 max-w-lg w-full text-center">
                  <div className="w-16 h-16 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto mb-6 shadow-[0_0_15px_rgba(16,185,129,0.2)]">
                    <CheckCircle2 size={32} className="stroke-[2.5]" />
                  </div>
                  <h2 className="text-2xl font-light text-white tracking-tight mb-3">Visit <span className="text-emerald-400 italic">Confirmed</span></h2>
                  <p className="text-slate-400 text-sm leading-relaxed mb-8">
                    The viewing has been scheduled. An email notification was sent to the agent.
                  </p>
                  <button 
                    onClick={() => setScheduleSuccess(false)}
                    className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs uppercase tracking-widest rounded-lg transition-all active:scale-95"
                  >
                    Back to Dashboard
                  </button>
                </div>
              </div>
          ) : displayedProperties.length > 0 ? (
              <div className="max-w-7xl mx-auto w-full flex-1 z-10 relative">
                <div className="flex items-end justify-between mb-8">
                  <div>
                    <h1 className="text-3xl font-light text-white tracking-tight">Curated <span className="text-emerald-400 italic">Matches</span></h1>
                    <p className="text-slate-500 text-sm mt-1">{displayedProperties.length} properties identified as matches</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 xl:grid-cols-2 lg:grid-cols-2 gap-6">
                  {displayedProperties.map((property) => (
                    <div key={property.id} className="bg-slate-900/40 border border-slate-800 p-4 rounded-2xl backdrop-blur-sm hover:border-slate-700 transition-colors flex flex-col">
                      <div className="h-48 bg-slate-800 rounded-lg mb-4 relative overflow-hidden group">
                        <img 
                          src={property.image} 
                          alt={property.title} 
                          className="w-full h-full object-cover opacity-80 group-hover:opacity-100 group-hover:scale-105 transition-all duration-700"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent"></div>
                        <div className="absolute bottom-3 left-3">
                          <span className="bg-emerald-500/20 text-emerald-400 text-[10px] px-2 py-0.5 rounded border border-emerald-500/30 uppercase font-bold tracking-widest block mb-1 w-max">
                            AI Recommended
                          </span>
                          <h3 className="text-white font-medium text-lg leading-tight drop-shadow-md">{property.title}</h3>
                        </div>
                        <div className="absolute top-3 right-3 text-emerald-400 font-mono font-bold bg-slate-950/80 px-2 py-1 rounded backdrop-blur text-sm border border-slate-800">
                          ${property.price.toLocaleString()}
                        </div>
                      </div>
                      
                      <p className="text-slate-400 text-xs mb-4 flex items-center gap-1.5"><MapPin size={12} className="text-slate-500" /> {property.location}</p>
                      
                      <div className="flex gap-2 mb-6 border-b border-slate-800/50 pb-4">
                        <span className="px-2.5 py-1 bg-slate-800/50 border border-slate-700/50 text-[11px] text-slate-300 rounded flex items-center gap-1.5">
                          <BedDouble size={12} className="text-emerald-500" /> {property.beds} Bed
                        </span>
                        <span className="px-2.5 py-1 bg-slate-800/50 border border-slate-700/50 text-[11px] text-slate-300 rounded flex items-center gap-1.5">
                          <Bath size={12} className="text-emerald-500" /> {property.baths} Bath
                        </span>
                        <span className="px-2.5 py-1 bg-slate-800/50 border border-slate-700/50 text-[11px] text-slate-300 rounded font-mono">
                           {property.sqft} sqft
                        </span>
                      </div>

                      <p className="text-slate-500 text-xs leading-relaxed italic mb-6">"{property.description}"</p>

                      <button 
                        onClick={() => handleRequestVisit(property)}
                        className="mt-auto w-full py-2.5 bg-emerald-500/10 hover:bg-emerald-500 text-emerald-400 hover:text-slate-950 font-bold text-xs uppercase tracking-widest rounded-lg border border-emerald-500/30 hover:border-emerald-500 transition-all active:scale-95 flex items-center justify-center gap-2 group/btn"
                      >
                        <Calendar size={14} />
                        Schedule Viewing
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center z-10 relative">
                <div className="w-20 h-20 bg-slate-900/50 rounded-2xl flex items-center justify-center border border-slate-800 mb-6 shadow-[0_0_30px_rgba(16,185,129,0.05)]">
                  <Sparkles size={32} className="text-emerald-500/60" />
                </div>
                <h2 className="text-2xl font-light text-slate-300 mb-2 tracking-tight">AI Matching <span className="italic text-emerald-400">Idle</span></h2>
                <p className="text-slate-500 max-w-sm text-sm leading-relaxed">
                  Define the budget and location criteria in the chat to surface high-intent property matches.
                </p>
              </div>
            )}
        </section>
      </main>
    </div>
  );
}
