"use client";

import MonacoEditor from "@/components/MonacoEditor";
import { useTheme } from "@/context/ThemeContext";
import { useEffect, useRef, useState } from "react";

export default function Home() {
  const { theme, setTheme } = useTheme();
  const isDark = theme === "dark";
  const monacoTheme = isDark ? "vs-dark" : "vs";

  const [code, setCode] = useState("<h1>Hello Paras</h1>");
  const [language, setLanguage] = useState("html");
  const [srcDoc, setSrcDoc] = useState("");
  const [activeTab, setActiveTab] = useState("output");
  const [logs, setLogs] = useState([]);
  const [errors, setErrors] = useState([]);
  const [isPanelOpen, setIsPanelOpen] = useState(true);
  const [isRightPanelOpen, setIsRightPanelOpen] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const fullscreenRef = useRef(null);

  // Build iframe content
  const buildSrcDoc = () => {
    const base = `
      <script>
        const formatValue = (value) => {
          if (typeof value === "string") return value;
          try { return JSON.stringify(value); } catch (e) { return String(value); }
        };
        window.onerror = function(msg) {
          parent.postMessage({ type: "error", message: String(msg) }, "*");
        };
        console.log = function(...args) {
          parent.postMessage({ type: "log", message: args.map(formatValue).join(" ") }, "*");
        };
      <\/script>
    `;

    if (language === "html") {
      return `
        <html>
        <body>
        ${base}
        ${code}
        </body>
        </html>`;
    }

    if (language === "css") {
      return `
        <html>
        <head>
          <style>${code}</style>
        </head>
        <body>
          ${base}
          <div style="padding: 12px; font-family: Arial, sans-serif;">CSS applied. Add HTML in HTML mode to see markup.</div>
        </body>
        </html>`;
    }

    if (language === "javascript") {
      return `
        <html>
        <body>
          ${base}
          <div style="padding: 12px; font-family: Arial, sans-serif;">JavaScript executed. Check the Console tab for logs.</div>
          <script>
            try {
              ${code}
            } catch(err) {
              parent.postMessage({ type: "error", message: err.message }, "*");
            }
          <\/script>
        </body>
        </html>`;
    }

    return "";
  };

  const handleRun = () => {
    setLogs([]);
    setErrors([]);
    setSrcDoc(buildSrcDoc());
    setActiveTab("output");
  };

  const handleFullscreen = () => {
    if (!document.fullscreenElement) {
      fullscreenRef.current?.requestFullscreen().catch(() => {
        setIsFullscreen(true);
      });
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  // Listen for console & error messages
  useEffect(() => {
    const listener = (event) => {
      if (event.data.type === "log") {
        setLogs((prev) => [...prev, event.data.message]);
      }
      if (event.data.type === "error") {
        setErrors((prev) => [...prev, event.data.message]);
      }
    };

    window.addEventListener("message", listener);
    return () => window.removeEventListener("message", listener);
  }, []);

  return (
    <div
      ref={fullscreenRef}
      className="flex flex-col h-screen"
      style={{ backgroundColor: "var(--background)", color: "var(--foreground)" }}
    >

      {/* HEADER */}
      <div className="h-14 flex items-center px-4 gap-4" style={{ backgroundColor: "var(--card-bg)", borderBottom: "1px solid var(--card-border)" }}>

        {/* Left Group - Language & Run */}
        <div className="flex items-center gap-2">
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="p-2 border rounded text-sm"
            style={{ backgroundColor: "var(--background)", color: "var(--foreground)", borderColor: "var(--card-border)" }}
          >
            <option value="html">HTML</option>
            <option value="css">CSS</option>
            <option value="javascript">JavaScript</option>
          </select>

          <button
            onClick={handleRun}
            className="px-4 py-2 rounded font-medium text-sm"
            style={{ backgroundColor: "var(--primary)", color: "var(--accent)" }}
          >
            ▶ Run
          </button>
        </div>

        <div className="flex-1" />

        {/* Right Group - Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setTheme(isDark ? "light" : "dark")}
            className="px-3 py-2 border rounded text-sm"
            style={{ backgroundColor: "var(--background)", color: "var(--foreground)", borderColor: "var(--card-border)" }}
            title={isDark ? "Light mode" : "Dark mode"}
          >
            {isDark ? "☀️" : "🌙"}
          </button>

          <button
            onClick={() => setIsRightPanelOpen(!isRightPanelOpen)}
            className="px-3 py-2 border rounded text-sm"
            style={{ backgroundColor: "var(--background)", color: "var(--foreground)", borderColor: "var(--card-border)" }}
            title="Toggle right panel"
          >
            {isRightPanelOpen ? "◀" : "▶"}
          </button>
          {/* Terminal/Panel Controls - Right Most */}
          <div className="flex items-center gap-2 border-l border-gray-400 pl-4" style={{ borderColor: "var(--card-border)" }}>
            <button
              onClick={() => setIsPanelOpen(!isPanelOpen)}
              className="px-3 py-2 border rounded text-sm"
              style={{ backgroundColor: "var(--background)", color: "var(--foreground)", borderColor: "var(--card-border)" }}
              title="Toggle bottom panel"
            >
              {isPanelOpen ? "▼ Terminal" : "▲ Terminal"}
            </button>

            {isPanelOpen && (
              <button
                onClick={() => setIsPanelOpen(false)}
                className="px-3 py-2 border rounded text-sm font-bold"
                style={{ backgroundColor: "var(--background)", color: "var(--danger)", borderColor: "var(--card-border)" }}
                title="Close terminal"
              >
                ✕
              </button>
            )}
          </div>
          <button
            onClick={handleFullscreen}
            className="px-3 py-2 border rounded text-sm"
            style={{ backgroundColor: "var(--background)", color: "var(--foreground)", borderColor: "var(--card-border)" }}
            title="Fullscreen"
          >
            {isFullscreen ? "⛶" : "⛶"}
          </button>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="flex flex-1 overflow-hidden">

        {/* LEFT SECTION - Editor + Bottom Panel */}
        <div className="flex flex-col flex-1 overflow-hidden">
          {/* EDITOR */}
          <div className="flex-1 overflow-hidden" style={{ backgroundColor: "var(--card-bg)", color: "var(--card-text)" }}>
            <MonacoEditor
              language={language}
              code={code}
              setCode={setCode}
              theme={monacoTheme}
            />
          </div>

          {/* BOTTOM PANEL WITH TABS - Only on left side */}
          {isPanelOpen && (
            <div className="h-2/5 flex flex-col" style={{ backgroundColor: "var(--card-bg)", color: "var(--card-text)", borderTop: "1px solid var(--card-border)" }}>

              {/* TAB HEADER */}
              <div className="flex items-center px-3 py-1" style={{ borderBottom: "1px solid var(--card-border)" }}>
                <div className="flex overflow-x-auto gap-4">
                  <Tab name="output" activeTab={activeTab} setActiveTab={setActiveTab} />
                  <Tab name="console" activeTab={activeTab} setActiveTab={setActiveTab} />
                  <Tab name="problems" activeTab={activeTab} setActiveTab={setActiveTab} />
                  <Tab name="debug" activeTab={activeTab} setActiveTab={setActiveTab} />
                </div>

                <div className="flex-1" />

                {/* Terminal Controls - Right side */}
                <div className="flex items-center gap-2 pr-3">
                  <button
                    onClick={() => setIsPanelOpen(!isPanelOpen)}
                    className="px-3 py-2 border rounded text-sm"
                    style={{ backgroundColor: "var(--background)", color: "var(--foreground)", borderColor: "var(--card-border)" }}
                    title="Toggle bottom panel"
                  >
                    {isPanelOpen ? "▼" : "▲"}
                  </button>

                  {isPanelOpen && (
                    <button
                      onClick={() => setIsPanelOpen(false)}
                      className="px-3 py-2 border rounded text-sm font-bold"
                      style={{ backgroundColor: "var(--background)", color: "var(--danger)", borderColor: "var(--card-border)" }}
                      title="Close terminal"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>

              {/* TAB CONTENT */}
              <div className="flex-1 overflow-auto p-3 font-mono text-sm">

                {activeTab === "output" && (
                  <iframe
                    srcDoc={srcDoc}
                    sandbox="allow-scripts"
                    className="w-full h-full"
                    style={{ backgroundColor: "var(--background)", border: "none" }}
                    title="output"
                  />
                )}

                {activeTab === "console" && (
                  <div>
                    {logs.length === 0 && errors.length === 0 && <p style={{ color: "var(--muted)" }}>No logs</p>}
                    {logs.map((log, i) => (
                      <div key={`log-${i}`} style={{ color: "var(--success)", marginBottom: "4px" }}>
                        {log}
                      </div>
                    ))}
                    {errors.map((err, i) => (
                      <div key={`err-${i}`} style={{ color: "var(--danger)", marginBottom: "4px" }}>
                        ⚠️ {err}
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === "problems" && (
                  <div>
                    {errors.length === 0 && <p style={{ color: "var(--muted)" }}>No problems</p>}
                    {errors.map((err, i) => (
                      <div key={i} style={{ color: "var(--danger)", marginBottom: "6px", padding: "6px", backgroundColor: "rgba(239, 68, 68, 0.08)", borderLeft: "3px solid var(--danger)" }}>
                        {err}
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === "debug" && (
                  <div style={{ color: "var(--muted)" }}>
                    <p>Language: <span style={{ color: "var(--card-text)" }}>{language.toUpperCase()}</span></p>
                    <p>Lines: <span style={{ color: "var(--card-text)" }}>{code.split('\n').length}</span></p>
                    <p>Characters: <span style={{ color: "var(--card-text)" }}>{code.length}</span></p>
                    <p>Logs: <span style={{ color: "var(--card-text)" }}>{logs.length}</span></p>
                    <p>Errors: <span style={{ color: "var(--card-text)" }}>{errors.length}</span></p>
                  </div>
                )}
              </div>

            </div>
          )}
        </div>

        {/* RIGHT PANEL */}
        {isRightPanelOpen && (
          <div
            className="flex flex-col"
            style={{
              width: "350px",
              backgroundColor: "var(--background)",
              color: "var(--foreground)",
              borderLeft: "1px solid var(--card-border)"
            }}
          >
            <div className="p-4">
              <h2 className="text-lg font-bold mb-4">AI Tutor Panel</h2>
              <div style={{ color: "var(--muted)" }}>
                <p>Right side panel - Add your content here</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Tab({ name, activeTab, setActiveTab }) {
  const isActive = activeTab === name;
  return (
    <button
      onClick={() => setActiveTab(name)}
      className="px-4 py-2 capitalize text-sm font-medium whitespace-nowrap"
      style={{
        backgroundColor: isActive ? "var(--primary)" : "var(--card-bg)",
        color: isActive ? "var(--accent)" : "var(--card-text)",
        borderBottom: isActive ? "2px solid var(--primary)" : "none",
      }}
    >
      {name}
    </button>
  );
}