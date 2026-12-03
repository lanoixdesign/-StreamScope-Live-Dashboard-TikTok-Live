import { useEffect, useState } from 'react';
import { Flame, Heart, Shield, Sparkles, Star, Swords, Trophy, Zap } from 'lucide-react';
import type { ArenaDuelState, ArenaFighterState, DodgeClashState, GamePhase } from '../types/tiktok';

function useNowTick(enabled: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!enabled) return;
    const id = window.setInterval(() => setNow(Date.now()), 120);
    return () => clearInterval(id);
  }, [enabled]);
  return now;
}

function CharacterSprite({
  variant,
  pose,
  shielded,
  facing = 'right',
}: {
  variant: 'streamer' | 'chat';
  pose: ArenaFighterState['pose'];
  shielded: boolean;
  facing?: 'left' | 'right';
}) {
  const isStreamer = variant === 'streamer';
  const primary = isStreamer ? '#F43F5E' : '#F59E0B';
  const secondary = isStreamer ? '#38BDF8' : '#A855F7';
  const bodyColor = isStreamer ? '#F8FAFC' : '#1E293B';
  const strokeColor = isStreamer ? '#0F172A' : '#F8FAFC';

  let transformStyle = facing === 'left' ? 'scaleX(-1)' : 'scaleX(1)';
  if (pose === 'attack') {
    transformStyle = `${transformStyle} translateX(22px) rotate(6deg) scale(1.06)`;
  } else if (pose === 'hit') {
    transformStyle = `${transformStyle} translateX(-14px) rotate(-10deg)`;
  } else if (pose === 'ko') {
    transformStyle = `${transformStyle} translateY(22px) rotate(-78deg) opacity(0.65)`;
  } else if (pose === 'victory') {
    transformStyle = `${transformStyle} translateY(-10px) scale(1.08)`;
  }

  return (
    <div
      className="relative w-32 h-36 sm:w-36 sm:h-40 flex items-center justify-center transition-transform duration-150 ease-out"
      style={{ transform: transformStyle }}
    >
      {/* Energy Shield Aura */}
      {shielded && (
        <div
          className="absolute inset-1 rounded-full border-2 border-sky-400 bg-sky-400/15 animate-pulse pointer-events-none"
        />
      )}

      {/* Heal Aura */}
      {pose === 'heal' && (
        <div className="absolute inset-2 rounded-full border-2 border-emerald-400 bg-emerald-400/15 pointer-events-none" />
      )}

      <svg viewBox="0 0 140 160" className="w-full h-full drop-shadow-lg">
        {/* Ground Shadow */}
        <ellipse cx="70" cy="148" rx="34" ry="7" fill="rgba(0,0,0,0.45)" />

        {/* Flowing Cape */}
        <path
          d={
            pose === 'attack'
              ? 'M 52 62 Q 16 74 12 108 L 48 112 Z'
              : 'M 54 62 Q 28 84 26 118 L 54 114 Z'
          }
          fill={primary}
          opacity="0.9"
        />

        {/* Back Leg & Front Leg */}
        <path
          d={pose === 'attack' ? 'M 64 108 L 46 140' : 'M 64 108 L 54 142'}
          stroke={strokeColor}
          strokeWidth="9"
          strokeLinecap="round"
        />
        <path
          d={pose === 'attack' ? 'M 78 108 L 98 140' : 'M 78 108 L 88 142'}
          stroke={strokeColor}
          strokeWidth="9"
          strokeLinecap="round"
        />
        {/* Boots */}
        <ellipse cx={pose === 'attack' ? 46 : 54} cy="143" rx="9" ry="5" fill={primary} />
        <ellipse cx={pose === 'attack' ? 98 : 88} cy="143" rx="9" ry="5" fill={primary} />

        {/* Torso */}
        <rect
          x="52"
          y="60"
          width="36"
          height="52"
          rx="14"
          fill={bodyColor}
          stroke={strokeColor}
          strokeWidth="3"
        />
        {/* Chest Emblem */}
        <polygon points="70,70 78,82 70,94 62,82" fill={secondary} />

        {/* Back Arm */}
        <path
          d="M 55 70 L 38 92"
          stroke={strokeColor}
          strokeWidth="8"
          strokeLinecap="round"
        />

        {/* Head */}
        <circle
          cx="70"
          cy="38"
          r="22"
          fill={bodyColor}
          stroke={strokeColor}
          strokeWidth="3"
        />

        {/* Streamer Headband OR Chat Titan Horns */}
        {isStreamer ? (
          <>
            <rect x="48" y="25" width="44" height="8" rx="3" fill={primary} />
            <path d="M 48 29 L 30 22 L 34 33 Z" fill={primary} />
          </>
        ) : (
          <>
            <path d="M 52 24 L 38 6 L 60 18 Z" fill={primary} />
            <path d="M 88 24 L 102 6 L 80 18 Z" fill={primary} />
          </>
        )}

        {/* Eyes / Facial Expression */}
        {pose === 'ko' ? (
          <g stroke={primary} strokeWidth="2.6" strokeLinecap="round">
            <line x1="59" y1="36" x2="66" y2="43" />
            <line x1="66" y1="36" x2="59" y2="43" />
            <line x1="76" y1="36" x2="83" y2="43" />
            <line x1="83" y1="36" x2="76" y2="43" />
          </g>
        ) : pose === 'hit' ? (
          <g stroke={primary} strokeWidth="2.8" strokeLinecap="round" fill="none">
            <path d="M 58 37 L 65 40 L 58 43" />
            <path d="M 82 37 L 75 40 L 82 43" />
          </g>
        ) : (
          <g>
            <circle cx="64" cy="40" r="3.4" fill={isStreamer ? '#0F172A' : '#F8FAFC'} />
            <circle cx="79" cy="40" r="3.4" fill={isStreamer ? '#0F172A' : '#F8FAFC'} />
            <circle cx="65" cy="39" r="1.2" fill={secondary} />
            <circle cx="80" cy="39" r="1.2" fill={secondary} />
          </g>
        )}

        {/* Front Weapon Arm */}
        <path
          d={pose === 'attack' ? 'M 86 72 L 116 64' : 'M 86 72 L 104 86'}
          stroke={strokeColor}
          strokeWidth="8"
          strokeLinecap="round"
        />

        {/* Weapon: Energy Blade (Streamer) vs Heavy Mace (Chat Titan) */}
        {isStreamer ? (
          <g
            transform={
              pose === 'attack' ? 'translate(116, 64) rotate(22)' : 'translate(104, 86) rotate(-32)'
            }
          >
            <rect x="-3" y="-6" width="6" height="14" rx="2" fill="#64748B" />
            <polygon points="0,-38 6,-6 -6,-6" fill={secondary} />
          </g>
        ) : (
          <g
            transform={
              pose === 'attack' ? 'translate(116, 64) rotate(35)' : 'translate(104, 86) rotate(-25)'
            }
          >
            <rect x="-2.5" y="-26" width="5" height="32" rx="2" fill="#94A3B8" />
            <circle cx="0" cy="-28" r="11" fill={primary} stroke="#0F172A" strokeWidth="2" />
          </g>
        )}
      </svg>
    </div>
  );
}

export function ArenaDuelStage({
  arena,
  phase,
  mutedText,
}: {
  arena: ArenaDuelState;
  phase: GamePhase;
  mutedText: string;
}) {
  const now = useNowTick(phase === 'active');

  const streamerPose = now < arena.streamer.poseUntil ? arena.streamer.pose : arena.winner === 'streamer' ? 'victory' : arena.winner === 'chat' ? 'ko' : 'idle';
  const chatPose = now < arena.chatBoss.poseUntil ? arena.chatBoss.pose : arena.winner === 'chat' ? 'victory' : arena.winner === 'streamer' ? 'ko' : 'idle';

  const streamerShielded = now < arena.streamer.shieldUntil;
  const chatShielded = now < arena.chatBoss.shieldUntil;

  const sHpPct = Math.round((arena.streamer.hp / Math.max(1, arena.streamer.maxHp)) * 100);
  const cHpPct = Math.round((arena.chatBoss.hp / Math.max(1, arena.chatBoss.maxHp)) * 100);

  return (
    <div className="space-y-4">
      {/* Fighter HUD Bars */}
      <div className="grid grid-cols-1 sm:grid-cols-11 gap-3 items-center">
        {/* Streamer HUD */}
        <div className="sm:col-span-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-rose-400 flex items-center gap-1.5">
              <span>{arena.streamer.name}</span>
              {streamerShielded && <Shield className="w-3.5 h-3.5 text-sky-400" />}
            </span>
            <span className="font-mono font-semibold tabular-nums">
              {arena.streamer.hp} / {arena.streamer.maxHp} PV
            </span>
          </div>
          <div className="h-3.5 rounded-full bg-white/10 overflow-hidden border border-white/10">
            <div
              className="h-full bg-rose-500 transition-all duration-200"
              style={{ width: `${sHpPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-sky-300">
            <span>Super Coup</span>
            <span>{arena.streamer.energy}%</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-sky-400 transition-all duration-200"
              style={{ width: `${arena.streamer.energy}%` }}
            />
          </div>
        </div>

        {/* Center VS Score */}
        <div className="sm:col-span-1 text-center font-mono">
          <div className="text-xs font-bold text-slate-400">VS</div>
          <div className="text-sm font-bold tabular-nums mt-0.5">
            <span className="text-rose-400">{arena.streamerWins}</span>
            <span className="mx-1 text-slate-500">-</span>
            <span className="text-amber-400">{arena.chatWins}</span>
          </div>
        </div>

        {/* Chat Boss HUD */}
        <div className="sm:col-span-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono font-semibold tabular-nums">
              {arena.chatBoss.hp} / {arena.chatBoss.maxHp} PV
            </span>
            <span className="font-bold text-amber-400 flex items-center gap-1.5">
              {chatShielded && <Shield className="w-3.5 h-3.5 text-sky-400" />}
              <span>{arena.chatBoss.name}</span>
            </span>
          </div>
          <div className="h-3.5 rounded-full bg-white/10 overflow-hidden border border-white/10">
            <div
              className="h-full bg-amber-500 transition-all duration-200 ml-auto"
              style={{ width: `${cHpPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-amber-300">
            <span>{arena.chatBoss.energy}%</span>
            <span>Fureur Likes ♥</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-amber-400 transition-all duration-200 ml-auto"
              style={{ width: `${arena.chatBoss.energy}%` }}
            />
          </div>
        </div>
      </div>

      {/* 2D Battle Arena */}
      <div className="relative rounded-xl border border-white/10 bg-gradient-to-b from-slate-900/90 via-slate-900 to-slate-950 overflow-hidden px-4 py-6 sm:px-8">
        {/* Arena Perspective Grid Floor */}
        <div
          className="absolute inset-x-0 bottom-0 h-20 opacity-25 pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.2) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.15) 1px, transparent 1px)',
            backgroundSize: '36px 20px',
          }}
        />

        {/* Center Ring Divider */}
        <div className="absolute top-6 bottom-6 left-1/2 w-px bg-white/10 pointer-events-none" />

        {/* Fighters */}
        <div className="relative flex items-end justify-between gap-4 min-h-[180px]">
          <div className="relative flex flex-col items-center">
            {arena.pops
              .filter((p) => p.target === 'streamer')
              .slice(0, 2)
              .map((pop, i) => (
                <div
                  key={pop.id}
                  className={`absolute -top-4 font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-950/90 border whitespace-nowrap z-20 ${
                    pop.tone === 'heal'
                      ? 'text-emerald-400 border-emerald-500/40'
                      : pop.tone === 'shield'
                      ? 'text-sky-400 border-sky-500/40'
                      : 'text-rose-400 border-rose-500/40'
                  }`}
                  style={{ transform: `translateY(${i * -22}px)` }}
                >
                  {pop.text}
                </div>
              ))}
            <CharacterSprite
              variant="streamer"
              pose={streamerPose}
              shielded={streamerShielded}
              facing="right"
            />
          </div>

          {/* Victory Overlay or Last Chat Action */}
          <div className="text-center self-center max-w-[210px] z-10">
            {phase === 'finished' && arena.winner ? (
              <div className="rounded-xl border border-amber-400/40 bg-slate-950/90 px-4 py-3 space-y-1">
                <Trophy className="w-6 h-6 text-amber-400 mx-auto" />
                <div className="text-sm font-display font-bold text-white">
                  {arena.winner === 'streamer'
                    ? `${arena.streamer.name} remporte le duel !`
                    : 'Le Chat a terrassé le Streamer !'}
                </div>
              </div>
            ) : arena.lastActor ? (
              <div className="rounded-lg border border-white/10 bg-slate-950/75 px-3 py-2 text-xs space-y-0.5">
                <div className="font-semibold text-amber-300 truncate">
                  @{arena.lastActor.uniqueId}
                </div>
                <div className="text-slate-200">{arena.lastActor.action}</div>
              </div>
            ) : (
              <div className={`text-xs ${mutedText}`}>
                Prêts au combat !
              </div>
            )}
          </div>

          <div className="relative flex flex-col items-center">
            {arena.pops
              .filter((p) => p.target === 'chat')
              .slice(0, 2)
              .map((pop, i) => (
                <div
                  key={pop.id}
                  className={`absolute -top-4 font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-950/90 border whitespace-nowrap z-20 ${
                    pop.tone === 'heal'
                      ? 'text-emerald-400 border-emerald-500/40'
                      : pop.tone === 'shield'
                      ? 'text-sky-400 border-sky-500/40'
                      : pop.tone === 'crit'
                      ? 'text-amber-300 border-amber-400/50'
                      : 'text-rose-400 border-rose-500/40'
                  }`}
                  style={{ transform: `translateY(${i * -22}px)` }}
                >
                  {pop.text}
                </div>
              ))}
            <CharacterSprite
              variant="chat"
              pose={chatPose}
              shielded={chatShielded}
              facing="left"
            />
          </div>
        </div>
      </div>

      {/* Viewer Chat Commands Legend */}
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-slate-300">
        <span>
          <strong className="font-mono text-rose-400">!hit</strong> Frapper
        </span>
        <span className={mutedText}>·</span>
        <span>
          <strong className="font-mono text-emerald-400">!soin</strong> Soigner le Titan
        </span>
        <span className={mutedText}>·</span>
        <span>
          <strong className="font-mono text-sky-400">!bouclier</strong> Bloquer
        </span>
        <span className={mutedText}>·</span>
        <span>
          <strong className="text-amber-400">J&apos;aime ♥</strong> Charger la Fureur
        </span>
      </div>
    </div>
  );
}

export function DodgeClashStage({
  dodge,
  phase,
  mutedText,
  onLaneClick,
}: {
  dodge: DodgeClashState;
  phase: GamePhase;
  mutedText: string;
  onLaneClick?: (lane: number) => void;
}) {
  const now = useNowTick(phase === 'active');
  const shielded = now < dodge.shieldUntil;
  const hitFlash = now < dodge.hitFlashUntil;

  return (
    <div className="space-y-4">
      {/* Top HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          {Array.from({ length: dodge.maxHp }).map((_, i) => (
            <Heart
              key={i}
              className={`w-5 h-5 transition-transform ${
                i < dodge.hp ? 'text-rose-500 fill-rose-500 scale-100' : 'text-slate-700 scale-90'
              }`}
            />
          ))}
          {shielded && (
            <span className="ml-2 inline-flex items-center gap-1 text-xs font-mono text-sky-400">
              <Shield className="w-4 h-4" />
              Bouclier
            </span>
          )}
        </div>

        <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
          <span>
            Score : <strong className="text-amber-400">{dodge.score}</strong>
          </span>
          <span className={mutedText}>Esquives : {dodge.dodgedCount}</span>
          <span>
            <strong className="text-rose-400">{dodge.streamerWins}</strong> -{' '}
            <strong className="text-amber-400">{dodge.chatWins}</strong>
          </span>
        </div>
      </div>

      {/* 5-Lane Arcade Field */}
      <div className="relative h-[300px] rounded-xl border border-white/10 bg-gradient-to-b from-slate-900 to-slate-950 overflow-hidden select-none">
        {/* 5 Lane Tracks */}
        <div className="absolute inset-0 grid grid-cols-5">
          {[0, 1, 2, 3, 4].map((laneIdx) => {
            const isActiveLane = dodge.streamerLane === laneIdx;
            const hasIncoming = dodge.projectiles.some((p) => !p.resolved && p.lane === laneIdx);
            return (
              <div
                key={laneIdx}
                onClick={() => onLaneClick?.(laneIdx)}
                className={`relative border-r last:border-r-0 border-white/[0.06] transition-colors ${
                  onLaneClick ? 'cursor-pointer hover:bg-white/[0.02]' : ''
                } ${hasIncoming ? 'bg-rose-500/[0.04]' : ''} ${
                  isActiveLane ? 'bg-sky-500/[0.04]' : ''
                }`}
              >
                {/* Top Turret Cannon / Lane Number */}
                <div className="pt-2.5 flex flex-col items-center">
                  <div
                    className={`w-8 h-8 rounded-lg border flex items-center justify-center font-mono font-bold text-sm transition-colors ${
                      hasIncoming
                        ? 'border-rose-500 bg-rose-500/20 text-rose-300'
                        : 'border-white/15 bg-white/[0.05] text-slate-300'
                    }`}
                  >
                    {laneIdx + 1}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bonus Star */}
        {dodge.bonusStar && dodge.bonusStar.active && (
          <div
            className="absolute bottom-7 w-1/5 flex justify-center pointer-events-none transition-all duration-150"
            style={{ left: `${dodge.bonusStar.lane * 20}%` }}
          >
            <div className="flex flex-col items-center animate-bounce">
              <Star className="w-7 h-7 text-amber-400 fill-amber-400 drop-shadow" />
              <span className="text-[10px] font-mono text-amber-300">+30 / Bouclier</span>
            </div>
          </div>
        )}

        {/* Falling Projectiles */}
        {dodge.projectiles.map((proj) => (
          <div
            key={proj.id}
            className="absolute w-1/5 flex flex-col items-center pointer-events-none transition-[top] duration-100 linear"
            style={{
              left: `${proj.lane * 20}%`,
              top: `${Math.min(92, proj.y)}%`,
            }}
          >
            <div className="px-1.5 py-0.5 rounded bg-slate-950/90 border border-white/10 text-[10px] font-medium text-amber-200 truncate max-w-[90%] mb-0.5">
              {proj.senderNickname}
            </div>
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center shadow-lg ${
                proj.kind === 'bolt'
                  ? 'bg-sky-500 text-slate-950'
                  : proj.kind === 'bomb'
                  ? 'bg-rose-600 text-white'
                  : 'bg-amber-500 text-slate-950'
              }`}
            >
              {proj.kind === 'bolt' ? (
                <Zap className="w-4 h-4" />
              ) : proj.kind === 'bomb' ? (
                <Swords className="w-4 h-4" />
              ) : (
                <Flame className="w-4 h-4" />
              )}
            </div>
          </div>
        ))}

        {/* Ground Track */}
        <div className="absolute inset-x-0 bottom-0 h-5 bg-white/[0.04] border-t border-white/10 pointer-events-none" />

        {/* Streamer Runner Character */}
        <div
          className="absolute bottom-3 w-1/5 flex justify-center pointer-events-none transition-[left] duration-100 ease-out"
          style={{ left: `${dodge.streamerLane * 20}%` }}
        >
          <div
            className={`relative w-14 h-16 transition-transform duration-100 ${
              dodge.facing === 'left' ? '-scale-x-100' : 'scale-x-100'
            } ${hitFlash ? 'brightness-150 scale-90' : ''}`}
          >
            {shielded && (
              <div className="absolute -inset-1.5 rounded-full border-2 border-sky-400 bg-sky-400/20 animate-pulse" />
            )}
            <svg viewBox="0 0 80 96" className="w-full h-full drop-shadow-lg">
              <ellipse cx="40" cy="88" rx="20" ry="4" fill="rgba(0,0,0,0.5)" />
              {/* Cape */}
              <path d="M 30 38 Q 10 48 8 68 L 28 66 Z" fill="#F43F5E" />
              {/* Legs */}
              <path d="M 35 66 L 28 84" stroke="#F8FAFC" strokeWidth="6" strokeLinecap="round" />
              <path d="M 45 66 L 54 84" stroke="#F8FAFC" strokeWidth="6" strokeLinecap="round" />
              {/* Body */}
              <rect x="27" y="36" width="26" height="32" rx="10" fill="#F8FAFC" stroke="#0F172A" strokeWidth="2.5" />
              <polygon points="40,42 46,51 40,60 34,51" fill="#38BDF8" />
              {/* Head */}
              <circle cx="40" cy="22" r="14" fill="#F8FAFC" stroke="#0F172A" strokeWidth="2.5" />
              <rect x="26" y="13" width="28" height="5" rx="2" fill="#F43F5E" />
              {/* Eyes */}
              <circle cx="36" cy="24" r="2.2" fill="#0F172A" />
              <circle cx="46" cy="24" r="2.2" fill="#0F172A" />
            </svg>
          </div>
        </div>

        {/* Finish Overlay */}
        {phase === 'finished' && dodge.winner && (
          <div className="absolute inset-0 bg-slate-950/75 flex items-center justify-center p-4 z-20">
            <div className="rounded-xl border border-amber-400/40 bg-[#131A26] px-6 py-5 text-center space-y-2 max-w-sm">
              <Sparkles className="w-7 h-7 text-amber-400 mx-auto" />
              <div className="text-lg font-display font-bold text-white">
                {dodge.winner === 'streamer'
                  ? 'Le Streamer a survécu à la pluie de tirs !'
                  : 'Le Chat a touché le Streamer 5 fois !'}
              </div>
              <div className="text-xs font-mono text-slate-300 tabular-nums">
                {dodge.dodgedCount} tirs esquivés · {dodge.score} points
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Viewer Instructions */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
        <span>
          Chat : tapez <strong className="font-mono text-amber-400">1, 2, 3, 4 ou 5</strong> pour tirer dans un couloir ·{' '}
          <strong className="text-rose-400">J&apos;aime ♥</strong> fait apparaître une étoile bouclier
        </span>
        {dodge.lastShooter && (
          <span className={`font-mono ${mutedText}`}>
            Dernier tir : {dodge.lastShooter.nickname} (couloir {dodge.lastShooter.lane})
          </span>
        )}
      </div>
    </div>
  );
}
