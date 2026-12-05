// Full-screen image viewer, like Slack's: tap an image to see it big, tap again to zoom, arrows or swipe
// between the images of one message, Esc or the X to close (5 Dec audit, Bill: the image player should
// be as nice as the video player).
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, ExternalLink, X } from "lucide-react";

export type ViewerImage = { url: string; name: string };

export function ImageViewer({
  images,
  start,
  onClose,
}: {
  images: ViewerImage[];
  start: number;
  onClose: () => void;
}) {
  const [i, setI] = useState(start);
  const [zoom, setZoom] = useState(false);
  const touchX = useRef<number | null>(null);
  const img = images[i];
  const go = (d: number) => {
    setZoom(false);
    setI((n) => (n + d + images.length) % images.length);
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (images.length > 1 && e.key === "ArrowRight") go(1);
      if (images.length > 1 && e.key === "ArrowLeft") go(-1);
    };
    document.addEventListener("keydown", key);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", key);
      document.body.style.overflow = prev;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [images.length, onClose]);
  if (!img) return null;
  const btn =
    "flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20";
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={img.name}
      className="fixed inset-0 z-[200] flex flex-col bg-black/90"
      onClick={onClose}
      onTouchStart={(e) => (touchX.current = e.touches[0]?.clientX ?? null)}
      onTouchEnd={(e) => {
        const x0 = touchX.current;
        const x1 = e.changedTouches[0]?.clientX;
        touchX.current = null;
        if (zoom || x0 == null || x1 == null || images.length < 2) return;
        if (Math.abs(x1 - x0) > 50) go(x1 < x0 ? 1 : -1);
      }}
    >
      <div
        className="flex items-center gap-2 px-3 py-2 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">
          {img.name}
          {images.length > 1 && (
            <span className="ml-2 font-normal text-white/60">
              {i + 1} of {images.length}
            </span>
          )}
        </span>
        <a
          href={img.url}
          target="_blank"
          rel="noreferrer noopener"
          className={btn}
          aria-label="Open original"
          title="Open original"
        >
          <ExternalLink className="h-5 w-5" />
        </a>
        <button
          type="button"
          className={btn}
          aria-label="Close"
          onClick={onClose}
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <div
        className={
          zoom
            ? "flex-1 overflow-auto"
            : "flex flex-1 items-center justify-center overflow-hidden p-2"
        }
      >
        <img
          src={img.url}
          alt={img.name}
          onClick={(e) => {
            e.stopPropagation();
            setZoom((z) => !z);
          }}
          className={
            zoom
              ? "max-w-none cursor-zoom-out"
              : "max-h-full max-w-full cursor-zoom-in object-contain"
          }
        />
      </div>
      {images.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous image"
            className={`${btn} absolute left-3 top-1/2 -translate-y-1/2`}
            onClick={(e) => {
              e.stopPropagation();
              go(-1);
            }}
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <button
            type="button"
            aria-label="Next image"
            className={`${btn} absolute right-3 top-1/2 -translate-y-1/2`}
            onClick={(e) => {
              e.stopPropagation();
              go(1);
            }}
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        </>
      )}
    </div>,
    document.body,
  );
}
