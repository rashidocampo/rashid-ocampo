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


// A passage that opens in Arabic and then explains or cites it in Latin script
// (e.g. "«لَا تَفْرَحْ»: huwag kang magyabang…" or "**«…»** — al-Bukhārī 7047")
// is split so the Arabic sits on its own right-aligned line with the
// Tagalog/English directly below it, instead of one mixed RTL paragraph.
const latin = /\p{Script=Latin}/u;
const neutralBefore = /[\s:—–\-("“*]/;
type Split = { lead: ReactNode[]; rest: ReactNode[]; found: boolean };
function splitAtLatin(node: ReactNode): Split {
  if (typeof node === "string") {
    const m = node.match(latin);
    if (!m || m.index === undefined) return { lead: [node], rest: [], found: false };
    let at = m.index;
    while (at > 0 && neutralBefore.test(node[at - 1])) at--;
    const before = node.slice(0, at);
    const after = node.slice(at).replace(/^[\s:]+/, "");
    return { lead: before ? [before] : [], rest: after ? [after] : [], found: true };
  }
  if (Array.isArray(node)) {
    const lead: ReactNode[] = [];
    const rest: ReactNode[] = [];
    let found = false;
    for (const child of node) {
      if (found) { rest.push(child); continue; }
      const r = splitAtLatin(child);
      lead.push(...r.lead);
      rest.push(...r.rest);
      found = r.found;
    }
    return { lead, rest, found };
  }
  if (React.isValidElement<{ children?: ReactNode }>(node) && node.props.children !== undefined) {
    const r = splitAtLatin(node.props.children);
    if (!r.found) return { lead: [node], rest: [], found: false };
    return {
      lead: r.lead.length ? [React.cloneElement(node, { key: "l" }, ...r.lead)] : [],
      rest: r.rest.length ? [React.cloneElement(node, { key: "r" }, ...r.rest)] : [],
      found: true,
    };
  }
  return { lead: [node], rest: [], found: false };
}
// Strip separators left dangling at the end of the Arabic part.
function trimEnd(nodes: ReactNode[]): ReactNode[] {
  const out = [...nodes];
  const last = out[out.length - 1];
  if (typeof last === "string") {
    const t = last.replace(/[\s:—–\-]+$/u, "");
    if (t) out[out.length - 1] = t; else out.pop();
  }
  return out;
}

const auto = (Tag: "p" | "h1" | "h2" | "h3" | "li" | "blockquote") => {
  const C = ({ node: _node, children, ...props }: { node?: unknown } & React.HTMLAttributes<HTMLElement>) => {
    const text = plainText(children).trim();
    const firstLetter = text.match(/[\p{L}]/u)?.[0] ?? "";
    const arabic = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/u.test(firstLetter);
    const latinCount = (text.match(/\p{Script=Latin}/gu) ?? []).length;
    if (arabic && latinCount >= 3 && (Tag === "p" || Tag === "li" || Tag === "blockquote")) {
      const { lead, rest, found } = splitAtLatin(children);
      const head = trimEnd(lead);
      if (found && head.length && rest.length) {
        return (
          <Tag {...props} dir="ltr" style={{ ...props.style, textAlign: "left" }} className={[props.className, "ar-pair"].filter(Boolean).join(" ")}>
            <span lang="ar" dir="rtl" className="ar-pair-arabic">{head}</span>
            <span className="ar-pair-gloss">{isolateArabic(rest)}</span>
          </Tag>
        );
      }
    }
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
