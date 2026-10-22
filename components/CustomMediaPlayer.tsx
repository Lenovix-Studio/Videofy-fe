"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  RotateCcw,
  RotateCw,
  PictureInPicture,
  PictureInPicture2,
  Loader2,
  Gauge,
  AlertCircle,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface CustomMediaPlayerProps {
  src: string;
  poster?: string;
  autoPlay?: boolean;
  startTime?: number;
  onPlay?: () => void;
  onPause?: () => void;
}

export function CustomMediaPlayer({
  src,
  poster,
  autoPlay = false,
  startTime,
  onPlay,
  onPause,
}: CustomMediaPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const controlsTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isWaiting, setIsWaiting] = useState(false);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPiP, setIsPiP] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [showControls, setShowControls] = useState(true);
  const [hoverTime, setHoverTime] = useState<number | null>(null);
  const [hoverPercent, setHoverPercent] = useState<number>(0);

  useEffect(() => {
    if (duration > 0 && typeof startTime === "number" && videoRef.current) {
      const video = videoRef.current;
      if (Math.abs(video.currentTime - startTime) > 0.5) {
        video.currentTime = startTime;
      }
    }
  }, [duration, startTime]);

  useEffect(() => {
    const savedVolume = localStorage.getItem("videofy_volume");
    const savedMuted = localStorage.getItem("videofy_muted");

    if (savedVolume !== null) {
      const vol = parseFloat(savedVolume);
      setVolume(vol);
      if (videoRef.current) videoRef.current.volume = vol;
    }

    if (savedMuted !== null) {
      const muted = savedMuted === "true";
      setIsMuted(muted);
      if (videoRef.current) videoRef.current.muted = muted;
    }
  }, []);

  const togglePlay = useCallback(() => {
    if (!videoRef.current || error) return;
    if (videoRef.current.paused) {
      videoRef.current.play().catch(() => {});
    } else {
      videoRef.current.pause();
    }
  }, [error]);

  const skipTime = useCallback((seconds: number) => {
    if (videoRef.current) {
      videoRef.current.currentTime = Math.min(
        Math.max(videoRef.current.currentTime + seconds, 0),
        videoRef.current.duration || 0,
      );
    }
  }, []);

  const toggleMute = useCallback(() => {
    if (!videoRef.current) return;
    const nextMuted = !videoRef.current.muted;
    videoRef.current.muted = nextMuted;
    setIsMuted(nextMuted);
    localStorage.setItem("videofy_muted", String(nextMuted));
  }, []);

  const handleVolumeChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = parseFloat(e.target.value);
      setVolume(val);
      if (videoRef.current) {
        videoRef.current.volume = val;
        const isNowMuted = val === 0;
        videoRef.current.muted = isNowMuted;
        setIsMuted(isNowMuted);
        localStorage.setItem("videofy_volume", String(val));
        localStorage.setItem("videofy_muted", String(isNowMuted));
      }
    },
    [],
  );

  const toggleFullscreen = useCallback(() => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch((err) => {
        console.error("Fullscreen error:", err);
      });
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }, []);

  const togglePiP = useCallback(async () => {
    if (!videoRef.current) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (document.pictureInPictureEnabled) {
        await videoRef.current.requestPictureInPicture();
      }
    } catch (err) {
      console.error("PiP error:", err);
    }
  }, []);

  const changePlaybackRate = useCallback((rate: number) => {
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
      setPlaybackRate(rate);
    }
  }, []);

  const handleProgressHover = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!duration) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const percent =
        Math.min(Math.max(0, e.clientX - rect.x), rect.width) / rect.width;
      setHoverPercent(percent);
      setHoverTime(percent * duration);
    },
    [duration],
  );

  const handleSeek = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    if (videoRef.current) {
      videoRef.current.currentTime = time;
      setCurrentTime(time);
    }
  }, []);

  const handlePlay = () => {
    setIsPlaying(true);
    onPlay?.();
  };
  const handlePause = () => {
    setIsPlaying(false);
    onPause?.();
  };
  const onWaiting = () => setIsWaiting(true);
  const onPlaying = () => {
    setIsWaiting(false);
    setIsInitialLoad(false);
  };
  const onTimeUpdate = () => {
    if (videoRef.current) setCurrentTime(videoRef.current.currentTime);
  };
  const onDurationChange = () => {
    if (videoRef.current) setDuration(videoRef.current.duration);
  };
  const onProgress = () => {
    if (videoRef.current && videoRef.current.buffered.length > 0) {
      const lastBuffered = videoRef.current.buffered.end(
        videoRef.current.buffered.length - 1,
      );
      setBuffered(lastBuffered);
    }
  };
  const onRateChange = () => {
    if (videoRef.current) setPlaybackRate(videoRef.current.playbackRate);
  };
  const onVolumeChange = () => {
    if (videoRef.current) {
      setVolume(videoRef.current.volume);
      setIsMuted(videoRef.current.muted || videoRef.current.volume === 0);
    }
  };
  const onError = () => {
    setError("Gagal memuat video. Pastikan format didukung.");
    setIsInitialLoad(false);
    setIsWaiting(false);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isInputActive =
        document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLTextAreaElement;
      if (isInputActive) return;

      switch (e.code) {
        case "Space":
        case "KeyK":
          e.preventDefault();
          togglePlay();
          break;
        case "ArrowLeft":
          e.preventDefault();
          skipTime(-5);
          break;
        case "ArrowRight":
          e.preventDefault();
          skipTime(5);
          break;
        case "ArrowUp":
          e.preventDefault();
          if (videoRef.current) {
            const nv = Math.min(videoRef.current.volume + 0.1, 1);
            videoRef.current.volume = nv;
          }
          break;
        case "ArrowDown":
          e.preventDefault();
          if (videoRef.current) {
            const nv = Math.max(videoRef.current.volume - 0.1, 0);
            videoRef.current.volume = nv;
          }
          break;
        case "KeyF":
          e.preventDefault();
          toggleFullscreen();
          break;
        case "KeyM":
          e.preventDefault();
          toggleMute();
          break;
        case "KeyP":
          e.preventDefault();
          togglePiP();
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [togglePlay, skipTime, toggleFullscreen, toggleMute, togglePiP]);

  useEffect(() => {
    const handleFs = () => setIsFullscreen(!!document.fullscreenElement);
    const handlePip = () => setIsPiP(!!document.pictureInPictureElement);
    document.addEventListener("fullscreenchange", handleFs);
    document.addEventListener("enterpictureinpicture", handlePip);
    document.addEventListener("leavepictureinpicture", handlePip);
    return () => {
      document.removeEventListener("fullscreenchange", handleFs);
      document.removeEventListener("enterpictureinpicture", handlePip);
      document.removeEventListener("leavepictureinpicture", handlePip);
    };
  }, []);

  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    if (isPlaying) {
      controlsTimeoutRef.current = setTimeout(
        () => setShowControls(false),
        3000,
      );
    }
  };

  const formatTime = (time: number) => {
    if (isNaN(time)) return "0:00";
    const mins = Math.floor(time / 60);
    const secs = Math.floor(time % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <div
      ref={containerRef}
      className="relative group w-full h-full overflow-hidden rounded-xl bg-black shadow-lg border border-border select-none"
      onMouseMove={handleMouseMove}
      onMouseLeave={() => isPlaying && setShowControls(false)}
    >
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        autoPlay={autoPlay}
        className="w-full h-full cursor-pointer object-contain"
        onPlay={handlePlay}
        onPause={handlePause}
        onWaiting={onWaiting}
        onPlaying={onPlaying}
        onTimeUpdate={onTimeUpdate}
        onDurationChange={onDurationChange}
        onProgress={onProgress}
        onRateChange={onRateChange}
        onVolumeChange={onVolumeChange}
        onError={onError}
        onClick={togglePlay}
        onDoubleClick={toggleFullscreen}
      />

      {/* Overlays */}
      <div
        className={`absolute inset-0 flex items-center justify-center pointer-events-none transition-opacity duration-300 ${
          isInitialLoad || isWaiting || error ? "opacity-100" : "opacity-0"
        }`}
      >
        <div className="bg-black/40 backdrop-blur-sm p-6 rounded-full">
          {error ? (
            <div className="flex flex-col items-center gap-2 text-destructive">
              <AlertCircle className="h-10 w-10" />
              <p className="text-sm font-medium">{error}</p>
            </div>
          ) : (
            <Loader2 className="h-10 w-10 text-primary animate-spin" />
          )}
        </div>
      </div>

      {/* Center Play Button Overlay (when paused) */}
      {!isPlaying && !isWaiting && !error && !isInitialLoad && (
        <div
          className="absolute inset-0 flex items-center justify-center bg-black/20 cursor-pointer"
          onClick={togglePlay}
        >
          <div className="bg-primary/90 text-primary-foreground p-5 rounded-full scale-100 hover:scale-110 transition-transform shadow-xl">
            <Play className="h-10 w-10 fill-current ml-1" />
          </div>
        </div>
      )}

      {/* Controls */}
      <div
        className={`absolute inset-0 bg-linear-to-t from-black/90 via-transparent to-transparent flex flex-col justify-end p-4 transition-opacity duration-500 ${
          showControls || !isPlaying || isWaiting || error
            ? "opacity-100"
            : "opacity-0 pointer-events-none"
        }`}
      >
        <div className="space-y-3" onClick={(e) => e.stopPropagation()}>
          {/* Progress Bar Area */}
          <div
            className="relative flex items-center group/progress h-4 cursor-pointer"
            onMouseMove={handleProgressHover}
            onMouseLeave={() => setHoverTime(null)}
          >
            {/* Background */}
            <div className="absolute w-full h-1.5 bg-white/20 rounded-full overflow-hidden">
              {/* Buffered */}
              <div
                className="h-full bg-white/30 transition-all duration-300"
                style={{ width: `${(buffered / duration) * 100}%` }}
              />
            </div>

            {/* Progress */}
            <div
              className="absolute h-1.5 bg-primary rounded-full z-10"
              style={{ width: `${(currentTime / duration) * 100}%` }}
            />

            {/* Knob */}
            <div
              className="absolute h-4 w-4 bg-primary border-2 border-white rounded-full shadow-md scale-0 group-hover/progress:scale-100 transition-transform z-20"
              style={{ left: `calc(${(currentTime / duration) * 100}% - 8px)` }}
            />

            <input
              type="range"
              min={0}
              max={duration || 0}
              step="any"
              value={currentTime}
              onChange={handleSeek}
              className="absolute w-full h-full opacity-0 cursor-pointer z-30"
            />

            {/* Tooltip */}
            {hoverTime !== null && (
              <div
                className="absolute bottom-6 -translate-x-1/2 bg-black/90 border border-white/10 px-2 py-1 rounded text-xs text-white font-mono pointer-events-none z-40 shadow-xl"
                style={{ left: `${hoverPercent * 100}%` }}
              >
                {formatTime(hoverTime)}
              </div>
            )}
          </div>

          {/* Bottom Actions */}
          <div className="flex items-center justify-between text-white">
            <div className="flex items-center gap-4">
              <button
                onClick={togglePlay}
                className="hover:text-primary transition-colors"
              >
                {isPlaying ? (
                  <Pause className="h-6 w-6" />
                ) : (
                  <Play className="h-6 w-6 fill-current" />
                )}
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => skipTime(-10)}
                  className="hover:text-primary transition-colors"
                >
                  <RotateCcw className="h-5 w-5" />
                </button>
                <button
                  onClick={() => skipTime(10)}
                  className="hover:text-primary transition-colors"
                >
                  <RotateCw className="h-5 w-5" />
                </button>
              </div>

              <div className="flex items-center gap-2 group/vol relative">
                <button
                  onClick={toggleMute}
                  className="hover:text-primary transition-colors"
                >
                  {isMuted ? (
                    <VolumeX className="h-6 w-6 text-destructive" />
                  ) : (
                    <Volume2 className="h-6 w-6" />
                  )}
                </button>
                <div className="w-0 overflow-hidden group-hover/vol:w-24 transition-all duration-300">
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={isMuted ? 0 : volume}
                    onChange={handleVolumeChange}
                    className="w-20 h-1.5 bg-white/30 rounded-lg appearance-none cursor-pointer accent-primary"
                  />
                </div>
              </div>

              <span className="text-sm font-mono tracking-tight">
                {formatTime(currentTime)}{" "}
                <span className="text-white/40 mx-1">/</span>{" "}
                {formatTime(duration)}
              </span>
            </div>

            <div className="flex items-center gap-4">
              <DropdownMenu>
                <DropdownMenuTrigger className="flex items-center gap-1.5 px-2 py-1 rounded-md hover:bg-white/10 transition-colors outline-none text-sm font-medium">
                  <Gauge className="h-4 w-4" />
                  <span>
                    {playbackRate === 1 ? "Normal" : `${playbackRate}x`}
                  </span>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="bg-zinc-900 border-zinc-800 text-white min-w-30"
                >
                  {[0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((rate) => (
                    <DropdownMenuItem
                      key={rate}
                      onClick={() => changePlaybackRate(rate)}
                      className={`cursor-pointer focus:bg-white/10 focus:text-white ${playbackRate === rate ? "bg-primary/20 text-primary" : ""}`}
                    >
                      {rate === 1 ? "Normal" : `${rate}x`}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <button
                onClick={togglePiP}
                className="hover:text-primary transition-colors hidden sm:block"
              >
                {isPiP ? (
                  <PictureInPicture2 className="h-5 w-5" />
                ) : (
                  <PictureInPicture className="h-5 w-5" />
                )}
              </button>

              <button
                onClick={toggleFullscreen}
                className="hover:text-primary transition-colors"
              >
                {isFullscreen ? (
                  <Minimize className="h-6 w-6" />
                ) : (
                  <Maximize className="h-6 w-6" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
