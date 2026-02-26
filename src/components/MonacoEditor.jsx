"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";

// Prevent SSR crash
const Editor = dynamic(() => import("@monaco-editor/react"), {
    ssr: false,
});

export default function MonacoEditor({ language, code, setCode, onMount, theme, formatterMode }) {
    const editorRef = useRef(null);
    const formatterModeRef = useRef(formatterMode || "monaco");
    const languageRef = useRef(language || "html");

    useEffect(() => {
        formatterModeRef.current = formatterMode || "monaco";
    }, [formatterMode]);

    useEffect(() => {
        languageRef.current = language || "html";
    }, [language]);

    function handleEditorDidMount(editor, monaco) {
        editorRef.current = editor;

        const formatWithMonaco = () => {
            const action = editor.getAction("editor.action.formatDocument");
            if (action) action.run();
        };

        const formatWithPrettier = async () => {
            const model = editor.getModel();
            if (!model) return;

            const languageMap = {
                html: "html",
                css: "css",
                javascript: "babel"
            };

            const parser = languageMap[languageRef.current];
            if (!parser) {
                formatWithMonaco();
                return;
            }

            try {
                const prettier = await import("prettier/standalone");
                const parserBabel = await import("prettier/plugins/babel");
                const parserHtml = await import("prettier/plugins/html");
                const parserPostcss = await import("prettier/plugins/postcss");

                const formatted = prettier.format(model.getValue(), {
                    parser,
                    plugins: [
                        parserBabel.default || parserBabel,
                        parserHtml.default || parserHtml,
                        parserPostcss.default || parserPostcss
                    ]
                });

                const position = editor.getPosition();
                editor.executeEdits("prettier-format", [
                    {
                        range: model.getFullModelRange(),
                        text: formatted,
                        forceMoveMarkers: true
                    }
                ]);

                if (position) editor.setPosition(position);
            } catch (error) {
                formatWithMonaco();
            }
        };

        // Format document on Shift+Alt+F (HTML/CSS/JS)
        editor.addCommand(
            monaco.KeyMod.Shift | monaco.KeyMod.Alt | monaco.KeyCode.KeyF,
            () => {
                if (formatterModeRef.current === "prettier") {
                    void formatWithPrettier();
                } else {
                    formatWithMonaco();
                }
            }
        );

        // Custom HTML tag auto-closing - trigger on > key
        const model = editor.getModel();
        let isApplyingEdit = false;

        editor.onDidChangeModelContent((event) => {
            // Prevent recursion when we apply our own edits
            if (isApplyingEdit) return;

            // Only process if content changed
            if (!event.changes || event.changes.length === 0) return;

            const lastChange = event.changes[event.changes.length - 1];
            const insertedText = lastChange.text;

            // Check if user just typed >
            if (insertedText === '>') {
                const position = editor.getPosition();
                const lineContent = model.getLineContent(position.lineNumber);
                const beforeCursor = lineContent.substring(0, position.column - 1);

                // Extract opening tag - match <tagname> or <tagname attributes>
                const tagMatch = beforeCursor.match(/<([a-zA-Z][a-zA-Z0-9]*)[^>]*>$/);

                if (tagMatch) {
                    const tagName = tagMatch[1];
                    const selfClosing = ['br', 'img', 'input', 'meta', 'link', 'hr', 'area', 'base', 'col', 'embed', 'source', 'track', 'wbr'];

                    if (!selfClosing.includes(tagName.toLowerCase())) {
                        // Check if closing tag doesn't already exist
                        const afterCursor = lineContent.substring(position.column - 1);
                        const restOfDocument = model.getValueInRange({
                            startLineNumber: position.lineNumber,
                            startColumn: position.column,
                            endLineNumber: model.getLineCount(),
                            endColumn: model.getLineMaxColumn(model.getLineCount())
                        });

                        // Only add closing tag if it doesn't exist nearby
                        if (!restOfDocument.startsWith(`</${tagName}>`) && !afterCursor.startsWith(`</${tagName}>`)) {
                            isApplyingEdit = true;

                            // Insert closing tag and move cursor between tags
                            const closeTag = `</${tagName}>`;
                            editor.executeEdits('auto-close-tag', [
                                {
                                    range: new monaco.Range(
                                        position.lineNumber,
                                        position.column,
                                        position.lineNumber,
                                        position.column
                                    ),
                                    text: closeTag,
                                    forceMoveMarkers: true
                                }
                            ]);

                            // Move cursor back between the tags
                            editor.setSelection(
                                new monaco.Selection(
                                    position.lineNumber,
                                    position.column,
                                    position.lineNumber,
                                    position.column
                                )
                            );

                            isApplyingEdit = false;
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