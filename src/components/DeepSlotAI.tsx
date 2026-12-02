import { useState, useEffect, useRef } from "react";
import axios from "axios";
import "./DeepSlotAI.css";

export default function DeepSlotAI() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");

  const [messages, setMessages] = useState<
    { sender: "user" | "bot"; text: string }[]
  >([]);

  const [loading, setLoading] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages]);

  // Ask AI
  const askAI = async (customMessage?: string) => {
    const text = customMessage || message;

    if (!text.trim()) return;

    setMessages((prev) => [
      ...prev,
      {
        sender: "user",
        text,
      },
    ]);

    setMessage("");

    try {
      setLoading(true);
      const res = await axios.post(
        "https://deepslot-clean.onrender.com/api/ai",
        {
          message: text,
        }
      );

      setMessages((prev) => [
        ...prev,
        {
          sender: "bot",
          text: res.data.reply,
        },
      ]);
      setLoading(false);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          sender: "bot",
          text: "Unable to contact AI.",
        },
      ]);
      setLoading(false);
    }
  };

  // Quick Action
  const quickAsk = (text: string) => {
    askAI(text);
  };

  return (
    <>
      <div
        className="ai-button"
        onClick={() => setOpen(!open)}
      >
        🤖
      </div>

      {open && (
        <div className="ai-chat">

          <div className="ai-header">
            🤖 DeepSlot AI
          </div>

          <div className="ai-body">

            {/* Quick Actions */}

            <div className="quick-actions">

              <button
                onClick={() =>
                  quickAsk("How do I book an appointment?")
                }
              >
                📅 Book Appointment
              </button>

              <button
                onClick={() =>
                  quickAsk("What documents are required?")
                }
              >
                📄 Documents
              </button>

              <button
                onClick={() =>
                  quickAsk("How can I make payment?")
                }
              >
                💳 Payment
              </button>

              <button
                onClick={() =>
                  quickAsk("How do I track my appointment?")
                }
              >
                📍 Track
              </button>

              <button
                onClick={() =>
                  quickAsk(
                    "Where is the nearest registration office?"
                  )
                }
              >
                🏢 Office
              </button>

            </div>

            {/* Chat */}

            <div className="messages">
  {messages.map((msg, index) => (
    <div
      key={index}
      className={msg.sender === "user" ? "user-msg" : "bot-msg"}
    >
      {msg.text}
    </div>
  ))}

  {loading && (
    <div className="bot-msg typing">
      🤖 DeepSlot AI is typing...
    </div>
  )}

  <div ref={messagesEndRef}></div>
</div>

            {/* Input */}

            <div className="ai-input">

              <input
                type="text"
                placeholder="Ask anything..."
                value={message}
                onChange={(e) =>
                  setMessage(e.target.value)
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    askAI();
                  }
                }}
              />

              <button onClick={() => askAI()}>
                Ask AI
              </button>

            </div>

          </div>

        </div>
      )}
    </>
  );
}