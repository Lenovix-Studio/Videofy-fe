"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Gauge,
  Maximize,
  Minimize,
  Pause,
  PictureInPicture,
  PictureInPicture2,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatTime } from "@/lib/helper";

interface CustomMediaPlayerProps {
  src: string;
  poster?: string;
  autoPlay?: boolean;
  startTime?: number;
  onPlay?: () => void;
  onPause?: () => void;
  onTimeUpdate?: (currentTime: number) => void;
  onReady?: () => void;
}

export function CustomMediaPlayer({
  src,
  poster,
  autoPlay = false,
  startTime,
  onPlay,
  onPause,
  onTimeUpdate,
  onReady,
}: CustomMediaPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const controlsTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seekFeedbackTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const resumeAppliedRef = useRef(false);
  const seekFeedbackIdRef = useRef(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [playbackNotice, setPlaybackNotice] = useState<string | null>(null);
  const [seekFeedback, setSeekFeedback] = useState<{
    time: number;
    id: number;
  } | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPiP, setIsPiP] = useState(false);
  const [canUsePiP, setCanUsePiP] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [showControls, setShowControls] = useState(true);
  const [hoverTime, setHoverTime] = useState<number | null>(null);
  const [hoverPercent, setHoverPercent] = useState(0);

  useEffect(() => {
    const video = videoRef.current;
    if (
      !video ||
      !Number.isFinite(duration) ||
      duration <= 0 ||
      typeof startTime !== "number" ||
      resumeAppliedRef.current
    ) {
      return;
    }

    video.currentTime = Math.min(Math.max(startTime, 0), duration);
    resumeAppliedRef.current = true;
  }, [duration, startTime]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const savedVolume = localStorage.getItem("videofy_volume");
    const savedMuted = localStorage.getItem("videofy_muted");

    if (savedVolume !== null) {
      const parsedVolume = Number(savedVolume);
      const savedVolumeValue = Number.isFinite(parsedVolume)
        ? Math.min(Math.max(parsedVolume, 0), 1)
        : 1;
      video.volume = savedVolumeValue;
    }

    if (savedMuted !== null) {
      const muted = savedMuted === "true";
      video.muted = muted;
    }
  }, []);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video || error) return;

    setPlaybackNotice(null);
    if (video.paused) {
      video.play().catch((playError: unknown) => {
        const message =
          playError instanceof DOMException &&
          playError.name === "NotAllowedError"
            ? "Browser memblokir pemutaran otomatis. Tekan putar untuk mencoba lagi."
            : "Video tidak dapat diputar. Coba muat ulang video.";
        setPlaybackNotice(message);
      });
    } else {
      video.pause();
    }
  }, [error]);

  const skipTime = useCallback((seconds: number) => {
    const video = videoRef.current;
    if (!video || !Number.isFinite(video.duration) || video.duration <= 0)
      return;
    video.currentTime = Math.min(
      Math.max(video.currentTime + seconds, 0),
      video.duration,
    );
  }, []);

  const seekByKeyboard = useCallback(
    (seconds: number) => {
      const video = videoRef.current;
      if (!video || !Number.isFinite(video.duration) || video.duration <= 0) {
        return;
      }

      const nextTime = Math.min(
        Math.max(video.currentTime + seconds, 0),
        video.duration,
      );
      video.currentTime = nextTime;
      setCurrentTime(nextTime);
      onTimeUpdate?.(nextTime);

      const id = ++seekFeedbackIdRef.current;
      setSeekFeedback({ time: nextTime, id });
      if (seekFeedbackTimeoutRef.current) {
        clearTimeout(seekFeedbackTimeoutRef.current);
      }
      seekFeedbackTimeoutRef.current = setTimeout(
        () => setSeekFeedback(null),
        1100,
      );
    },
    [onTimeUpdate],
  );

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    const nextMuted = !isMuted;
    if (!nextMuted && video.volume === 0) {
      video.volume = volume > 0 ? volume : 0.5;
    }
    video.muted = nextMuted;
    setIsMuted(nextMuted);
    localStorage.setItem("videofy_muted", String(nextMuted));
  }, [isMuted, volume]);

  const handleVolumeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const nextVolume = Number(event.target.value);
    const video = videoRef.current;
    setVolume(nextVolume);

    if (video) {
      video.volume = nextVolume;
      video.muted = nextVolume === 0;
      setIsMuted(nextVolume === 0);
      localStorage.setItem("videofy_volume", String(nextVolume));
      localStorage.setItem("videofy_muted", String(nextVolume === 0));
    }
  };

  const toggleFullscreen = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    setPlaybackNotice(null);
    if (document.fullscreenElement !== container) {
      container.requestFullscreen().catch(() => {
        setPlaybackNotice("Mode layar penuh tidak tersedia di browser ini.");
      });
    } else {
      document.exitFullscreen().catch(() => {
        setPlaybackNotice("Gagal keluar dari mode layar penuh.");
      });
    }
  }, []);

  const togglePiP = useCallback(async () => {
    const video = videoRef.current;
    if (!video) return;

    setPlaybackNotice(null);
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (document.pictureInPictureEnabled) {
        await video.requestPictureInPicture();
      } else {
        setPlaybackNotice("Picture-in-picture tidak didukung browser ini.");
      }
    } catch {
      setPlaybackNotice("Gagal membuka picture-in-picture.");
    }
  }, []);

  const changePlaybackRate = (rate: number) => {
    if (!videoRef.current) return;
    videoRef.current.playbackRate = rate;
    setPlaybackRate(rate);
  };

  const handleSeek = (event: React.ChangeEvent<HTMLInputElement>) => {
    const nextTime = Number(event.target.value);
    const video = videoRef.current;
    if (!video || !Number.isFinite(nextTime) || duration <= 0) return;

    const boundedTime = Math.min(Math.max(nextTime, 0), duration);
    video.currentTime = boundedTime;
    setCurrentTime(boundedTime);
    onTimeUpdate?.(boundedTime);
    setPlaybackNotice(null);
  };

  const syncDuration = useCallback(() => {
    const nextDuration = videoRef.current?.duration;
    if (
      typeof nextDuration === "number" &&
      Number.isFinite(nextDuration) &&
      nextDuration > 0
    ) {
      setDuration(nextDuration);
    }
  }, []);

  const handleTimeUpdate = () => {
    const time = videoRef.current?.currentTime;
    if (typeof time !== "number" || !Number.isFinite(time)) return;
    setCurrentTime(time);
    onTimeUpdate?.(time);
    syncDuration();
  };

  const handleProgress = () => {
    const video = videoRef.current;
    if (!video || video.buffered.length === 0) return;
    setBuffered(video.buffered.end(video.buffered.length - 1));
    syncDuration();
  };

  useEffect(() => {
    syncDuration();
  }, [src, syncDuration]);

  const handleMediaError = () => {
    const code = videoRef.current?.error?.code;
    const message =
      code === MediaError.MEDIA_ERR_NETWORK
        ? "Koneksi terputus saat memuat video."
        : code === MediaError.MEDIA_ERR_DECODE
          ? "File video tidak dapat diputar."
          : code === MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED
            ? "Format atau sumber video tidak didukung."
            : "Video gagal dimuat.";
    setError(message);
    setIsPlaying(false);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const target = event.target;
    const seekSlider =
      target instanceof HTMLInputElement &&
      target.dataset.seekControl === "true";

    if (seekSlider) {
      if (event.code === "ArrowLeft" || event.code === "ArrowRight") {
        event.preventDefault();
        seekByKeyboard(event.code === "ArrowLeft" ? -5 : 5);
      }
      return;
    }

    if (
      target instanceof HTMLElement &&
      (target.isContentEditable ||
        ["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName) ||
        target.closest('[role="menu"], [role="menuitem"]') ||
        (target.tagName === "BUTTON" &&
          event.code !== "ArrowLeft" &&
          event.code !== "ArrowRight"))
    ) {
      return;
    }

    switch (event.code) {
      case "Space":
      case "KeyK":
        event.preventDefault();
        togglePlay();
        break;
      case "ArrowLeft":
        event.preventDefault();
        seekByKeyboard(-5);
        break;
      case "ArrowRight":
        event.preventDefault();
        seekByKeyboard(5);
        break;
      case "ArrowUp":
      case "ArrowDown":
        event.preventDefault();
        if (videoRef.current) {
          const adjustment = event.code === "ArrowUp" ? 0.1 : -0.1;
          videoRef.current.volume = Math.min(
            Math.max(videoRef.current.volume + adjustment, 0),
            1,
          );
        }
        break;
      case "KeyF":
        event.preventDefault();
        toggleFullscreen();
        break;
      case "KeyM":
        event.preventDefault();
        toggleMute();
        break;
      case "KeyP":
        event.preventDefault();
        void togglePiP();
        break;
    }
  };

  useEffect(() => {
    const video = videoRef.current;
    const handleFullscreenChange = () =>
      setIsFullscreen(document.fullscreenElement === containerRef.current);
    const handleEnterPiP = () => setIsPiP(true);
    const handleLeavePiP = () => setIsPiP(false);

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    video?.addEventListener("enterpictureinpicture", handleEnterPiP);
    video?.addEventListener("leavepictureinpicture", handleLeavePiP);
    setCanUsePiP(
      Boolean(
        document.pictureInPictureEnabled && video?.requestPictureInPicture,
      ),
    );

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      video?.removeEventListener("enterpictureinpicture", handleEnterPiP);
      video?.removeEventListener("leavepictureinpicture", handleLeavePiP);
    };
  }, []);

  const scheduleControlsHide = () => {
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => {
      const container = containerRef.current;
      const activeElement = document.activeElement;
      if (!container?.contains(activeElement) || activeElement === container) {
        setShowControls(false);
      }
    }, 2800);
  };

  const revealControls = () => {
    setShowControls(true);
    if (isPlaying) scheduleControlsHide();
  };

  const retryVideo = () => {
    setError(null);
    videoRef.current?.load();
  };

  const progressPercent =
    duration > 0
      ? Math.min(Math.max((currentTime / duration) * 100, 0), 100)
      : 0;
  const bufferedPercent =
    duration > 0 ? Math.min(Math.max((buffered / duration) * 100, 0), 100) : 0;

  useEffect(
    () => () => {
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
      if (seekFeedbackTimeoutRef.current) {
        clearTimeout(seekFeedbackTimeoutRef.current);
      }
    },
    [],
  );

  return (
    <div
      ref={containerRef}
      className="group relative isolate h-full w-full select-none overflow-hidden rounded-[1.15rem] border border-white/10 bg-[#111615] shadow-[0_24px_70px_-34px_rgba(0,0,0,0.85)] outline-none focus-visible:ring-2 focus-visible:ring-[#E6B45B]"
      role="group"
      aria-label="Pemutar video"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseMove={revealControls}
      onPointerDown={revealControls}
      onFocusCapture={() => setShowControls(true)}
      onBlurCapture={(event) => {
        const nextTarget = event.relatedTarget;
        if (
          isPlaying &&
          (!(nextTarget instanceof Node) ||
            !event.currentTarget.contains(nextTarget))
        ) {
          scheduleControlsHide();
        }
      }}
      onMouseLeave={() => {
        setHoverTime(null);
        const container = containerRef.current;
        const activeElement = document.activeElement;
        if (
          isPlaying &&
          (!container?.contains(activeElement) || activeElement === container)
        ) {
          setShowControls(false);
        }
      }}
    >
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        autoPlay={autoPlay}
        playsInline
        preload="metadata"
        tabIndex={-1}
        aria-label="Video"
        className="h-full w-full cursor-pointer object-contain"
        onPlay={() => {
          setIsPlaying(true);
          setPlaybackNotice(null);
          setShowControls(true);
          scheduleControlsHide();
          onPlay?.();
        }}
        onPause={() => {
          setIsPlaying(false);
          onPause?.();
        }}
        onLoadStart={() => {
          resumeAppliedRef.current = false;
          setIsPlaying(false);
          setError(null);
          setPlaybackNotice(null);
          setCurrentTime(0);
          setDuration(0);
          setBuffered(0);
          setShowControls(true);
        }}
        onLoadedMetadata={syncDuration}
        onCanPlay={() => {
          syncDuration();
          onReady?.();
        }}
        onTimeUpdate={handleTimeUpdate}
        onDurationChange={syncDuration}
        onProgress={handleProgress}
        onRateChange={() => {
          if (videoRef.current) setPlaybackRate(videoRef.current.playbackRate);
        }}
        onVolumeChange={() => {
          if (videoRef.current) {
            setVolume(videoRef.current.volume);
            setIsMuted(videoRef.current.muted || videoRef.current.volume === 0);
          }
        }}
        onError={handleMediaError}
        onClick={() => {
          containerRef.current?.focus();
          togglePlay();
        }}
        onDoubleClick={toggleFullscreen}
      />

      {error && (
        <div
          className="pointer-events-auto absolute inset-0 z-20 flex items-center justify-center bg-black/45 px-5 text-center backdrop-blur-[2px]"
          aria-live="polite"
          role="alert"
        >
          <div className="flex max-w-sm flex-col items-center gap-3 text-white">
            <AlertCircle className="h-9 w-9 text-[#E6B45B]" />
            <p className="text-sm leading-relaxed text-white/85">{error}</p>
            <button
              type="button"
              onClick={retryVideo}
              className="rounded-full border border-white/20 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6B45B]"
            >
              Muat ulang
            </button>
          </div>
        </div>
      )}

      {seekFeedback && !error && (
        <div
          key={seekFeedback.id}
          className="pointer-events-none absolute right-3 top-3 z-20 sm:right-5 sm:top-5"
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          <div className="rounded-md border border-white/15 bg-[#111615]/90 px-3 py-1.5 text-xs font-medium tabular-nums text-white shadow-xl backdrop-blur-sm motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 motion-safe:duration-150">
            {formatTime(seekFeedback.time)} / {formatTime(duration)}
          </div>
        </div>
      )}

      {!isPlaying && !error && (
        <button
          type="button"
          aria-label="Putar video"
          onClick={() => {
            containerRef.current?.focus();
            togglePlay();
          }}
          className="absolute left-1/2 top-1/2 z-10 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-[#E6B45B] text-[#111615] shadow-[0_8px_35px_rgba(0,0,0,0.4)] transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:h-18 sm:w-18 motion-reduce:transition-none"
        >
          <Play className="ml-1 h-7 w-7 fill-current" />
        </button>
      )}

      <div
        className={`pointer-events-none absolute inset-0 z-10 flex flex-col justify-end bg-linear-to-t from-[#08100f]/95 via-[#08100f]/15 to-transparent px-3 pb-3 pt-16 transition-opacity duration-200 sm:px-5 sm:pb-5 ${
          showControls || !isPlaying || error ? "opacity-100" : "opacity-0"
        }`}
        onMouseMove={revealControls}
      >
        {playbackNotice && (
          <p
            className="mb-3 self-center rounded-full border border-white/15 bg-[#111615]/90 px-4 py-2 text-center text-xs text-white/85 shadow-lg"
            role="status"
          >
            {playbackNotice}
          </p>
        )}

        <div
          className="pointer-events-auto space-y-2 sm:space-y-3"
          onClick={(event) => event.stopPropagation()}
        >
          <div
            className="group/progress relative flex h-7 items-center"
            onMouseMove={(event) => {
              if (!duration) return;
              const rect = event.currentTarget.getBoundingClientRect();
              if (rect.width <= 0) return;
              const percent = Math.min(
                Math.max((event.clientX - rect.left) / rect.width, 0),
                1,
              );
              setHoverPercent(percent);
              setHoverTime(percent * duration);
            }}
            onMouseLeave={() => setHoverTime(null)}
          >
            <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 overflow-hidden rounded-full bg-white/25 transition-[height] group-hover/progress:h-1.5">
              <div
                className="h-full rounded-full bg-white/40"
                style={{ width: `${bufferedPercent}%` }}
              />
            </div>
            <div
              className="absolute left-0 top-1/2 z-10 h-1 -translate-y-1/2 rounded-full bg-[#E6B45B] transition-[height] group-hover/progress:h-1.5"
              style={{ width: `${progressPercent}%` }}
            />
            <span
              className="absolute top-1/2 z-20 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#111615] bg-[#E6B45B] opacity-0 shadow-[0_0_0_2px_rgba(230,180,91,0.3)] transition-opacity group-hover/progress:opacity-100 group-focus-within/progress:opacity-100"
              style={{ left: `${progressPercent}%` }}
            />
            <input
              type="range"
              min={0}
              max={duration}
              step="any"
              value={Math.min(currentTime, duration)}
              disabled={duration <= 0 || Boolean(error)}
              aria-label="Posisi video"
              data-seek-control="true"
              aria-valuetext={`${formatTime(currentTime)} dari ${formatTime(duration)}`}
              onChange={handleSeek}
              onMouseDown={() => setPlaybackNotice(null)}
              className="absolute inset-0 z-30 h-full w-full cursor-pointer opacity-0 focus-visible:rounded-full focus-visible:opacity-100 focus-visible:accent-[#E6B45B] disabled:cursor-not-allowed"
            />
            {hoverTime !== null && duration > 0 && (
              <div
                className="pointer-events-none absolute bottom-7 z-40 -translate-x-1/2 rounded-md border border-white/10 bg-[#111615] px-2 py-1 text-xs tabular-nums text-white shadow-xl"
                style={{ left: `${hoverPercent * 100}%` }}
              >
                {formatTime(hoverTime)}
              </div>
            )}
          </div>

          <div className="flex min-h-10 items-center justify-between gap-2 text-white">
            <div className="flex min-w-0 items-center gap-1 sm:gap-2">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? "Jeda video" : "Putar video"}
                title={isPlaying ? "Jeda (K)" : "Putar (K)"}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white transition-colors hover:bg-white/10 hover:text-[#E6B45B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6B45B]"
              >
                {isPlaying ? (
                  <Pause className="h-5 w-5 fill-current" />
                ) : (
                  <Play className="ml-0.5 h-5 w-5 fill-current" />
                )}
              </button>
              <button
                type="button"
                onClick={() => skipTime(-10)}
                aria-label="Mundur 10 detik"
                title="Mundur 10 detik"
                className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/10 hover:text-[#E6B45B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6B45B] sm:flex"
              >
                <RotateCcw className="h-4.5 w-4.5" />
              </button>
              <button
                type="button"
                onClick={() => skipTime(10)}
                aria-label="Maju 10 detik"
                title="Maju 10 detik"
                className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/10 hover:text-[#E6B45B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6B45B] sm:flex"
              >
                <RotateCw className="h-4.5 w-4.5" />
              </button>
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? "Nyalakan suara" : "Matikan suara"}
                title={isMuted ? "Nyalakan suara (M)" : "Matikan suara (M)"}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/10 hover:text-[#E6B45B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6B45B]"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="h-5 w-5" />
                ) : (
                  <Volume2 className="h-5 w-5" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                aria-label="Volume"
                onChange={handleVolumeChange}
                className="hidden h-1.5 w-16 cursor-pointer accent-[#E6B45B] sm:block"
              />
              <span className="ml-1 whitespace-nowrap text-[11px] tabular-nums text-white/80 sm:ml-2 sm:text-xs">
                {formatTime(currentTime)}
                <span className="px-1 text-white/40">/</span>
                {formatTime(duration)}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label="Kecepatan pemutaran"
                  className="flex h-10 items-center gap-1 rounded-full px-2 text-xs font-medium text-white/85 transition-colors hover:bg-white/10 hover:text-[#E6B45B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6B45B] sm:px-3 sm:text-sm"
                >
                  <Gauge className="h-4 w-4" />
                  <span>{playbackRate === 1 ? "1x" : `${playbackRate}x`}</span>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="min-w-28 border-white/10 bg-[#111615] text-white"
                >
                  {[0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((rate) => (
                    <DropdownMenuItem
                      key={rate}
                      onClick={() => changePlaybackRate(rate)}
                      className={`cursor-pointer focus:bg-white/10 focus:text-white ${
                        playbackRate === rate ? "text-[#E6B45B]" : ""
                      }`}
                    >
                      {rate === 1 ? "Normal" : `${rate}x`}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              {canUsePiP && (
                <button
                  type="button"
                  onClick={() => void togglePiP()}
                  aria-label={
                    isPiP
                      ? "Keluar dari picture-in-picture"
                      : "Picture-in-picture"
                  }
                  title="Picture-in-picture (P)"
                  className="hidden h-10 w-10 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/10 hover:text-[#E6B45B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6B45B] sm:flex"
                >
                  {isPiP ? (
                    <PictureInPicture2 className="h-5 w-5" />
                  ) : (
                    <PictureInPicture className="h-5 w-5" />
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label={isFullscreen ? "Keluar layar penuh" : "Layar penuh"}
                title="Layar penuh (F)"
                className="flex h-10 w-10 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/10 hover:text-[#E6B45B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6B45B]"
              >
                {isFullscreen ? (
                  <Minimize className="h-5 w-5" />
                ) : (
                  <Maximize className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
