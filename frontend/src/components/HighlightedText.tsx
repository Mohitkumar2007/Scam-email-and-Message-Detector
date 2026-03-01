import { highlightText } from "../utils/highlight";

interface HighlightedTextProps {
  text: string;
  terms: string[];
}

export function HighlightedText({ text, terms }: HighlightedTextProps) {
  const parts = highlightText(text, terms);
  return (
    <p className="text-sm leading-relaxed text-slate-200 whitespace-pre-wrap">
      {parts.map((part, idx) => (
        <span
          key={idx}
          className={
            part.match
              ? "bg-red-500/20 text-red-200 border-b border-red-400/60"
              : ""
          }
        >
          {part.text}
        </span>
      ))}
    </p>
  );
}
