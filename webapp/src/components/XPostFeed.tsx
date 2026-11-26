"use client";

import Image from "next/image";
import { Fragment, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import type { SearchResult } from "./SearchResultCard";

export default function XPostFeed({ result }: { result: SearchResult }) {
  const [imageFailed, setImageFailed] = useState(false);
  const author = result.author || "Saved post";
  const content = result.description || result.title;
  const text = result.author && content.startsWith(`${result.author} `)
    ? content.slice(result.author.length).trimStart() : content;
  return (
    <article className="min-w-0 rounded-2xl border border-[#5b9888]/15 bg-white/85 p-4 sm:p-5 shadow-sm sm:p-6">
      <div className="mb-4 flex items-center gap-3">
        <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#edf5f2]">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
            <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.64 7.584H.47l8.6-9.835L0 1.154h7.594l5.243 6.932 6.064-6.933Zm-1.29 19.49h2.039L6.487 3.24H4.3l13.31 17.403Z" />
          </svg>
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-[#303c37]">{author}</p>
        </div>
        <a href={result.url} target="_blank" rel="noopener noreferrer" aria-label={`Open post by ${author} on X`} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg p-2 text-[#65746d] hover:bg-[#edf5f2] focus-visible:outline-2 focus-visible:outline-[#5b9888]">
          <ArrowUpRight className="h-4 w-4" />
        </a>
      </div>
      <p className="whitespace-pre-wrap [overflow-wrap:anywhere] text-[15px] leading-7 text-[#303c37]">
        {text.split(/(https?:\/\/[^\s<>"]+)/gi).map((part, index) => {
          if (index % 2 === 0) return part;

          let href = part.replace(/[.,!?;:]+$/, "");
          // Keep balanced URL parentheses, but leave surrounding prose outside the link.
          while (href.endsWith(")") && href.split(")").length > href.split("(").length) {
            href = href.slice(0, -1);
          }
          try {
            new URL(href);
          } catch {
            return part;
          }

          return (
            <Fragment key={index}>
              <a href={href} target="_blank" rel="noopener noreferrer" className="text-[#367565] underline decoration-[#5b9888]/50 underline-offset-2 hover:text-[#245344] focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-[#5b9888]">{href}</a>
              {part.slice(href.length)}
            </Fragment>
          );
        })}
      </p>
      {result.imageUrl && !imageFailed && (
        <a href={result.url} target="_blank" rel="noopener noreferrer" className="mt-4 block overflow-hidden rounded-xl bg-[#edf2ef]">
          <Image src={result.imageUrl} alt="Media from saved X post" width={1000} height={1000} unoptimized onError={() => setImageFailed(true)} className="max-h-[680px] w-full h-auto object-contain" />
        </a>
      )}
    </article>
  );
}
