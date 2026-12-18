'use client';

import { useEffect, useRef, useState } from 'react';
import { Play, Volume2, VolumeX } from 'lucide-react';

/**
 * The keynote film in a landscape phone frame.
 *
 * Browsers only autoplay muted video, so it starts muted and plays while at
 * least half of it is on screen (IntersectionObserver), pausing when it
 * leaves. A button turns the sound on. With reduced motion it never starts by
 * itself: the visitor presses play.
 */
export function V2Video({ src, poster }: { src: string; poster: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.play().catch(() => {
            // Autoplay refused (e.g. data saver): the play button remains.
          });
        } else {
          el.pause();
        }
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div className="relative rounded-[44px] bg-[#141413] p-3 shadow-[0_40px_90px_-30px_rgba(0,0,0,0.55)] ring-1 ring-black/10 sm:p-4">
      <div className="relative aspect-video overflow-hidden rounded-[32px] bg-black">
        <video
          ref={video}
          src={src}
          poster={poster}
          muted={muted}
          playsInline
          loop
          preload="metadata"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onClick={(e) => {
            const v = e.currentTarget;
            if (v.paused) v.play();
            else v.pause();
          }}
          className="h-full w-full cursor-pointer object-cover"
          aria-label="Campus Store keynote film"
        />
        {!playing && (
          <button
            type="button"
            onClick={() => video.current?.play()}
            className="absolute inset-0 m-auto flex h-20 w-20 items-center justify-center rounded-full bg-white/90 text-[#141413] shadow-xl transition-transform hover:scale-105"
            aria-label="Play the film"
          >
            <Play className="ml-1 h-8 w-8" aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          onClick={() => setMuted((m) => !m)}
          className="absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-full bg-black/70 px-4 py-2 text-sm font-bold text-white backdrop-blur transition-colors hover:bg-black/85"
        >
          {muted ? <VolumeX className="h-4 w-4" aria-hidden="true" /> : <Volume2 className="h-4 w-4" aria-hidden="true" />}
          {muted ? 'tap for sound' : 'sound on'}
        </button>
      </div>
      {/* camera notch, for the phone look */}
      <span aria-hidden="true" className="absolute left-1.5 top-1/2 h-14 w-1.5 -translate-y-1/2 rounded-full bg-white/10 sm:left-2" />
    </div>
  );
}
