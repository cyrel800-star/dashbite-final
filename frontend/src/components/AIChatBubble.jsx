import { useState, useRef, useEffect } from "react";
import { api } from "../lib/api.js";
import Icon from "../ui/Icon.jsx";

export default function AIChatBubble() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: "ai", text: "Hi! I'm DashBot. How can I help you today?" }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  // Drag & Hide States
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isHidden, setIsHidden] = useState(false); 
  
  const dragRef = useRef({ startX: 0, startY: 0 });
  const bubbleRef = useRef(null);
  const idleTimer = useRef(null);

  // Auto-scroll sa chat
  useEffect(() => {
    if (isOpen) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen]);

  // I-lock ang background scroll kapag bukas ang chat
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }
    return () => { document.body.style.overflow = "auto"; };
  }, [isOpen]);

  const resetIdleTimer = () => {
    setIsHidden(false);
    if (idleTimer.current) clearTimeout(idleTimer.current);
    
    if (!isOpen) {
      idleTimer.current = setTimeout(() => {
        setIsHidden(true);
      }, 5000); 
    }
  };

  useEffect(() => {
    resetIdleTimer();
    return () => clearTimeout(idleTimer.current);
  }, [isOpen]);

  const handleResize = () => {
    const isRight = position.x > window.innerWidth / 2;
    setPosition((prev) => ({
      x: isRight ? window.innerWidth - 80 : 20,
      y: Math.min(prev.y, window.innerHeight - 100) || (window.innerHeight - 100),
    }));
  };

  useEffect(() => {
    setPosition({ 
      x: window.innerWidth - 80, 
      y: window.innerHeight - 100 
    });

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Drag Logic
  const handlePointerDown = (e) => {
    setIsDragging(true);
    dragRef.current = {
      startX: e.clientX || e.touches[0].clientX,
      startY: e.clientY || e.touches[0].clientY,
      initialX: position.x,
      initialY: position.y,
    };
    resetIdleTimer();
  };

  const handlePointerMove = (e) => {
    if (!isDragging) return;
    const currentX = e.clientX || e.touches[0].clientX;
    const currentY = e.clientY || e.touches[0].clientY;
    
    const dx = currentX - dragRef.current.startX;
    const dy = currentY - dragRef.current.startY;
    
    let newX = dragRef.current.initialX + dx;
    let newY = dragRef.current.initialY + dy;

    newX = Math.max(-20, Math.min(newX, window.innerWidth - 40));
    newY = Math.max(10, Math.min(newY, window.innerHeight - 90));

    setPosition({ x: newX, y: newY });
  };

  const handlePointerUp = () => {
    if (!isDragging) return;
    setIsDragging(false);

    const windowWidth = window.innerWidth;
    const currentX = position.x;
    
    if (currentX > windowWidth / 2) {
      setPosition((prev) => ({ x: windowWidth - 40, y: prev.y }));
    } else {
      setPosition((prev) => ({ x: -20, y: prev.y })); 
    }
    
    resetIdleTimer();
  };

  useEffect(() => {
    if (isDragging) {
      window.addEventListener("mousemove", handlePointerMove);
      window.addEventListener("mouseup", handlePointerUp);
      window.addEventListener("touchmove", handlePointerMove, { passive: false });
      window.addEventListener("touchend", handlePointerUp);
    }
    return () => {
      window.removeEventListener("mousemove", handlePointerMove);
      window.removeEventListener("mouseup", handlePointerUp);
      window.removeEventListener("touchmove", handlePointerMove);
      window.removeEventListener("touchend", handlePointerUp);
    };
  }, [isDragging, position]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg = input.trim();
    setMessages((prev) => [...prev, { role: "user", text: userMsg }]);
    setInput("");
    setLoading(true);
    resetIdleTimer();

    try {
      const res = await api.chatWithAI(userMsg);
      setMessages((prev) => [...prev, { role: "ai", text: res.reply }]);
    } catch (err) {
      setMessages((prev) => [...prev, { role: "ai", text: "Sorry, offline ako ngayon." }]);
    } finally {
      setLoading(false);
    }
  };

  const isRightSide = position.x > window.innerWidth / 2;
  
  let displayX = position.x;
  if (isHidden && !isOpen && !isDragging) {
    displayX = isRightSide ? window.innerWidth - 25 : -35; 
  }

  return (
    <>
      {/* CSS ANIMATIONS */}
      <style>
        {`
          @keyframes popIn {
            0% { transform: scale(0.9); opacity: 0; }
            100% { transform: scale(1); opacity: 1; }
          }
        `}
      </style>

      {/* FULL SCREEN WRAPPER PARA SIGURADONG NAKA-CENTER */}
      {isOpen && (
        <div style={{
          position: "fixed",
          top: 0, left: 0, right: 0, bottom: 0,
          display: "flex",
          alignItems: "center",    // Center vertically
          justifyContent: "center", // Center horizontally
          backgroundColor: "rgba(0,0,0,0.6)",
          backdropFilter: "blur(4px)",
          zIndex: 99999,
          padding: "20px" // Para may safe space sa gilid
        }}
        onClick={(e) => {
          // Isara kapag pinindot ang background
          if (e.target === e.currentTarget) setIsOpen(false);
        }}
        >
          {/* CHAT PANEL */}
          <div style={{
            width: "100%",
            maxWidth: "400px",
            height: "min(600px, 100%)", // Awtomatikong mag-adjust sa screen height
            backgroundColor: "#1e1e1e",
            borderRadius: "24px",
            boxShadow: "0 20px 50px rgba(0,0,0,0.7)",
            display: "flex",
            flexDirection: "column",
            border: "1px solid #333",
            overflow: "hidden",
            animation: "popIn 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards"
          }}>
            {/* Header */}
            <div style={{
              padding: "16px 20px",
              background: "linear-gradient(135deg, #ff6b00, #ff8c33)",
              color: "white",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center"
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <span style={{ fontSize: "20px" }}>🤖</span>
                <b style={{ fontSize: "16px" }}>DashBot AI</b>
              </div>
              <button 
                onClick={() => setIsOpen(false)}
                style={{ 
                  background: "rgba(255,255,255,0.2)", 
                  border: "none", 
                  borderRadius: "50%",
                  width: "30px", height: "30px",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  color: "white", cursor: "pointer", fontSize: "14px"
                }}
              >
                ✕
              </button>
            </div>

            {/* Messages Area */}
            <div style={{ flex: 1, padding: "20px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "12px" }}>
              {messages.map((msg, idx) => (
                <div key={idx} style={{
                  alignSelf: msg.role === "user" ? "flex-end" : "flex-start",
                  backgroundColor: msg.role === "user" ? "#ff6b00" : "#2a2a2a",
                  color: msg.role === "user" ? "white" : "#e0e0e0",
                  padding: "12px 16px",
                  borderRadius: msg.role === "user" ? "18px 18px 0 18px" : "18px 18px 18px 0",
                  maxWidth: "85%",
                  fontSize: "14px",
                  lineHeight: "1.5"
                }}>
                  {msg.text}
                </div>
              ))}
              {loading && <div style={{ color: "#ff6b00", fontSize: "12px", fontStyle: "italic" }}>DashBot is typing...</div>}
              <div ref={bottomRef} />
            </div>

            {/* Input Area */}
            <form onSubmit={handleSend} style={{ padding: "16px", borderTop: "1px solid #333", display: "flex", gap: "10px", backgroundColor: "#1e1e1e" }}>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask me anything..."
                style={{
                  flex: 1, padding: "14px 18px", borderRadius: "24px", border: "1px solid #444",
                  backgroundColor: "#2a2a2a", color: "white", outline: "none", fontSize: "14px"
                }}
              />
              <button type="submit" disabled={loading} style={{
                backgroundColor: "#ff6b00", border: "none", borderRadius: "50%", width: "48px", height: "48px",
                display: "flex", alignItems: "center", justifyContent: "center",
                cursor: loading ? "not-allowed" : "pointer", color: "white",
                boxShadow: "0 4px 10px rgba(255, 107, 0, 0.3)"
              }}>
                <Icon name="arrow" size={20} />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* DRAGGABLE FLOATING BUBBLE */}
      <div
        ref={bubbleRef}
        onMouseDown={handlePointerDown}
        onTouchStart={handlePointerDown}
        onClick={() => { if(!isDragging) setIsOpen(!isOpen); }}
        style={{
          position: "fixed",
          left: `${displayX}px`,
          top: `${position.y}px`,
          width: "60px",
          height: "60px",
          borderRadius: "20px",
          backgroundColor: "#ff6b00",
          color: "white",
          boxShadow: "0 8px 24px rgba(255, 107, 0, 0.4)",
          cursor: isDragging ? "grabbing" : "pointer",
          zIndex: 100000,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          transition: isDragging ? "none" : "left 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)", 
          opacity: isHidden && !isOpen ? 0.8 : 1,
          userSelect: "none",
          touchAction: "none"
        }}
        onMouseEnter={resetIdleTimer}
      >
        {isOpen ? (
          <Icon name="close" size={24} />
        ) : (
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>
          </svg>
        )}
      </div>
    </>
  );
}