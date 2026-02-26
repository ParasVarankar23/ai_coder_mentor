"use client";

import dynamic from "next/dynamic";
import { useRef } from "react";

// Prevent SSR crash
const Editor = dynamic(() => import("@monaco-editor/react"), {
    ssr: false,
});

export default function MonacoEditor({ language, code, setCode, onMount, theme }) {
    const editorRef = useRef(null);

    function handleEditorDidMount(editor, monaco) {
        editorRef.current = editor;

        // Custom HTML tag auto-closing - trigger on > key
        const model = editor.getModel();
        editor.onDidChangeModelContent((event) => {
            // Only process if content changed
            if (!event.changes || event.changes.length === 0) return;

            const lastChange = event.changes[event.changes.length - 1];
            const insertedText = lastChange.text;

            // Check if user just typed >
            if (insertedText === '>') {
                const [line, column] = [lastChange.range.endLineNumber, lastChange.range.endColumn];
                const lineContent = model.getLineContent(line);
                const beforeCursor = lineContent.substring(0, column - 1);

                // Extract opening tag
                const tagMatch = beforeCursor.match(/<([a-zA-Z]\w*)[^>]*>$/);

                if (tagMatch) {
                    const tagName = tagMatch[1];
                    const selfClosing = ['br', 'img', 'input', 'meta', 'link', 'hr', 'area', 'base', 'col', 'embed', 'source', 'track', 'wbr'];

                    if (!selfClosing.includes(tagName.toLowerCase())) {
                        // Check if closing tag doesn't already exist on same line
                        const afterCursor = lineContent.substring(column);
                        if (!afterCursor.startsWith(`</${tagName}>`)) {
                            // Insert closing tag
                            const closeTag = `</${tagName}>`;
                            const edits = [
                                {
                                    range: new monaco.Range(line, column, line, column),
                                    text: closeTag,
                                    forceMoveMarkers: false,
                                }
                            ];
                            model.applyEdits(edits);
                        }
                    }
                }
            }
        });

        if (onMount) onMount(editor, monaco);
    }

    return (
        <Editor
            height="500px"
            language={language}
            theme={theme}
            value={code}
            onChange={(value) => setCode(value)}
            onMount={handleEditorDidMount}
            options={{
                fontSize: 14,
                minimap: { enabled: false },
                automaticLayout: true,
                autoClosingBrackets: "always",
                autoClosingQuotes: "always",
                autoClosingOvertype: "always",
                autoSurround: "languageDefined",
                formatOnPaste: true,
                formatOnType: true,
                "emmet.triggerExpansionOnTab": true,
            }}
        />
    );
}