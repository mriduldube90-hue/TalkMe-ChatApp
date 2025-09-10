import { useState, useCallback, useEffect } from 'react'
import './App.css'

function App() {
    const [query, setQuery] = useState("");
    // Load messages from localStorage on initial render
    const [messages, setMessages] = useState(() => {
      try {
        const localData = localStorage.getItem('chatMessages');
        return localData ? JSON.parse(localData) : [];
      } catch (error) {
        console.error("Failed to parse messages from localStorage", error);
        return [];
      }
    });
    const [loading, setLoading] = useState(false);

    // Save messages to localStorage whenever they change
    useEffect(() => {
      try {
        localStorage.setItem('chatMessages', JSON.stringify(messages));
      } catch (error) {
        console.error("Failed to save messages to localStorage", error);
      }
    }, [messages]);

    const handleQueryChange = useCallback((e) => {
      setQuery(e.target.value);
    }, []);

    const handleSubmit = useCallback(async () => {
      if (!query.trim()) return;

      const userMessage = { id: Date.now(), role: 'user', content: query };
      setMessages((prev) => [...prev, userMessage]);
      setLoading(true);
      setQuery(""); // Clear input immediately for better UX

      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${import.meta.env.VITE_Api_Key}`;

        const payload = {
          contents: [
            {
              parts: [{ text: query }],
            },
          ],
        };

        const result = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        });

        if (!result.ok) {
          throw new Error(`API request failed with status ${result.status}`);
        }

        const data = await result.json();
        const generatedText =
          data.candidates?.[0]?.content?.parts?.[0]?.text || "No response generated.";

        const aiMessage = { id: Date.now() + 1, role: 'ai', content: generatedText };
        setMessages((prev) => [...prev, aiMessage]);

      } catch (error) {
        console.error("Error generating response:", error);
        const errorMessage = { id: Date.now() + 1, role: 'ai', content: "An error occurred. Please try again." };
        setMessages((prev) => [...prev, errorMessage]);
      } finally {
        setLoading(false);
      }
    }, [query, messages]);

    const handleClear = useCallback(() => {
      setMessages([]);
    }, []);

    const handleKeyDown = (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault(); // Prevents adding a new line
        handleSubmit();
      }
    };

    const handleCopy = useCallback(async (text) => {
      if ('clipboard' in navigator) {
        await navigator.clipboard.writeText(text);
        // Optional: show a "Copied!" toast/message
      } else {
        // Fallback for older browsers
        const textArea = document.createElement('textarea');
        textArea.value = text;
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        try {
          document.execCommand('copy');
        } catch (err) {
          console.error('Fallback: Oops, unable to copy', err);
        }
        document.body.removeChild(textArea);
      }
    }, []);

    return (
      <div className="app-container">
        <header className="app-header">
          <h1>AI Chat</h1>
          <button onClick={handleClear} className="clear-button" title="Clear chat history">
            Clear Chat
          </button>
        </header>
        <div className="messages-container">
          {messages.map((msg) => (
            <div key={msg.id} className={`message-box ${msg.role}`}>
              <div className="message-content">
                <pre>{msg.content}</pre>
                {msg.role === 'ai' && (
                  <button onClick={() => handleCopy(msg.content)} className="copy-button" title="Copy response">
                    📋
                  </button>
                )}
              </div>
            </div>
          ))}
          {loading && <div className="message-box ai"><div className="loading-dots"><span>.</span><span>.</span><span>.</span></div></div>}
        </div>
        <footer className="query-container">
          <div className="input-wrapper">
            <textarea
              placeholder="Ask me anything..."
              value={query}
              onChange={handleQueryChange}
              onKeyDown={handleKeyDown}
              className="query-input"
              rows="1"
            />
            <button onClick={handleSubmit} className="submit-button" disabled={loading || !query.trim()}>
              ➤
            </button>
          </div>
        </footer>
      </div>
    );
  }

export default App
