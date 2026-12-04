import { CSSProperties, FC, useMemo, useRef } from "react";
import { useTranslation } from "@renderer/shared/hooks/useTranslation";

type Props = { value: string; onChange: (value: string) => void; path: string };

export const ScriptEditor: FC<Props> = ({ value, onChange, path }) => {
  const t = useTranslation();
  const highlightRef = useRef<HTMLPreElement>(null);
  const linesRef = useRef<HTMLPreElement>(null);
  const lineCount = useMemo(() => value.split("\n").length, [value]);
  const lineNumbers = useMemo(
    () => Array.from({ length: lineCount }, (_, index) => index + 1).join("\n"),
    [lineCount],
  );
  const isBatch = /\.(?:bat|cmd)$/i.test(path);
  const isPowerShell = /\.ps1$/i.test(path);
  const tokens = useMemo(() => {
    const pattern = isBatch
      ? /(^\s*(?:rem\b|::)[^\n]*|"[^"\n]*"|%[^%\n]+%|![^!\n]+!|\b(?:echo|set|if|else|for|do|call|goto|exit|cd|pushd|popd|start|shift|pause)\b)/gim
      : isPowerShell
        ? /(^\s*#[^\n]*|'[^'\n]*'|"(?:[^"\\\n]|\\.)*"|\$[\w:?{}]+|\b(?:if|else|elseif|for|foreach|while|do|function|return|exit|param|switch|try|catch|finally|throw|break|continue)\b|\b(?:Get|Set|New|Remove|Write|Read|Start|Stop|Test)-[\w-]+\b)/gim
        : /(^\s*#[^\n]*|'[^'\n]*'|"(?:[^"\\\n]|\\.)*"|\$[\w:?{}]+|\b(?:if|else|elif|then|fi|for|while|do|done|case|esac|function|return|export|local|echo|exit)\b)/gim;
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
  }, [value, isBatch, isPowerShell]);

  return (
    <div
      className="script-editor"
      style={
        {
          "--gutter-width": `${Math.max(48, String(lineCount).length * 8 + 24)}px`,
        } as CSSProperties
      }
    >
      <pre ref={linesRef} className="script-editor__lines" aria-hidden="true">
        {lineNumbers}
      </pre>
      <pre
        ref={highlightRef}
        className="script-editor__highlight"
        aria-hidden="true"
      >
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
        aria-label={t("scriptContentsLabel")}
        spellCheck={false}
        wrap="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onScroll={(event) => {
          if (highlightRef.current) {
            highlightRef.current.scrollTop = event.currentTarget.scrollTop;
            highlightRef.current.scrollLeft = event.currentTarget.scrollLeft;
          }
          if (linesRef.current)
            linesRef.current.scrollTop = event.currentTarget.scrollTop;
        }}
      />
    </div>
  );
};
