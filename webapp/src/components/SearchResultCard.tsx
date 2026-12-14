import Image from "next/image";
import type Hls from "hls.js";
import { useState, useRef, useEffect } from "react";

export interface SearchResult {
  id: string;
  title: string;
  folder: string;
  imageUrl?: string;
  videoUrl?: string;
  url: string;
  source: "chrome" | "pinterest" | "x";
  description?: string;
  author?: string;
}

interface SearchResultCardProps {
  result: SearchResult;
  revealDelay?: number; // ms stagger for scroll reveal
}

function getDomainFromUrl(url: string): string {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname.replace("www.", "");
  } catch {
    return "";
  }
}

function upgradePinterestImageUrl(url: string): string {
  return url.replace(/\/\d+x\//, "/736x/");
}

function getScreenshotUrl(url: string): string {
  return `https://v1.screenshot.11ty.dev/${encodeURIComponent(url)}/opengraph/`;
}

function getFaviconUrl(url: string): string {
  try {
    const domain = new URL(url).hostname;
    return `https://www.google.com/s2/favicons?domain=${domain}&sz=64`;
  } catch {
    return "";
  }
}

function cleanPinterestTitle(title: string): string {
  // Strip the auto-generated "This may contain: an image of ..." prefix Pinterest adds
  return title.replace(/^this may contain:?\s*/i, "").trim();
}

export default function SearchResultCard({ result, revealDelay = 0 }: SearchResultCardProps) {
  const isPinterest = result.source === "pinterest";
  const domain = getDomainFromUrl(result.url);
  const displayTitle = isPinterest ? cleanPinterestTitle(result.title) : result.title;
  const [screenshotLoaded, setScreenshotLoaded] = useState(false);
  const [screenshotError, setScreenshotError] = useState(false);
  const [pinImgError, setPinImgError] = useState(false);

  // Scroll reveal
  const cardRef = useRef<HTMLElement>(null);
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setRevealed(true); observer.disconnect(); } },
      { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const hasPinterestImage = (isPinterest || result.source === "x") && result.imageUrl && !result.imageUrl.includes("favicon") && !pinImgError;
  const [failedVideoUrl, setFailedVideoUrl] = useState<string>();
  const videoUrl = isPinterest && result.videoUrl !== failedVideoUrl ? result.videoUrl : undefined;
  const screenshotUrl = result.source === "chrome" ? getScreenshotUrl(result.url) : null;
  const faviconUrl = getFaviconUrl(result.url);

  const categoryLabel = result.folder && result.folder !== "Bookmarks"
    ? result.folder.split("/").pop() || result.folder
    : domain;

  return (
    <article
      ref={cardRef}
      className="group relative flex flex-col bg-[#f4f4f4] rounded-2xl overflow-hidden"
      style={{
        opacity: revealed ? 1 : 0,
        transform: revealed ? "translateY(0px)" : "translateY(22px)",
        transition: `opacity 0.6s cubic-bezier(0.22, 1, 0.36, 1) ${revealDelay}ms, transform 0.6s cubic-bezier(0.22, 1, 0.36, 1) ${revealDelay}ms, box-shadow 500ms ease-out`,
        boxShadow: "0 0 0 rgba(0,0,0,0)",
      }}
      onMouseEnter={e => (e.currentTarget.style.boxShadow = "0 12px 40px rgba(0,0,0,0.08), 0 3px 10px rgba(0,0,0,0.04)")}
      onMouseLeave={e => (e.currentTarget.style.boxShadow = "0 0 0 rgba(0,0,0,0)")}
    >
      {/* Image container — landscape for screenshots, portrait for Pinterest pins */}
      <div className="px-2.5 pt-2.5 pb-0">
        <div className={`relative w-full aspect-video rounded-xl overflow-hidden ${hasPinterestImage ? "bg-[#e8e8e8]" : "bg-gray-200"}`}>

          {/* Image */}
          {videoUrl ? (
            revealed && <PinterestVideo
              key={videoUrl}
              src={videoUrl}
              poster={result.imageUrl}
              title={displayTitle}
              onError={setFailedVideoUrl}
            />
          ) : hasPinterestImage ? (
            <Image
              src={upgradePinterestImageUrl(result.imageUrl!)}
              alt={result.title}
              fill
              className="object-contain transition-all duration-300 group-hover:scale-[1.02]"
              unoptimized
              onError={() => setPinImgError(true)}
            />
          ) : (
            <>
              {/* Favicon placeholder — visible until screenshot loads, stays if screenshot fails */}
              <div
                className={`absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#f8fffe] to-[#eef7f4] transition-opacity duration-300 ${
                  screenshotLoaded && !screenshotError ? "opacity-0" : "opacity-100"
                }`}
              >
                {faviconUrl ? (
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-12 h-12 rounded-xl bg-white shadow-sm flex items-center justify-center p-2.5">
                      <Image
                        src={faviconUrl}
                        alt=""
                        width={40}
                        height={40}
                        className="object-contain w-auto h-auto max-w-full max-h-full"
                        unoptimized
                      />
                    </div>
                    {domain && result.source !== "x" && (
                      <span className="text-[10px] text-gray-400 font-medium">{domain}</span>
                    )}
                  </div>
                ) : (
                  <span className="text-[10px] text-gray-300 font-medium">{result.source === "x" ? "" : domain}</span>
                )}
              </div>

              {/* Screenshot — fades in on load, hidden on error (favicon stays) */}
              {screenshotUrl && !screenshotError && (
                <Image
                  src={screenshotUrl}
                  alt={result.title}
                  fill
                  className={`object-cover transition-all duration-500 group-hover:scale-[1.02] ${
                    screenshotLoaded ? "opacity-100" : "opacity-0"
                  }`}
                  unoptimized
                  onLoad={() => setScreenshotLoaded(true)}
                  onError={() => setScreenshotError(true)}
                />
              )}
            </>
          )}

          {/* Hover overlay — blur + Open button */}
          {!videoUrl && <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 backdrop-blur-[0px] group-hover:backdrop-blur-[3px] transition-all duration-300 flex items-center justify-center">
            <span className="opacity-0 group-hover:opacity-100 transition-all duration-200 delay-75 bg-white/90 text-gray-700 text-xs font-semibold px-5 py-2 rounded-full shadow-sm tracking-wide">
              Open
            </span>
          </div>}
        </div>
      </div>

      {/* Title + meta */}
      <div className="px-3 pt-2.5 pb-3 flex flex-col gap-1">
        <h3 className="text-[12px] sm:text-[13px] font-semibold text-gray-700 leading-snug truncate">
          <a href={result.url} target="_blank" rel="noopener noreferrer"
             className={videoUrl ? "hover:underline" : "after:absolute after:inset-0"}>
            {displayTitle}
          </a>
        </h3>
        {result.source !== "x" && <div className="flex items-center justify-between gap-1">
          {!isPinterest && (
            <span className="text-[10px] text-gray-400 truncate">{domain}</span>
          )}
          {isPinterest && (
            <span className="w-1.5 h-1.5 rounded-full bg-[#E60023]/40 shrink-0" />
          )}
          <span className="text-[10px] font-medium text-gray-400/70 uppercase tracking-wider truncate text-right flex-1">
            {categoryLabel}
          </span>
        </div>}
      </div>
    </article>
  );
}

function PinterestVideo({ src, poster, title, onError }: {
  src: string;
  poster?: string;
  title: string;
  onError: (src: string) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const isStream = /\.m3u8(?:[?#]|$)/i.test(src);
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let wasVisible = false;
    let shouldPlay = !reducedMotion.matches;
    const observer = new IntersectionObserver(([entry]) => {
      const isVisible = entry.intersectionRatio >= 0.5;
      if (wasVisible && !isVisible) {
        shouldPlay = !video.paused;
        video.pause();
      } else if (!wasVisible && isVisible && shouldPlay && !reducedMotion.matches) {
        video.play().catch(() => {});
      }
      wasVisible = isVisible;
    }, { threshold: 0.5 });
    let disposed = false;
    let hls: Hls | undefined;
    if (!isStream || video.canPlayType("application/vnd.apple.mpegurl")) {
      if (isStream) video.src = src;
      observer.observe(video);
    } else {
      import("hls.js").then(({ default: Player }) => {
        if (disposed) return;
        if (!Player.isSupported()) {
          onError(src);
          return;
        }
        const player = new Player({ maxBufferLength: 10, maxMaxBufferLength: 20 });
        hls = player;
        player.on(Player.Events.ERROR, (_event, error) => {
          if (error.fatal) onError(src);
        });
        player.on(Player.Events.MEDIA_ATTACHED, () => {
          player.loadSource(src);
          observer.observe(video);
        });
        player.attachMedia(video);
      }).catch(() => { if (!disposed) onError(src); });
    }
    return () => {
      disposed = true;
      observer.disconnect();
      hls?.destroy();
    };
  }, [isStream, onError, src]);

  return (
    <video ref={videoRef} src={isStream ? undefined : src} poster={poster} aria-label={title}
      className="absolute inset-0 h-full w-full object-contain"
      preload="none" muted playsInline loop controls onError={() => onError(src)} />
  );
}
