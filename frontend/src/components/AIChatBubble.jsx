import { useState, useRef, useEffect } from "react";
import { api } from "../lib/api.js";
import Icon from "../ui/Icon.jsx";

export default function AIChatBubble() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: "ai", text: "Hi! I'm SmartBite. How can I help you today?" }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  // Drag & Hide States
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isHidden, setIsHidden] = useState(false);

  // ✅ State para sa Click Notice
  const [showNotice, setShowNotice] = useState(true);

  const dragRef = useRef({ startX: 0, startY: 0 });
  const bubbleRef = useRef(null);
  const idleTimer = useRef(null);

  // Auto-scroll sa chat
  useEffect(() => {
    if (isOpen) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen]);

  // Lock background scroll kapag bukas ang chat
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }

    return () => {
      document.body.style.overflow = "auto";
    };
  }, [isOpen]);

  const resetIdleTimer = () => {
    setIsHidden(false);

    if (idleTimer.current) {
      clearTimeout(idleTimer.current);
    }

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
      y: Math.min(prev.y, window.innerHeight - 100) ||
        (window.innerHeight - 100),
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
    setShowNotice(false); // ✅ Mawala ang notice pag ni-drag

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
      setPosition((prev) => ({
        x: windowWidth - 40,
        y: prev.y
      }));
    } else {
      setPosition((prev) => ({
        x: -20,
        y: prev.y
      }));
    }

    resetIdleTimer();
  };

  useEffect(() => {
    if (isDragging) {
      window.addEventListener("mousemove", handlePointerMove);
      window.addEventListener("mouseup", handlePointerUp);
      window.addEventListener("touchmove", handlePointerMove, {
        passive: false
      });
      window.addEventListener("touchend", handlePointerUp);
    }

    return () => {
      window.removeEventListener("mousemove", handlePointerMove);
      window.removeEventListener("mouseup", handlePointerUp);
      window.removeEventListener("touchmove", handlePointerMove);
      window.removeEventListener("touchend", handlePointerUp);
    };
  }, [isDragging, position]);

  // Send Message
  const handleSend = async (e) => {
    e.preventDefault();

    if (!input.trim() || loading) return;

    const userMsg = input.trim();

    setMessages((prev) => [
      ...prev,
      { role: "user", text: userMsg }
    ]);

    setInput("");
    setLoading(true);
    resetIdleTimer();

    try {
      const res = await api.chatWithAI(userMsg);

      setMessages((prev) => [
        ...prev,
        { role: "ai", text: res.reply }
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "ai",
          text: "Sorry, I'm offline right now."
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const isRightSide = position.x > window.innerWidth / 2;

  let displayX = position.x;

  if (isHidden && !isOpen && !isDragging) {
    displayX = isRightSide
      ? window.innerWidth - 25
      : -35;
  }

  return (
    <>
      {/* CSS ANIMATIONS */}
      <style>
        {`
          @keyframes popIn {
            0% {
              transform: scale(0.9);
              opacity: 0;
            }
            100% {
              transform: scale(1);
              opacity: 1;
            }
          }

          .smartbite-messages::-webkit-scrollbar {
            width: 5px;
          }

          .smartbite-messages::-webkit-scrollbar-thumb {
            background: #444;
            border-radius: 10px;
          }

          .smartbite-messages::-webkit-scrollbar-track {
            background: transparent;
          }

          .smartbite-input:focus {
            border-color: #ff8c33 !important;
          }

          /* ✅ PULSE ANIMATION PARA SA NOTICE */
          @keyframes pulse-ring {
            0% { box-shadow: 0 0 0 0 rgba(255, 107, 0, 0.7); }
            70% { box-shadow: 0 0 0 15px rgba(255, 107, 0, 0); }
            100% { box-shadow: 0 0 0 0 rgba(255, 107, 0, 0); }
          }
          .ai-pulse {
            animation: pulse-ring 2s infinite;
          }
          @keyframes slide-in-right {
            from { opacity: 0; transform: translateX(20px); }
            to { opacity: 1; transform: translateX(0); }
          }
          .ai-notice-bubble {
            animation: slide-in-right 0.5s ease-out forwards;
          }
        `}
      </style>

      {/* FULL SCREEN WRAPPER */}
      {isOpen && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "rgba(0,0,0,0.6)",
            backdropFilter: "blur(4px)",
            zIndex: 99999,
            padding: "20px"
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsOpen(false);
            }
          }}
        >
          {/* CHAT PANEL */}
          <div
            style={{
              width: "100%",
              maxWidth: "440px",
              height: "min(680px, calc(100dvh - 40px))",
              backgroundColor: "#1e1e1e",
              borderRadius: "24px",
              boxShadow: "0 20px 50px rgba(0,0,0,0.7)",
              display: "flex",
              flexDirection: "column",
              border: "1px solid #333",
              overflow: "hidden",
              animation: "popIn 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards"
            }}
          >
            {/* HEADER */}
            <div
              style={{
                padding: "18px 22px",
                background: "linear-gradient(135deg, #ff6b00, #ff8c33)",
                color: "white",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center"
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <Icon name="bot" size={24} color="white" />
                <div>
                  <b style={{ fontSize: "16px" }}>SmartBite</b>
                  <div style={{ fontSize: "11px", opacity: 0.85, marginTop: "3px" }}>AI Assistant</div>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                style={{
                  background: "rgba(255,255,255,0.2)",
                  border: "none",
                  borderRadius: "50%",
                  width: "34px",
                  height: "34px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "white",
                  cursor: "pointer",
                  fontSize: "14px"
                }}
              >
                ✕
              </button>
            </div>

            {/* MESSAGES AREA */}
            <div
              className="smartbite-messages"
              style={{
                flex: 1,
                minHeight: 0,
                padding: "24px 20px",
                overflowY: "auto",
                display: "flex",
                flexDirection: "column",
                gap: "20px",
                backgroundColor: "#181818"
              }}
            >
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: msg.role === "user" ? "flex-end" : "flex-start",
                    gap: "6px",
                    width: "100%"
                  }}
                >
                  <span style={{ fontSize: "10px", color: "#888", padding: "0 5px", letterSpacing: "0.5px" }}>
                    {msg.role === "user" ? "YOU" : "SMARTBITE AI"}
                  </span>
                  <div
                    style={{
                      alignSelf: msg.role === "user" ? "flex-end" : "flex-start",
                      backgroundColor: msg.role === "user" ? "#ff6b00" : "#2a2a2a",
                      color: "#fff",
                      padding: "15px 18px",
                      borderRadius: msg.role === "user" ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
                      maxWidth: "88%",
                      width: "fit-content",
                      fontSize: "14px",
                      lineHeight: "1.8",
                      whiteSpace: "pre-wrap",
                      overflowWrap: "anywhere",
                      wordBreak: "normal",
                      boxShadow: "0 3px 10px rgba(0,0,0,0.15)"
                    }}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}

              {loading && (
                <div style={{ alignSelf: "flex-start", display: "flex", flexDirection: "column", gap: "6px" }}>
                  <span style={{ fontSize: "10px", color: "#888", padding: "0 5px" }}>SMARTBITE AI</span>
                  <div style={{ padding: "13px 18px", borderRadius: "18px 18px 18px 4px", backgroundColor: "#2a2a2a", color: "#ff8c33", fontSize: "13px", fontStyle: "italic" }}>
                    SmartBite is typing...
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* INPUT AREA */}
            <form
              onSubmit={handleSend}
              style={{
                padding: "16px 20px",
                borderTop: "1px solid #333",
                display: "flex",
                alignItems: "center",
                gap: "12px",
                backgroundColor: "#202020"
              }}
            >
              <input
                className="smartbite-input"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask SmartBite anything..."
                style={{
                  flex: 1,
                  minWidth: 0,
                  padding: "14px 18px",
                  borderRadius: "24px",
                  border: "1px solid #444",
                  backgroundColor: "#2a2a2a",
                  color: "white",
                  outline: "none",
                  fontSize: "14px",
                  transition: "border-color 0.2s"
                }}
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                style={{
                  backgroundColor: loading || !input.trim() ? "#8a420d" : "#ff6b00",
                  border: "none",
                  borderRadius: "50%",
                  width: "48px",
                  height: "48px",
                  flexShrink: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: loading || !input.trim() ? "not-allowed" : "pointer",
                  color: "white",
                  boxShadow: "0 4px 10px rgba(255, 107, 0, 0.3)"
                }}
              >
                <Icon name="arrow" size={20} />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ✅ CLICK NOTICE BUBBLE */}
      {showNotice && !isOpen && !isHidden && (
        <div
          onClick={() => setIsOpen(true)}
          className="ai-notice-bubble"
          style={{
            position: "fixed",
            top: `${position.y + 5}px`,
            left: `${isRightSide ? displayX - 210 : displayX + 75}px`,
            background: "#1e1e1e",
            color: "white",
            padding: "12px 16px",
            borderRadius: "16px",
            boxShadow: "0 10px 25px rgba(0,0,0,0.3)",
            border: "1px solid #ff6b00",
            cursor: "pointer",
            zIndex: 99999,
            display: "flex",
            alignItems: "center",
            gap: "10px",
            transition: "opacity 0.3s",
            whiteSpace: "nowrap"
          }}
        >
          <div style={{ fontSize: "24px" }}></div>
          <div>
            <b style={{ display: "block", fontSize: "14px", color: "#ff8c33" }}>Need help?</b>
            <small style={{ fontSize: "12px", color: "#aaa" }}>Try SmartBite AI!</small>
          </div>
          <button
            onClick={(e) => { e.stopPropagation(); setShowNotice(false); }}
            style={{
              background: "none", border: "none", color: "#888",
              cursor: "pointer", marginLeft: "4px", fontSize: "16px"
            }}
          >
            ✕
          </button>
        </div>
      )}

      {/* ✅ DRAGGABLE FLOATING BUBBLE (MAY PULSE) */}
      <div
        ref={bubbleRef}
        onMouseDown={handlePointerDown}
        onTouchStart={handlePointerDown}
        onClick={() => {
          if (!isDragging) {
            setIsOpen(!isOpen);
            setShowNotice(false); // ✅ Mawala ang notice pag pinindot
          }
        }}
        className={showNotice && !isOpen && !isHidden ? "ai-pulse" : ""} // ✅ Dito naka-apply ang pulse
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
        {isOpen ? <Icon name="close" size={24} /> : <Icon name="bot" size={28} />}
      </div>
    </>
  );
}