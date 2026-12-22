import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { invoke } from "@tauri-apps/api/core";
import { getCurrentWindow, LogicalSize } from "@tauri-apps/api/window";
import {
  Activity,
  Battery,
  Bluetooth,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  CircleHelp,
  Cloud,
  Command,
  Download,
  ExternalLink,
  Headphones,
  Mic,
  Monitor,
  Moon,
  Music2,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Wifi,
  X,
} from "lucide-react";

type Tab = "controls" | "modules" | "appearance" | "about";
type Theme = "obsidian" | "nord" | "evergreen" | "porcelain";

type RuntimeInfo = {
  app_version: string;
  platform: string;
  windhawk_required: boolean;
  integration_stage: string;
};

const themeOptions: { id: Theme; label: string; color: string }[] = [
  { id: "obsidian", label: "Obsidian", color: "#8f8cff" },
  { id: "nord", label: "Nord", color: "#88b8d8" },
  { id: "evergreen", label: "Evergreen", color: "#83c69b" },
  { id: "porcelain", label: "Porcelain", color: "#d5c8ad" },
];

const quickSettings = [
  { id: "wifi", label: "Wi-Fi", detail: "Manage networks", icon: Wifi },
  { id: "bluetooth", label: "Bluetooth", detail: "Manage devices", icon: Bluetooth },
  { id: "sound", label: "Sound", detail: "Output and input", icon: Headphones },
  { id: "display", label: "Display", detail: "Brightness and screens", icon: Sun },
  { id: "notifications", label: "Notifications", detail: "Focus and alerts", icon: Moon },
  { id: "battery", label: "Power", detail: "Battery settings", icon: Battery },
] as const;

const plannedModules = [
  { name: "Media player", description: "Global playback, album art and source switching", icon: Music2 },
  { name: "Live lyrics", description: "Synchronized lyrics and collapsed pill display", icon: Headphones },
  { name: "Notifications", description: "Windows alerts and per-app filters", icon: ShieldCheck },
  { name: "Transfers", description: "Downloads, uploads and file-copy progress", icon: Download },
  { name: "Clipboard & File Tray", description: "Local clipboard history and drag-and-drop shelf", icon: Command },
  { name: "Hardware monitor", description: "CPU, GPU, memory, disk and network", icon: Activity },
  { name: "Weather & Calendar", description: "Forecast, sky, calendar and focus timer", icon: Cloud },
  { name: "Privacy indicators", description: "Camera and microphone activity where Windows exposes it", icon: Mic },
  { name: "Bluetooth devices", description: "Connected devices and reported battery levels", icon: Bluetooth },
];

function readTheme(): Theme {
  const stored = localStorage.getItem("dynamic-dock-theme");
  return themeOptions.some((option) => option.id === stored) ? (stored as Theme) : "obsidian";
}

export default function App() {
  const [expanded, setExpanded] = useState(false);
  const [tab, setTab] = useState<Tab>("controls");
  const [theme, setTheme] = useState<Theme>(readTheme);
  const [time, setTime] = useState(() => new Date());
  const [runtime, setRuntime] = useState<RuntimeInfo | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = window.setInterval(() => setTime(new Date()), 1000);
    invoke<RuntimeInfo>("get_runtime_info").then(setRuntime).catch(() => {
      setRuntime(null);
    });
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("dynamic-dock-theme", theme);
  }, [theme]);

  useEffect(() => {
    const updateSize = async () => {
      try {
        const appWindow = getCurrentWindow();
        await appWindow.setSize(new LogicalSize(520, expanded ? 548 : 104));
      } catch (cause) {
        console.error("Could not resize the Dynamic Dock window", cause);
      }
    };
    void updateSize();
  }, [expanded]);

  const openSettings = async (page: string) => {
    setError("");
    try {
      await invoke("open_windows_settings", { page });
    } catch (cause) {
      setError(String(cause));
    }
  };

  const closePanel = () => setExpanded(false);

  return (
    <main className={`app-shell ${expanded ? "is-expanded" : "is-collapsed"}`}>
      <section className="island">
        <button
          className="island-collapsed"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          aria-label={expanded ? "Collapse Dynamic Dock" : "Expand Dynamic Dock"}
        >
          <span className="brand-mark"><Sparkles size={17} /></span>
          <span className="collapsed-copy">
            <strong>Dynamic Dock</strong>
            <small>{expanded ? "Your desktop command centre" : "Quick access, all in one place"}</small>
          </span>
          <span className="collapsed-time">
            <strong>{time.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</strong>
            <small>{time.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" })}</small>
          </span>
          <span className="expand-indicator">{expanded ? <ChevronUp size={17} /> : <ChevronDown size={17} />}</span>
        </button>

        {expanded && (
          <div className="expanded-content">
            <header className="panel-heading">
              <div className="heading-label">
                <span className="eyebrow">DESKTOP COMMAND CENTRE</span>
                <h1>Good {time.getHours() < 12 ? "morning" : time.getHours() < 18 ? "afternoon" : "evening"}</h1>
              </div>
              <div className="heading-actions">
                <span className="native-pill"><span className="status-dot" /> Native app</span>
                <button className="icon-button" onClick={closePanel} aria-label="Close panel"><X size={17} /></button>
              </div>
            </header>

            <nav className="tabs" aria-label="Dynamic Dock sections">
              <TabButton active={tab === "controls"} onClick={() => setTab("controls")} icon={<SlidersHorizontal size={15} />}>Controls</TabButton>
              <TabButton active={tab === "modules"} onClick={() => setTab("modules")} icon={<Activity size={15} />}>Modules</TabButton>
              <TabButton active={tab === "appearance"} onClick={() => setTab("appearance")} icon={<Settings2 size={15} />}>Appearance</TabButton>
              <TabButton active={tab === "about"} onClick={() => setTab("about")} icon={<CircleHelp size={15} />}>About</TabButton>
            </nav>

            <div className="panel-body">
              {tab === "controls" && (
                <section className="section-stack">
                  <div className="section-title">
                    <div><h2>Quick controls</h2><p>Open the native Windows control for each setting.</p></div>
                    <span className="section-symbol"><Command size={17} /></span>
                  </div>
                  <div className="control-grid">
                    {quickSettings.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button className="control-card" key={item.id} onClick={() => void openSettings(item.id)}>
                          <span className="control-icon"><Icon size={19} /></span>
                          <span className="control-copy"><strong>{item.label}</strong><small>{item.detail}</small></span>
                          <ExternalLink size={13} className="external-icon" />
                        </button>
                      );
                    })}
                  </div>
                  <div className="info-note"><Monitor size={16} /><span>These buttons open Windows Settings. Direct in-app toggles will be added with their native integrations.</span></div>
                  {error && <div className="error-note" role="alert">{error}</div>}
                  <div className="section-title secondary-title">
                    <div><h2>Dock & desktop</h2><p>Desktop dock and window management are next in the build.</p></div>
                  </div>
                  <div className="coming-card">
                    <div className="coming-icon"><Command size={19} /></div>
                    <div><strong>Desktop dock</strong><small>App pins, running indicators, drag-to-reorder and window previews</small></div>
                    <span className="status-label">Planned</span>
                  </div>
                </section>
              )}

              {tab === "modules" && (
                <section className="section-stack">
                  <div className="section-title">
                    <div><h2>Feature modules</h2><p>Designed to be independently enabled and customised.</p></div>
                    <span className="section-symbol"><Activity size={17} /></span>
                  </div>
                  <div className="module-list">
                    {plannedModules.map((item) => {
                      const Icon = item.icon;
                      return (
                        <div className="module-row" key={item.name}>
                          <span className="module-icon"><Icon size={17} /></span>
                          <span className="module-copy"><strong>{item.name}</strong><small>{item.description}</small></span>
                          <span className="status-label">Planned</span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="info-note"><ShieldCheck size={16} /><span>Modules will use native Windows APIs where available. Unsupported features will be reported, never simulated.</span></div>
                </section>
              )}

              {tab === "appearance" && (
                <section className="section-stack">
                  <div className="section-title">
                    <div><h2>Make it yours</h2><p>Choose a starting palette. More layout controls are coming.</p></div>
                    <span className="section-symbol"><Sparkles size={17} /></span>
                  </div>
                  <div className="theme-grid">
                    {themeOptions.map((option) => (
                      <button
                        key={option.id}
                        className={`theme-card ${theme === option.id ? "selected" : ""}`}
                        onClick={() => setTheme(option.id)}
                        aria-pressed={theme === option.id}
                      >
                        <span className="theme-swatch" style={{ background: option.color }} />
                        <span><strong>{option.label}</strong><small>{theme === option.id ? "Selected" : "Apply theme"}</small></span>
                        {theme === option.id && <span className="selected-dot" />}
                      </button>
                    ))}
                  </div>
                  <div className="settings-preview">
                    <div className="preview-island"><span /><span /><span /></div>
                    <div><strong>Island appearance</strong><small>Shape, blur, transparency, position, dimensions, fonts and animations will be configurable.</small></div>
                    <span className="status-label">In progress</span>
                  </div>
                  <div className="settings-preview">
                    <div className="preview-dock"><i /><i /><i /></div>
                    <div><strong>Dock appearance</strong><small>Icon size, spacing, screen edge, visibility and window previews.</small></div>
                    <span className="status-label">Planned</span>
                  </div>
                </section>
              )}

              {tab === "about" && (
                <section className="section-stack">
                  <div className="about-hero">
                    <span className="brand-mark large"><Sparkles size={25} /></span>
                    <div><h2>Dynamic Dock</h2><p>A native Windows island, dock and command centre.</p></div>
                  </div>
                  <div className="about-grid">
                    <div><small>Version</small><strong>{runtime?.app_version ?? "0.1.0"}</strong></div>
                    <div><small>Platform</small><strong>{runtime?.platform ?? "Windows"}</strong></div>
                    <div><small>Windhawk</small><strong>Not required</strong></div>
                    <div><small>Build stage</small><strong>Foundation</strong></div>
                  </div>
                  <div className="info-note"><ShieldCheck size={16} /><span>This is the first application foundation. Only the island shell, theme selection and Windows Settings shortcuts are implemented so far.</span></div>
                  <div className="info-note"><CalendarDays size={16} /><span>Next: native media sessions, audio controls, Bluetooth state and dock window management.</span></div>
                </section>
              )}
            </div>

            <footer className="panel-footer">
              <span><span className="status-dot" /> Running independently of Windhawk</span>
              <span>Dynamic Dock · {runtime?.app_version ?? "0.1.0"}</span>
            </footer>
          </div>
        )}
      </section>
    </main>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <button className={`tab-button ${active ? "active" : ""}`} onClick={onClick}>
      {icon}{children}
    </button>
  );
}
