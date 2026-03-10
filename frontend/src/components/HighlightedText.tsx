import { highlightText } from "../utils/highlight";

interface HighlightedTextProps {
  text: string;
  terms: string[];
}

export function HighlightedText({ text, terms }: HighlightedTextProps) {
  const parts = highlightText(text, terms);

  return (
    <p className="text-soft whitespace-pre-wrap text-sm leading-7">
      {parts.map((part, index) => (
        <span
          key={index}
          className={
            part.match
              ? "mx-0.5 inline rounded-lg border border-amber-400/30 bg-amber-400/16 px-1.5 py-0.5 font-medium text-amber-50 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
              : ""
          }
        >
          {part.text}
        </span>
      ))}
    </p>
  );
}
