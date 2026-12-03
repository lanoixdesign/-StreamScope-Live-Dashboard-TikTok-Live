import { useState } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
import { useTikTokLiveSocket } from '../hooks/useTikTokLiveSocket';
import { GameStage, type CastBackdrop } from './GameStage';

function getInitialBackdrop(): CastBackdrop {
  const params = new URLSearchParams(window.location.search);
  const bg = params.get('bg');
  if (bg === 'light' || bg === 'chroma' || bg === 'transparent' || bg === 'dark') {
    return bg;
  }
  return 'dark';
}

export function CastGameWindow() {
  const { state, wsConnected } = useTikTokLiveSocket();
  const [backdrop, setBackdrop] = useState<CastBackdrop>(getInitialBackdrop);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Ignore fullscreen denial
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden">
      <GameStage gameState={state.gameState} isCastMode backdrop={backdrop} />

      {/* Subtle Cast Controls (fades out when not hovered so capture stays clean) */}
      <div className="fixed bottom-4 right-4 z-50 opacity-30 hover:opacity-100 transition-opacity duration-200">
        <div className="rounded-xl border border-white/15 bg-slate-950/90 backdrop-blur px-3 py-2 flex flex-wrap items-center gap-2 text-xs text-slate-200 shadow-xl">
          <span className="flex items-center gap-1.5 pr-2 border-r border-white/10 font-mono">
            <span
              className={`w-2 h-2 rounded-full ${
                wsConnected ? 'bg-emerald-500' : 'bg-rose-500'
              }`}
            />
            <span>{wsConnected ? 'Sync OK' : 'Reconnexion...'}</span>
          </span>

          {(
            [
              ['dark', 'Sombre'],
              ['light', 'Clair'],
              ['chroma', 'Vert OBS'],
              ['transparent', 'Transparent'],
            ] as [CastBackdrop, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setBackdrop(key)}
              className={`px-2 py-1 rounded-md transition-colors cursor-pointer ${
                backdrop === key
                  ? 'bg-rose-600 text-white font-medium'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              {label}
            </button>
          ))}

          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-1.5 rounded-md hover:bg-white/10 text-slate-300 cursor-pointer"
            title={isFullscreen ? 'Quitter plein écran' : 'Plein écran'}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
}
