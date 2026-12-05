"use client";

import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { PostgreSQL, sql } from "@codemirror/lang-sql";
import { HighlightStyle, indentUnit, syntaxHighlighting } from "@codemirror/language";
import { Prec } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";
import { tags } from "@lezer/highlight";
import CodeMirror, { type ReactCodeMirrorRef } from "@uiw/react-codemirror";
import { useMemo } from "react";

type CodeEditorProps = {
  value: string;
  language: string;
  onChange: (value: string) => void;
  onPasteBlocked: () => void;
  allowPaste?: boolean;
  readOnly?: boolean;
  // Cmd/Ctrl+Enter. Pass stable callbacks: a new one rebuilds the editor.
  onRun?: () => void;
  onCursor?: (position: { line: number; column: number }) => void;
  // For changes made from outside the editor, such as Reset.
  editorRef?: React.Ref<ReactCodeMirrorRef>;
};

// A dark editor in the colours people know from their own IDE.
const theme = EditorView.theme(
  {
    "&": {
      height: "100%",
      backgroundColor: "#0f1117",
      color: "#d4d7de",
      fontSize: "13.5px",
    },
    ".cm-scroller": {
      fontFamily: "var(--font-mono)",
      lineHeight: "1.65",
      padding: "0.5rem 0",
    },
    ".cm-content": { caretColor: "#e6e6e6" },
    ".cm-gutters": {
      backgroundColor: "#0f1117",
      color: "#4b5263",
      border: "none",
      paddingLeft: "0.5rem",
    },
    ".cm-lineNumbers .cm-gutterElement": { minWidth: "2.25rem", paddingRight: "1rem" },
    ".cm-activeLine": { backgroundColor: "rgb(255 255 255 / 0.04)" },
    ".cm-activeLineGutter": { backgroundColor: "transparent", color: "#c8ccd4" },
    ".cm-cursor, .cm-dropCursor": { borderLeftColor: "#e6e6e6", borderLeftWidth: "2px" },
    "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection": {
      backgroundColor: "#264f78 !important",
    },
    ".cm-matchingBracket": {
      backgroundColor: "rgb(255 255 255 / 0.1)",
      outline: "1px solid rgb(255 255 255 / 0.25)",
    },
    ".cm-selectionMatch": { backgroundColor: "rgb(255 255 255 / 0.08)" },
    "&.cm-focused": { outline: "none" },
  },
  { dark: true },
);

const colours = syntaxHighlighting(
  HighlightStyle.define([
    {
      tag: [tags.keyword, tags.controlKeyword, tags.operatorKeyword, tags.modifier],
      color: "#c678dd",
    },
    {
      tag: [tags.function(tags.variableName), tags.function(tags.propertyName)],
      color: "#61afef",
    },
    { tag: [tags.definition(tags.variableName)], color: "#e5c07b" },
    { tag: [tags.typeName, tags.className, tags.namespace], color: "#e5c07b" },
    { tag: [tags.string, tags.special(tags.string), tags.regexp], color: "#98c379" },
    { tag: [tags.number, tags.bool, tags.null, tags.atom], color: "#d19a66" },
    {
      tag: [tags.comment, tags.lineComment, tags.blockComment],
      color: "#6a7282",
      fontStyle: "italic",
    },
    { tag: [tags.propertyName, tags.attributeName], color: "#e06c75" },
    { tag: [tags.operator, tags.derefOperator], color: "#56b6c2" },
    { tag: [tags.tagName], color: "#e06c75" },
    { tag: [tags.punctuation, tags.bracket], color: "#abb2bf" },
    { tag: [tags.self, tags.standard(tags.variableName)], color: "#e06c75" },
  ]),
);

function languageSupport(language: string) {
  if (language === "python") return python();
  if (language === "sql") return sql({ dialect: PostgreSQL, upperCaseKeywords: false });
  return javascript({ jsx: true, typescript: language === "typescript" });
}

export function CodeEditor({
  value,
  language,
  onChange,
  onPasteBlocked,
  allowPaste = false,
  readOnly = false,
  onRun,
  onCursor,
  editorRef,
}: CodeEditorProps) {
  const extensions = useMemo(() => {
    const blockPaste = EditorView.domEventHandlers({
      paste: (event) => {
        event.preventDefault();
        onPasteBlocked();
        return true;
      },
      drop: (event) => {
        event.preventDefault();
        onPasteBlocked();
        return true;
      },
    });
    const runKey = Prec.highest(
      keymap.of([
        {
          key: "Mod-Enter",
          run: () => {
            onRun?.();
            return true;
          },
        },
      ]),
    );
    const cursor = EditorView.updateListener.of((update) => {
      if (!update.selectionSet && !update.docChanged) return;
      const head = update.state.selection.main.head;
      const line = update.state.doc.lineAt(head);
      onCursor?.({ line: line.number, column: head - line.from + 1 });
    });
    return [
      languageSupport(language),
      indentUnit.of(language === "python" ? "    " : "  "),
      theme,
      colours,
      runKey,
      cursor,
      ...(allowPaste ? [] : [blockPaste]),
    ];
  }, [language, onPasteBlocked, allowPaste, onRun, onCursor]);

  return (
    <CodeMirror
      ref={editorRef}
      value={value}
      onChange={onChange}
      extensions={extensions}
      theme="none"
      height="100%"
      editable={!readOnly}
      readOnly={readOnly}
      className="h-full"
      basicSetup={{
        foldGutter: false,
        highlightActiveLine: true,
        highlightActiveLineGutter: true,
        autocompletion: false,
        defaultKeymap: true,
        tabSize: language === "python" ? 4 : 2,
      }}
      aria-label="Your solution"
    />
  );
}
