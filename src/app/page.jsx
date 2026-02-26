"use client";

import MonacoEditor from "@/components/MonacoEditor";
import { useTheme } from "@/context/ThemeContext";
import { SandpackFileExplorer, SandpackLayout, SandpackPreview, SandpackProvider } from "@codesandbox/sandpack-react";
import { useEffect, useRef, useState } from "react";

export default function Home() {
  const { theme, setTheme } = useTheme();
  const isDark = theme === "dark";
  const monacoTheme = isDark ? "vs-dark" : "vs";

  const [code, setCode] = useState("<h1>Hello Paras</h1>");
  const [sandpackFiles, setSandpackFiles] = useState({});
  const [selectedFile, setSelectedFile] = useState("/src/App.jsx");
  const [language, setLanguage] = useState("html");
  const [formatterMode, setFormatterMode] = useState("prettier");
  const [srcDoc, setSrcDoc] = useState("");
  const [activeTab, setActiveTab] = useState("output");
  const [logs, setLogs] = useState([]);
  const [errors, setErrors] = useState([]);
  const [isPanelOpen, setIsPanelOpen] = useState(true);
  const [isRightPanelOpen, setIsRightPanelOpen] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [runKey, setRunKey] = useState(0);
  const [panelHeight, setPanelHeight] = useState(260);
  const [isResizingPanel, setIsResizingPanel] = useState(false);
  const [rightPanelWidth, setRightPanelWidth] = useState(350);
  const [isResizingRightPanel, setIsResizingRightPanel] = useState(false);
  const [sandpackKey, setSandpackKey] = useState(0);
  const fullscreenRef = useRef(null);
  const leftPanelRef = useRef(null);
  const mainContainerRef = useRef(null);

  const isReactSandpack = language === "react";
  const isNextSandpack = language === "next";
  const sandpackTemplate = isNextSandpack ? "nextjs" : "react";

  // Build iframe content
  const buildSrcDoc = () => {
    if (isReactSandpack) return "";
    const textColor = isDark ? "#e5e7eb" : "#1f2937";

    const baseScript = `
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
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            * { box-sizing: border-box; }
            body { margin: 0; padding: 12px; font-family: Arial, sans-serif; color: ${textColor}; }
          </style>
        </head>
        <body>
        ${baseScript}
        ${code}
        </body>
        </html>`;
    }

    if (language === "css") {
      return `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            * { box-sizing: border-box; }
            body { margin: 0; padding: 20px; font-family: Arial, sans-serif; }
          </style>
          <style>${code}</style>
        </head>
        <body>
          ${baseScript}
          <h1>Heading 1</h1>
          <h2>Heading 2</h2>
          <p>This is a paragraph to demonstrate your CSS styles.</p>
          <button>Button</button>
          <div class="box">Box 1</div>
          <div class="box">Box 2</div>
        </body>
        </html>`;
    }

    if (language === "javascript") {
      return `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            * { box-sizing: border-box; }
            body { margin: 0; padding: 12px; font-family: Arial, sans-serif; color: ${textColor}; }
          </style>
        </head>
        <body>
          ${baseScript}
          <div>JavaScript executed. Check the Console tab for logs.</div>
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

  const buildSandpackFiles = () => {
    if (isReactSandpack) {
      // Default files for React template
      return {
        "/public/index.html": "<div id='root'></div>",
        "/src/App.jsx": code,
        "/src/App.js": "// App.js placeholder\nexport default function App() { return <h1>Hello world</h1>; }",
        "/src/index.js": "import React from 'react';\nimport { createRoot } from 'react-dom/client';\nimport App from './App.jsx';\ncreateRoot(document.getElementById('root')).render(<App />);",
        "/package.json": '{ "name": "react-app", "main": "src/index.js", "dependencies": { "react": "latest", "react-dom": "latest" } }',
        "/styles.css": "body { font-family: Arial; }"
      };
    }
    if (isNextSandpack) {
      return {
        "/app/page.jsx": code
      };
    }
    return {};
  };

  const handleRun = () => {
    setLogs([]);
    setErrors([]);
    if (isReactSandpack || isNextSandpack) {
      setSandpackFiles(buildSandpackFiles());
      setSandpackKey((prev) => prev + 1);
      setActiveTab("output");
      return;
    }
    setRunKey(prev => prev + 1);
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

  useEffect(() => {
    if (!isResizingPanel) return;

    const handleMouseMove = (event) => {
      if (!leftPanelRef.current) return;

      const rect = leftPanelRef.current.getBoundingClientRect();
      const maxHeight = Math.max(160, rect.height - 160);
      const newHeight = Math.max(140, Math.min(maxHeight, rect.bottom - event.clientY));
      setPanelHeight(newHeight);
    };

    const handleMouseUp = () => setIsResizingPanel(false);

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isResizingPanel]);

  useEffect(() => {
    if (!isResizingRightPanel) return;

    const handleMouseMove = (event) => {
      if (!mainContainerRef.current) return;

      const rect = mainContainerRef.current.getBoundingClientRect();
      const minWidth = 220;
      const maxWidth = Math.max(260, rect.width - 320);
      const newWidth = Math.max(minWidth, Math.min(maxWidth, rect.right - event.clientX));
      setRightPanelWidth(newWidth);
    };

    const handleMouseUp = () => setIsResizingRightPanel(false);

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isResizingRightPanel]);

  useEffect(() => {
    if (!(isReactSandpack || isNextSandpack)) return;
    const files = buildSandpackFiles();
    setSandpackFiles(files);
    setSandpackKey((prev) => prev + 1);
    setSelectedFile(isReactSandpack ? "/src/App.jsx" : "/app/page.jsx");
    setCode(files[isReactSandpack ? "/src/App.jsx" : "/app/page.jsx"]);
  }, [language]);

  // Patch: Use click handler on file explorer DOM to update Monaco editor
  // Remove unsupported props from SandpackFileExplorer
  const sandpackFileExplorerRef = useRef(null);
  useEffect(() => {
    if (!isReactSandpack) return;
    const explorer = sandpackFileExplorerRef.current;
    if (!explorer) return;
    const handleClick = (e) => {
      // Find the file path from the clicked element
      const fileNode = e.target.closest('[data-testid="sp-file-explorer-file"]');
      if (fileNode) {
        const filePath = fileNode.getAttribute('title');
        if (filePath && sandpackFiles[filePath] !== undefined) {
          setSelectedFile(filePath);
          setCode(sandpackFiles[filePath]);
        }
      }
    };
    explorer.addEventListener('click', handleClick);
    return () => explorer.removeEventListener('click', handleClick);
  }, [isReactSandpack, sandpackFiles]);

  // When Monaco code changes, update sandpackFiles for the selected file
  useEffect(() => {
    if (!(isReactSandpack || isNextSandpack)) return;
    setSandpackFiles((prev) => ({ ...prev, [selectedFile]: code }));
  }, [code, selectedFile, isReactSandpack, isNextSandpack]);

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
            <option value="react">React.js</option>
            <option value="next">Next.js</option>
          </select>

          <select
            value={formatterMode}
            onChange={(e) => setFormatterMode(e.target.value)}
            className="p-2 border rounded text-sm"
            style={{ backgroundColor: "var(--background)", color: "var(--foreground)", borderColor: "var(--card-border)" }}
            title="Formatter"
          >
            <option value="prettier">Prettier</option>
            <option value="monaco">Monaco</option>
          </select>

          <button
            onClick={handleRun}
            className="px-4 py-2 rounded font-medium text-sm cursor-pointer"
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
            className="px-3 py-2 border rounded text-sm cursor-pointer"
            style={{ backgroundColor: "var(--background)", color: "var(--foreground)", borderColor: "var(--card-border)" }}
            title={isDark ? "Light mode" : "Dark mode"}
          >
            {isDark ? "☀️" : "🌙"}
          </button>

          <button
            onClick={() => setIsRightPanelOpen(!isRightPanelOpen)}
            className="px-3 py-2 border rounded text-sm cursor-pointer"
            style={{ backgroundColor: "var(--background)", color: "var(--foreground)", borderColor: "var(--card-border)" }}
            title="Toggle right panel"
          >
            {isRightPanelOpen ? "◀" : "▶"}
          </button>
          {/* Terminal/Panel Controls - Right Most */}
          <div className="flex items-center gap-2 border-l border-gray-400 pl-4" style={{ borderColor: "var(--card-border)" }}>
            <button
              onClick={() => setIsPanelOpen(!isPanelOpen)}
              className="px-3 py-2 border rounded text-sm cursor-pointer"
              style={{ backgroundColor: "var(--background)", color: "var(--foreground)", borderColor: "var(--card-border)" }}
              title="Toggle bottom panel"
            >
              {isPanelOpen ? "▼ Terminal" : "▲ Terminal"}
            </button>

            {isPanelOpen && (
              <button
                onClick={() => setIsPanelOpen(false)}
                className="px-3 py-2 border rounded text-sm font-bold cursor-pointer"
                style={{ backgroundColor: "var(--background)", color: "var(--danger)", borderColor: "var(--card-border)" }}
                title="Close terminal"
              >
                ✕
              </button>
            )}
          </div>
          <button
            onClick={handleFullscreen}
            className="px-3 py-2 border rounded text-sm cursor-pointer"
            style={{ backgroundColor: "var(--background)", color: "var(--foreground)", borderColor: "var(--card-border)" }}
            title="Fullscreen"
          >
            {isFullscreen ? "⛶" : "⛶"}
          </button>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div ref={mainContainerRef} className="flex flex-1 overflow-hidden">

        {/* LEFT SECTION - Editor + Bottom Panel */}
        <div ref={leftPanelRef} className="flex flex-col flex-1 overflow-hidden">
          {/* EDITOR */}
          <div className="flex-1 overflow-hidden" style={{ backgroundColor: "var(--card-bg)", color: "var(--card-text)" }}>
            <MonacoEditor
              language={(isReactSandpack || isNextSandpack) ? "javascript" : language}
              code={code}
              setCode={setCode}
              theme={monacoTheme}
              formatterMode={formatterMode}
            />
          </div>

          {/* BOTTOM PANEL WITH TABS - Only on left side */}
          {isPanelOpen && (
            <>
              <div
                className="h-2 cursor-row-resize"
                style={{ backgroundColor: "var(--card-border)" }}
                onMouseDown={(event) => {
                  event.preventDefault();
                  setIsResizingPanel(true);
                }}
                title="Drag to resize output panel"
              />
              <div
                className="flex flex-col"
                style={{
                  height: panelHeight,
                  backgroundColor: "var(--card-bg)",
                  color: "var(--card-text)",
                  borderTop: "1px solid var(--card-border)"
                }}
              >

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
                      className="px-3 py-2 border rounded text-sm cursor-pointer"
                      style={{ backgroundColor: "var(--background)", color: "var(--foreground)", borderColor: "var(--card-border)" }}
                      title="Toggle bottom panel"
                    >
                      {isPanelOpen ? "▼" : "▲"}
                    </button>

                    {isPanelOpen && (
                      <button
                        onClick={() => setIsPanelOpen(false)}
                        className="px-3 py-2 border rounded text-sm font-bold cursor-pointer"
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
                    isReactSandpack ? (
                      <SandpackProvider
                        key={sandpackKey}
                        template="react"
                        files={sandpackFiles}
                        theme={isDark ? "dark" : "light"}
                      >
                        <SandpackLayout style={{ height: "100%", display: "flex", flexDirection: "row" }}>
                          <div style={{ minWidth: 180, borderRight: "1px solid #eee", height: "100%" }}>
                            <div ref={sandpackFileExplorerRef} style={{ height: "100%" }}>
                              <SandpackFileExplorer style={{ height: "100%" }} />
                            </div>
                          </div>
                          <div style={{ flex: 1, height: "100%" }}>
                            <SandpackPreview style={{ height: "100%" }} />
                          </div>
                        </SandpackLayout>
                      </SandpackProvider>
                    ) : (
                      <iframe
                        key={runKey}
                        srcDoc={srcDoc}
                        sandbox="allow-scripts"
                        className="w-full h-full"
                        style={{ backgroundColor: "var(--background)", border: "none" }}
                        title="output"
                      />
                    )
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
            </>
          )}
        </div>

        {/* RIGHT PANEL */}
        {isRightPanelOpen && (
          <>
            <div
              className="w-2 cursor-col-resize"
              style={{ backgroundColor: "var(--card-border)" }}
              onMouseDown={(event) => {
                event.preventDefault();
                setIsResizingRightPanel(true);
              }}
              title="Drag to resize right panel"
            />
            <div
              className="flex flex-col"
              style={{
                width: rightPanelWidth,
                backgroundColor: "var(--background)",
                color: "var(--foreground)",
                borderLeft: "1px solid var(--card-border)"
              }}
            >
              <div className="p-4 flex flex-col h-full">
                <h2 className="text-lg font-bold mb-4">AI Tutor Panel</h2>
                <div style={{ color: "var(--muted)" }}>
                  <p>Right side panel - Add your content here</p>
                </div>
              </div>
            </div>
          </>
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