import React, { type ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";

// Never rewrite article text while rendering it.
function plainText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(plainText).join("");
  if (React.isValidElement<{ children?: ReactNode }>(node)) return plainText(node.props.children);
  return "";
}

// Keep punctuation between Arabic words inside the same run in mixed-script text.
const arabicRun = /((?:[«»﴿﴾]\s*)?(?:\.{3}|…)?\s*[\p{Script_Extensions=Arabic}\u200C\u200D]+(?:[\p{Script_Extensions=Arabic}\u200C\u200D\s،؛؟,:;.!?…()]*[\p{Script_Extensions=Arabic}\u200C\u200D])?(?:\s*(?:\.{3}|…))?\s*[«»﴿﴾]?)/gu;
function isolateArabic(node: ReactNode): ReactNode {
  if (typeof node === "string") {
    return node.split(arabicRun).map((part, i) =>
      /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/u.test(part)
        ? <span key={i} lang="ar" dir="rtl" className="arabic-run">{part}</span>
        : part
    );
  }
  if (Array.isArray(node)) return node.map(isolateArabic);
  if (React.isValidElement<{ children?: ReactNode }>(node) && node.props.children !== undefined) {
    return React.cloneElement(node, undefined, isolateArabic(node.props.children));
  }
  return node;
}

const auto = (Tag: "p" | "h1" | "h2" | "h3" | "li" | "blockquote") => {
  const C = ({ node: _node, children, ...props }: { node?: unknown } & React.HTMLAttributes<HTMLElement>) => {
    const text = plainText(children).trim();
    const firstLetter = text.match(/[\p{L}]/u)?.[0] ?? "";
    const arabic = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/u.test(firstLetter);
    // An RTL block already supplies the bidi context for its full passage.
    // Isolating fragments inside it can reorder them around neutral punctuation.
    return (
      <Tag {...props} dir={arabic ? "rtl" : "ltr"} lang={arabic ? "ar" : undefined} style={{ ...props.style, textAlign: arabic ? "right" : "left" }}>
        {arabic ? children : isolateArabic(children)}
      </Tag>
    );
  };
  return C;
};
const components = {
  p: auto("p"), h1: auto("h1"), h2: auto("h2"), h3: auto("h3"), li: auto("li"), blockquote: auto("blockquote"),
} as Components;

export default function Markdown({ children }: { children: string }) {
  return (
    <div className="prose-post">
      <ReactMarkdown components={components}>{children}</ReactMarkdown>
    </div>
  );
}
