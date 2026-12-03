import { useEffect, useState, type FormEvent } from 'react';
import {
  Activity,
  Bell,
  Download,
  Gamepad2,
  Gift,
  Info,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Power,
  Radio,
  RotateCcw,
  SearchCheck,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { useTikTokLiveSocket, type LiveCheckResult } from './hooks/useTikTokLiveSocket';
import { useSoundAlerts } from './hooks/useSoundAlerts';
import { Avatar } from './components/Avatar';
import { OverviewView } from './components/OverviewView';
import { ChatView } from './components/ChatView';
import { GiftsView } from './components/GiftsView';
import { AudienceView } from './components/AudienceView';
import { GamesView } from './components/GamesView';
import { CastGameWindow } from './components/CastGameWindow';
import { SoundAlertsView } from './components/SoundAlertsView';
import { RoomInfoView } from './components/RoomInfoView';

type TabKey = 'overview' | 'chat' | 'gifts' | 'audience' | 'games' | 'alerts' | 'room';

const NAV_ITEMS: { key: TabKey; label: string; icon: typeof LayoutDashboard }[] = [
  { key: 'overview', label: "Vue d'ensemble", icon: LayoutDashboard },
  { key: 'chat', label: 'Chat & Questions', icon: MessageSquare },
  { key: 'gifts', label: 'Cadeaux & Diamants', icon: Gift },
  { key: 'audience', label: 'Audience & Classements', icon: Users },
  { key: 'games', label: 'Jeux Live', icon: Gamepad2 },
  { key: 'alerts', label: 'Alertes Sonores', icon: Bell },
  { key: 'room', label: 'Infos du Live & Export', icon: Info },
];

function formatDuration(connectedAt: number | null, nowMs: number): string {
  if (!connectedAt) return '00:00:00';
  const totalSec = Math.max(0, Math.floor((nowMs - connectedAt) / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return [hrs, mins, secs].map((n) => String(n).padStart(2, '0')).join(':');
}

function DashboardApp() {
  const {
    config: soundConfig,
    setConfig: setSoundConfig,
    logs: soundLogs,
    clearLogs: clearSoundLogs,
    storageWarning: soundStorageWarning,
    processWsMessage,
    testRuleSound,
  } = useSoundAlerts();

  const {
    state,
    wsConnected,
    actionLoading,
    actionError,
    connectToLive,
    disconnectFromLive,
    resetStats,
    checkIsLive,
    clearError,
    sendGameAction,
  } = useTikTokLiveSocket({ onWsEvent: processWsMessage });

  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [usernameInput, setUsernameInput] = useState('');
  const [processInitialData, setProcessInitialData] = useState(true);
  const [checkingLive, setCheckingLive] = useState(false);
  const [checkResult, setCheckResult] = useState<LiveCheckResult | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isDark, setIsDark] = useState(true);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  // Update live uptime clock every second only while connected
  useEffect(() => {
    if (state.status !== 'connected' || !state.connectedAt) return;
    setNowMs(Date.now());
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, [state.status, state.connectedAt]);

  // Keep input synced if a live is already connected on server reload
  useEffect(() => {
    if (state.uniqueId && !usernameInput) {
      setUsernameInput(state.uniqueId);
    }
  }, [state.uniqueId, usernameInput]);

  const handleConnectSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!usernameInput.trim()) return;
    setCheckResult(null);
    await connectToLive(usernameInput.trim(), processInitialData);
  };

  const handleCheckLive = async () => {
    if (!usernameInput.trim()) return;
    setCheckingLive(true);
    setCheckResult(null);
    const res = await checkIsLive(usernameInput.trim());
    if (res) {
      setCheckResult(res);
    }
    setCheckingLive(false);
  };

  const activeNav = NAV_ITEMS.find((n) => n.key === activeTab) || NAV_ITEMS[0];
  const isConnected = state.status === 'connected';
  const isConnecting = state.status === 'connecting';
  const displayedError = actionError || (state.status === 'error' ? state.lastError : null);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[250px] bg-white dark:bg-[#0F1520] border-r border-slate-200 dark:border-white/[0.08] flex flex-col justify-between transition-[transform,width] duration-150 ease-out overflow-hidden lg:static lg:translate-x-0 shrink-0 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        } ${sidebarCollapsed ? 'lg:w-[68px]' : 'lg:w-[250px]'}`}
      >
        <div>
          <div
            className={`h-16 flex items-center border-b border-slate-200 dark:border-white/[0.08] ${
              sidebarCollapsed ? 'lg:justify-center lg:px-2 px-5 justify-between' : 'px-5 justify-between'
            }`}
          >
            <a
              href="#overview"
              onClick={(e) => {
                e.preventDefault();
                setActiveTab('overview');
              }}
              title="StreamScope"
              className="text-lg font-display font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
            >
              {sidebarCollapsed ? <span className="hidden lg:inline">SS</span> : null}
              <span className={sidebarCollapsed ? 'lg:hidden' : ''}>StreamScope</span>
            </a>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
              aria-label="Fermer le menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="p-2.5 space-y-1" aria-label="Navigation principale">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  title={item.label}
                  onClick={() => {
                    setActiveTab(item.key);
                    setMobileNavOpen(false);
                  }}
                  className={`w-full flex items-center rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    sidebarCollapsed
                      ? 'lg:justify-center lg:px-0 lg:py-2.5 px-3 py-2.5 justify-between gap-3'
                      : 'justify-between gap-3 px-3 py-2.5'
                  } ${
                    isActive
                      ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/[0.04]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                      {item.label}
                    </span>
                  </span>
                  {!sidebarCollapsed && item.key === 'chat' && state.metrics.totalMessages > 0 && (
                    <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                      {state.metrics.totalMessages}
                    </span>
                  )}
                  {!sidebarCollapsed && item.key === 'gifts' && state.metrics.totalDiamonds > 0 && (
                    <span className="text-[11px] font-mono text-amber-500 tabular-nums">
                      {state.metrics.totalDiamonds}
                    </span>
                  )}
                  {!sidebarCollapsed && item.key === 'alerts' && (
                    <span
                      className={`text-[11px] font-mono ${
                        soundConfig.masterEnabled ? 'text-emerald-500' : 'text-slate-400'
                      }`}
                    >
                      {soundConfig.masterEnabled ? 'Actif' : 'Muet'}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Stream Status Summary */}
        <div
          className={`p-3.5 border-t border-slate-200 dark:border-white/[0.08] space-y-3 ${
            sidebarCollapsed ? 'lg:flex lg:flex-col lg:items-center lg:px-2' : ''
          }`}
        >
          {state.roomInfo ? (
            <div className="flex items-center gap-3">
              <Avatar
                src={state.roomInfo.host.avatarUrl}
                alt={state.roomInfo.host.uniqueId}
                size="sm"
              />
              <div className={`min-w-0 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {state.roomInfo.host.nickname}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  @{state.roomInfo.host.uniqueId}
                </div>
              </div>
            </div>
          ) : (
            <div className={`text-xs text-slate-500 dark:text-slate-400 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
              Aucun créateur connecté
            </div>
          )}

          <div
            className={`flex items-center text-xs pt-2 border-t border-slate-100 dark:border-white/[0.06] ${
              sidebarCollapsed ? 'lg:justify-center lg:border-t-0 lg:pt-0 justify-between' : 'justify-between'
            }`}
          >
            <span
              className="flex items-center gap-2 text-slate-600 dark:text-slate-300"
              title={isConnected ? 'En direct' : isConnecting ? 'Connexion...' : 'Déconnecté'}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isConnected
                    ? 'bg-emerald-500 animate-pulse'
                    : isConnecting
                    ? 'bg-amber-500 animate-pulse'
                    : 'bg-slate-400 dark:bg-slate-600'
                }`}
              />
              <span className={sidebarCollapsed ? 'lg:hidden' : ''}>
                {isConnected ? 'En direct' : isConnecting ? 'Connexion...' : 'Déconnecté'}
              </span>
            </span>
            <span className={`font-mono text-[11px] text-slate-400 tabular-nums ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
              {wsConnected ? 'WS actif' : 'WS hors ligne'}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb — Status — Primary Actions */}
        <header className="h-16 px-4 sm:px-6 border-b border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0F1520] flex items-center justify-between gap-8 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
              aria-label="Ouvrir le menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              className="hidden lg:inline-flex p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
              aria-label={sidebarCollapsed ? 'Déplier le menu' : 'Rétracter le menu'}
              title={sidebarCollapsed ? 'Déplier le menu' : 'Rétracter le menu'}
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-slate-400 dark:text-slate-500 hidden sm:inline">
                StreamScope
              </span>
              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">/</span>
              <h1 className="font-display font-semibold text-slate-900 dark:text-white truncate">
                {activeNav.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              className="p-2 rounded-lg border border-slate-200 dark:border-white/[0.1] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
              aria-label={isDark ? 'Passer en thème clair' : 'Passer en thème sombre'}
              title={isDark ? 'Thème clair' : 'Thème sombre'}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <a
              href="/api/export?format=csv"
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-white/[0.1] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exporter CSV</span>
            </a>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto space-y-6">
          {/* Workspace Connection Toolbar */}
          <section className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#131A26] p-4 sm:p-5 space-y-4">
            <form
              onSubmit={handleConnectSubmit}
              className="flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="flex-1 flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="relative flex-1 max-w-md">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-mono text-sm pointer-events-none">
                    @
                  </span>
                  <input
                    type="text"
                    value={usernameInput}
                    onChange={(e) => setUsernameInput(e.target.value)}
                    placeholder="pseudo_tiktok ou URL du live"
                    aria-label="Nom d'utilisateur TikTok"
                    className="w-full pl-8 pr-3 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-slate-900/70 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-rose-500"
                  />
                </div>

                <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 select-none cursor-pointer whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={processInitialData}
                    onChange={(e) => setProcessInitialData(e.target.checked)}
                    className="rounded border-slate-300 dark:border-slate-700 accent-rose-600"
                  />
                  <span>Historique initial</span>
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={handleCheckLive}
                  disabled={!usernameInput.trim() || checkingLive || actionLoading}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-white/[0.1] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.05] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <SearchCheck className="w-3.5 h-3.5" />
                  <span>{checkingLive ? 'Vérification...' : 'Vérifier si en direct'}</span>
                </button>

                {isConnected || isConnecting ? (
                  <button
                    type="button"
                    onClick={disconnectFromLive}
                    disabled={actionLoading}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 disabled:opacity-50 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Power className="w-3.5 h-3.5" />
                    <span>Déconnecter</span>
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!usernameInput.trim() || actionLoading}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-lg bg-rose-600 text-white hover:bg-rose-500 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Radio className="w-3.5 h-3.5" />
                    <span>{actionLoading ? 'Connexion...' : 'Connecter au live'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={resetStats}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-white/[0.1] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.05] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  title="Réinitialiser les compteurs de session"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Réinitialiser</span>
                </button>
              </div>
            </form>

            {/* Live Check Result */}
            {checkResult && (
              <div className="pt-3 border-t border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3">
                  {checkResult.roomInfo && (
                    <Avatar
                      src={checkResult.roomInfo.host.avatarUrl}
                      alt={checkResult.uniqueId}
                      size="sm"
                    />
                  )}
                  <div>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      @{checkResult.uniqueId}
                    </span>{' '}
                    {checkResult.isLive ? (
                      <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                        est actuellement en direct
                        {checkResult.roomInfo?.title ? ` · « ${checkResult.roomInfo.title} »` : ''}
                      </span>
                    ) : (
                      <span className="text-slate-500 dark:text-slate-400">
                        est hors ligne pour le moment.
                      </span>
                    )}
                  </div>
                </div>
                {checkResult.isLive && !isConnected && (
                  <button
                    type="button"
                    onClick={() => connectToLive(checkResult.uniqueId, processInitialData)}
                    className="text-rose-600 dark:text-rose-400 font-semibold hover:underline cursor-pointer"
                  >
                    Rejoindre le flux maintenant
                  </button>
                )}
              </div>
            )}

            {/* Error Alert */}
            {displayedError && (
              <div
                role="alert"
                className="pt-3 border-t border-rose-500/20 flex items-center justify-between gap-3 text-xs text-rose-600 dark:text-rose-400"
              >
                <span>{displayedError}</span>
                <button
                  type="button"
                  onClick={clearError}
                  className="underline shrink-0 cursor-pointer"
                >
                  Fermer
                </button>
              </div>
            )}

            {/* Active Stream Metadata Strip */}
            {isConnected && state.roomInfo && (
              <div className="pt-3 border-t border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar
                    src={state.roomInfo.host.avatarUrl}
                    alt={state.roomInfo.host.uniqueId}
                    size="md"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-semibold text-slate-900 dark:text-white truncate">
                        {state.roomInfo.title}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-1.5 mt-0.5">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {state.roomInfo.host.nickname}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>@{state.roomInfo.host.uniqueId}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">Room {state.roomId}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-6 text-xs shrink-0">
                  <div>
                    <div className="text-slate-400">Statut du flux</div>
                    <div className="flex items-center gap-1.5 font-medium text-emerald-600 dark:text-emerald-400 mt-0.5">
                      <Activity className="w-3.5 h-3.5" />
                      <span>En direct</span>
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Durée de suivi</div>
                    <div className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                      {formatDuration(state.connectedAt, nowMs)}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Active Tab View */}
          {activeTab === 'overview' && (
            <OverviewView state={state} onNavigate={(tab) => setActiveTab(tab)} />
          )}
          {activeTab === 'chat' && <ChatView state={state} />}
          {activeTab === 'gifts' && <GiftsView state={state} />}
          {activeTab === 'audience' && <AudienceView state={state} />}
          {activeTab === 'games' && (
            <GamesView gameState={state.gameState} onAction={sendGameAction} />
          )}
          {activeTab === 'alerts' && (
            <SoundAlertsView
              config={soundConfig}
              setConfig={setSoundConfig}
              logs={soundLogs}
              onClearLogs={clearSoundLogs}
              storageWarning={soundStorageWarning}
              onTestSound={testRuleSound}
            />
          )}
          {activeTab === 'room' && <RoomInfoView state={state} />}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  const isCastMode =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('mode') === 'cast';

  if (isCastMode) {
    return <CastGameWindow />;
  }

  return <DashboardApp />;
}
