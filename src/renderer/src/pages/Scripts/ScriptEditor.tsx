import { FC, useMemo, useRef } from "react";

type Props = { value: string; onChange: (value: string) => void; path: string };

export const ScriptEditor: FC<Props> = ({ value, onChange, path }) => {
  const highlightRef = useRef<HTMLPreElement>(null);
  const isBatch = /\.(?:bat|cmd)$/i.test(path);
  const tokens = useMemo(() => {
    const pattern = isBatch
      ? /(^\s*(?:rem\b|::)[^\n]*|"[^"\n]*"|%[^%\n]+%|![^!\n]+!|\b(?:echo|set|if|else|for|do|call|goto|exit|cd|pushd|popd|start|shift|pause)\b)/gim
      : /(^\s*#[^\n]*|'[^'\n]*'|"(?:[^"\\\n]|\\.)*"|\$[\w:?{}]+|\b(?:if|else|elseif|then|fi|for|while|do|done|function|return|export|local|echo|exit|param|foreach|switch|try|catch|finally)\b)/gim;
    const pieces: { text: string; kind: string; offset: number }[] = [];
    let position = 0;
    for (const match of value.matchAll(pattern)) {
      const index = match.index;
      if (index > position)
        pieces.push({
          text: value.slice(position, index),
          kind: "plain",
          offset: position,
        });
      const token = match[0];
      const kind = /^\s*(?:#|rem\b|::)/i.test(token)
        ? "comment"
        : /^["']/.test(token)
          ? "string"
          : /^[%$!]/.test(token)
            ? "variable"
            : "keyword";
      pieces.push({ text: token, kind, offset: index });
      position = index + token.length;
    }
    pieces.push({
      text: value.slice(position) + "\n",
      kind: "plain",
      offset: position,
    });
    return pieces;
  }, [value, isBatch]);

  return (
    <div className="script-editor">
      <pre ref={highlightRef} aria-hidden="true">
        {tokens.map((token) => (
          <span
            className={`script-editor__${token.kind}`}
            key={`${token.offset}-${token.kind}`}
          >
            {token.text}
          </span>
        ))}
      </pre>
      <textarea
        aria-label="Содержимое скрипта"
        spellCheck={false}
        wrap="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onScroll={(event) => {
          if (highlightRef.current) {
            highlightRef.current.scrollTop = event.currentTarget.scrollTop;
            highlightRef.current.scrollLeft = event.currentTarget.scrollLeft;
          }
        }}
      />
    </div>
  );
};
