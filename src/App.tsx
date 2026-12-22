import { useEffect, useMemo, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import {
  Activity,
  Battery,
  Bluetooth,
  CalendarDays,
  Check,
  ChevronRight,
  CircleHelp,
  Cloud,
  Command,
  Download,
  Headphones,
  LayoutGrid,
  Mic,
  Monitor,
  Moon,
  Music2,
  Palette,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Wifi,
} from "lucide-react";

type Page = "controls" | "modules" | "appearance" | "about";
type Theme = "obsidian" | "graphite" | "slate" | "nord" | "evergreen" | "espresso" | "plum" | "porcelain";
type RuntimeInfo = {
  app_version: string;
  platform: string;
  windhawk_required: boolean;
  native_helper_running: boolean;
  native_helper_error: string | null;
  integration_stage: string;
};

const themeOptions: { id: Theme; label: string; color: string; description: string }[] = [
  { id: "obsidian", label: "Obsidian", color: "#8f8cff", description: "Deep black, violet accent" },
  { id: "graphite", label: "Graphite", color: "#a6adb9", description: "Neutral Windows dark" },
  { id: "slate", label: "Slate", color: "#8fa9cc", description: "Cool blue-grey" },
  { id: "nord", label: "Nord", color: "#88b8d8", description: "Soft arctic blue" },
  { id: "evergreen", label: "Evergreen", color: "#83c69b", description: "Muted forest green" },
  { id: "espresso", label: "Espresso", color: "#c99b78", description: "Warm brown" },
  { id: "plum", label: "Plum", color: "#bc91b8", description: "Muted mauve" },
  { id: "porcelain", label: "Porcelain", color: "#d5c8ad", description: "Light neutral" },
];

const modules = [
  { key: "Modules.Media", label: "Media player", description: "Album art, playback, seeking and multiple media sources", icon: Music2, defaultOn: true },
  { key: "Modules.Lyrics", label: "Live lyrics", description: "Synchronized lyrics, karaoke and collapsed pill lyrics", icon: Headphones, defaultOn: true },
  { key: "Modules.NotificationBanners", label: "Windows notifications", description: "Show Windows alerts on the island (requires Windows permission)", icon: ShieldCheck, defaultOn: true },
  { key: "Modules.Transfers", label: "Transfers", description: "Supported downloads, uploads and file-copy progress", icon: Download, defaultOn: true },
  { key: "Modules.FileTrayModule", label: "File Tray", description: "Drag files onto the island and keep references handy", icon: LayoutGrid, defaultOn: true },
  { key: "Modules.ClipboardTab", label: "Clipboard history", description: "Optional local history for copied text, images and files", icon: Command, defaultOn: false },
  { key: "Modules.HardwareMonitorModule", label: "Hardware monitor", description: "CPU, GPU, memory, disk and network statistics", icon: Activity, defaultOn: true },
  { key: "Modules.Weather", label: "Weather", description: "Current conditions, hourly forecast, sky and moon phase", icon: Cloud, defaultOn: true },
  { key: "Modules.AirQuality", label: "Air quality", description: "Optional AQI and pollutant readings from the selected provider", icon: Cloud, defaultOn: false },
  { key: "Modules.CalendarTab", label: "Calendar", description: "Calendar dashboard and focus timer", icon: CalendarDays, defaultOn: true },
  { key: "Modules.BluetoothTab", label: "Bluetooth devices", description: "Connected devices and battery levels reported by Windows", icon: Bluetooth, defaultOn: true },
  { key: "Indicators.PrivacyDots", label: "Privacy indicators", description: "Camera and microphone activity indicators where available", icon: Mic, defaultOn: true },
  { key: "Modules.TimerModule", label: "Focus timer", description: "Pomodoro focus sessions and breaks", icon: Activity, defaultOn: true },
  { key: "Modules.QuickLookup", label: "Quick Lookup", description: "On-demand definitions and summaries from selected text", icon: Search, defaultOn: false },
  { key: "Modules.SongRecognition", label: "Song recognition", description: "Identify music only when you trigger it", icon: Music2, defaultOn: true },
];

const quickSettings = [
  { id: "wifi", label: "Wi-Fi", detail: "Networks and connection", icon: Wifi },
  { id: "bluetooth", label: "Bluetooth", detail: "Devices and pairing", icon: Bluetooth },
  { id: "sound", label: "Sound", detail: "Audio output and input", icon: Headphones },
  { id: "display", label: "Display", detail: "Screen and brightness", icon: Sun },
  { id: "notifications", label: "Do Not Disturb", detail: "Windows notification settings", icon: Moon },
  { id: "battery", label: "Power", detail: "Battery and power mode", icon: Battery },
] as const;

const pageItems: { id: Page; label: string; icon: typeof SlidersHorizontal }[] = [
  { id: "controls", label: "Quick Controls", icon: SlidersHorizontal },
  { id: "modules", label: "Modules", icon: LayoutGrid },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "about", label: "About", icon: CircleHelp },
];

export default function App() {
  const [page, setPage] = useState<Page>("controls");
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [runtime, setRuntime] = useState<RuntimeInfo | null>(null);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [savingKey, setSavingKey] = useState("");
  const [theme, setTheme] = useState<Theme>("obsidian");
  const [position, setPosition] = useState("top-center");
  const [shape, setShape] = useState("default");

  const enabledCount = useMemo(
    () => modules.filter((item) => (settings[item.key] ?? (item.defaultOn ? "true" : "false")) === "true").length,
    [settings],
  );

  useEffect(() => {
    void Promise.all([
      invoke<Record<string, string>>("get_native_settings"),
      invoke<RuntimeInfo>("get_runtime_info"),
    ]).then(([stored, info]) => {
      setSettings(stored);
      setRuntime(info);
      if (stored["Themes.ThemePreset"]) setTheme(stored["Themes.ThemePreset"] as Theme);
      if (stored["Appearance.Position"]) setPosition(stored["Appearance.Position"]);
      if (stored["Appearance.ShapeStyle"]) setShape(stored["Appearance.ShapeStyle"]);
    }).catch((cause) => setError(String(cause)));
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const saveSetting = async (key: string, value: string) => {
    setSavingKey(key);
    setError("");
    try {
      await invoke("save_native_setting", { key, value });
      setSettings((current) => ({ ...current, [key]: value }));
      setRuntime((current) => current ? { ...current, native_helper_running: current.native_helper_running } : current);
    } catch (cause) {
      setError(String(cause));
    } finally {
      setSavingKey("");
    }
  };

  const openSettings = async (target: string) => {
    setError("");
    try {
      await invoke("open_windows_settings", { page: target });
    } catch (cause) {
      setError(String(cause));
    }
  };

  const toggleModule = (key: string, defaultOn: boolean) => {
    const enabled = (settings[key] ?? (defaultOn ? "true" : "false")) === "true";
    void saveSetting(key, enabled ? "false" : "true");
  };

  const visibleModules = modules.filter((item) =>
    (item.label + " " + item.description).toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <main className="settings-app">
      <aside className="sidebar">
        <div className="app-brand">
          <span className="brand-icon"><Sparkles size={21} /></span>
          <span><strong>Dynamic Dock</strong><small>Desktop companion</small></span>
        </div>
        <div className="sidebar-label">WORKSPACE</div>
        <nav className="sidebar-nav">
          {pageItems.map((item) => {
            const Icon = item.icon;
            return (
              <button key={item.id} className={`nav-item ${page === item.id ? "active" : ""}`} onClick={() => setPage(item.id)}>
                <Icon size={17} /><span>{item.label}</span>{page === item.id && <ChevronRight size={15} />}
              </button>
            );
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="integration-card">
            <div className="integration-heading"><span className={`status-orb ${runtime?.native_helper_running ? "online" : "offline"}`} />Native island</div>
            <p>{runtime?.native_helper_running ? "Running independently of Windhawk" : "Native helper not running"}</p>
            {runtime?.native_helper_error && <small>{runtime.native_helper_error}</small>}
          </div>
          <div className="sidebar-version">DYNAMIC DOCK · {runtime?.app_version ?? "0.1.0"}</div>
        </div>
      </aside>

      <section className="main-panel">
        <header className="topbar">
          <div className="breadcrumb">Dynamic Dock <span>/</span> {pageItems.find((item) => item.id === page)?.label}</div>
          <div className="topbar-right"><span className="windows-pill"><Monitor size={13} /> Windows</span><span className="status-orb online" /></div>
        </header>

        <div className="page-content">
          {page === "controls" && (
            <>
              <PageHeading eyebrow="DESKTOP COMMAND CENTRE" title="Quick Controls" subtitle="Your everyday Windows controls in one place." />
              <div className="control-grid">
                {quickSettings.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button className="control-card" key={item.id} onClick={() => void openSettings(item.id)}>
                      <span className="control-icon"><Icon size={20} /></span>
                      <span className="control-copy"><strong>{item.label}</strong><small>{item.detail}</small></span>
                      <ExternalArrow />
                    </button>
                  );
                })}
              </div>
              <div className="section-heading"><div><h2>Island modules</h2><p>Toggle what appears in the Dynamic Island.</p></div><button className="text-button" onClick={() => setPage("modules")}>Manage modules <ChevronRight size={14} /></button></div>
              <div className="summary-strip">
                <span className="summary-icon"><Activity size={18} /></span>
                <div><strong>{enabledCount} modules enabled</strong><small>Modules run independently and can be switched off at any time.</small></div>
                <button className="secondary-button" onClick={() => setPage("modules")}>Configure</button>
              </div>
              <div className="note-card"><ShieldCheck size={17} /><span>Volume and brightness change banners are disabled. Use the Sound and Display controls above for Windows settings; the island stays focused on media and system activity.</span></div>
            </>
          )}

          {page === "modules" && (
            <>
              <PageHeading eyebrow="FEATURES" title="Modules" subtitle="Enable or disable individual Dynamic Island integrations." />
              <div className="module-toolbar"><div className="module-count">{enabledCount} of {modules.length} enabled</div><label className="search-box"><Search size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search modules" /></label></div>
              <div className="module-list">
                {visibleModules.map((item) => {
                  const Icon = item.icon;
                  const enabled = (settings[item.key] ?? (item.defaultOn ? "true" : "false")) === "true";
                  return (
                    <div className="module-row" key={item.key}>
                      <span className="module-icon"><Icon size={18} /></span>
                      <span className="module-copy"><strong>{item.label}</strong><small>{item.description}</small></span>
                      <button
                        className={`toggle ${enabled ? "on" : ""}`}
                        role="switch"
                        aria-checked={enabled}
                        aria-label={`Toggle ${item.label}`}
                        disabled={savingKey === item.key}
                        onClick={() => toggleModule(item.key, item.defaultOn)}
                      ><span /></button>
                    </div>
                  );
                })}
                {visibleModules.length === 0 && <div className="empty-state">No modules match “{search}”.</div>}
              </div>
              <div className="note-card"><ShieldCheck size={17} /><span>Clipboard history and online lookups are optional. Weather, lyrics and song recognition can contact external services; see the privacy documentation before enabling network-dependent modules.</span></div>
            </>
          )}

          {page === "appearance" && (
            <>
              <PageHeading eyebrow="PERSONALISATION" title="Appearance" subtitle="Choose how the island looks and behaves on your desktop." />
              <div className="section-heading first"><div><h2>Colour themes</h2><p>Changes are saved to the native island settings.</p></div></div>
              <div className="theme-grid">
                {themeOptions.map((item) => (
                  <button key={item.id} className={`theme-card ${theme === item.id ? "selected" : ""}`} onClick={() => { setTheme(item.id); void saveSetting("Themes.ThemePreset", item.id); }}>
                    <span className="theme-swatch" style={{ background: item.color }} />
                    <span className="theme-copy"><strong>{item.label}</strong><small>{item.description}</small></span>
                    {theme === item.id && <span className="theme-check"><Check size={13} /></span>}
                  </button>
                ))}
              </div>
              <div className="section-heading"><div><h2>Island layout</h2><p>Position and shape changes apply when the native helper reloads settings.</p></div></div>
              <div className="form-grid">
                <label className="field"><span>Screen position</span><select value={position} onChange={(event) => { setPosition(event.target.value); void saveSetting("Appearance.Position", event.target.value); }}><option value="top-center">Top centre</option><option value="top-left">Top left</option><option value="top-right">Top right</option><option value="bottom-center">Bottom centre</option><option value="bottom-left">Bottom left</option><option value="bottom-right">Bottom right</option></select></label>
                <label className="field"><span>Island shape</span><select value={shape} onChange={(event) => { setShape(event.target.value); void saveSetting("Appearance.ShapeStyle", event.target.value); }}><option value="default">Pill</option><option value="notch">macOS Notch</option><option value="w11">Windows 11</option></select></label>
              </div>
            </>
          )}

          {page === "about" && (
            <>
              <PageHeading eyebrow="APPLICATION" title="About Dynamic Dock" subtitle="A standalone Windows island, dock and command centre." />
              <div className="about-hero"><span className="about-logo"><Sparkles size={28} /></span><div><h2>Dynamic Dock</h2><p>Bloom-inspired desktop controls with native Dynamic Island integrations.</p></div></div>
              <div className="about-grid">
                <InfoTile label="Version" value={runtime?.app_version ?? "0.1.0"} />
                <InfoTile label="Platform" value={runtime?.platform ?? "Windows"} />
                <InfoTile label="Windhawk" value="Not required" />
                <InfoTile label="Native integration" value={runtime?.native_helper_running ? "Running" : "Not running"} />
              </div>
              <div className="note-card"><ShieldCheck size={17} /><span>The media, clipboard, transfer, weather, Bluetooth, notification and hardware modules run in the standalone native helper. The helper uses a local settings file and does not inject into Windhawk or Explorer.</span></div>
              {runtime?.native_helper_error && <div className="error-card">{runtime.native_helper_error}<p>Build the native helper with CMake, then relaunch Dynamic Dock.</p></div>}
              <div className="about-links"><a href="https://github.com/dffdf-sv/dynamic-dock" target="_blank" rel="noreferrer">GitHub repository <ExternalArrow /></a><a href="https://github.com/devcode90/Dynamic-Island-for-Windows" target="_blank" rel="noreferrer">MIT upstream project <ExternalArrow /></a></div>
            </>
          )}

          {error && <div className="error-banner" role="alert">{error}</div>}
        </div>
      </section>
    </main>
  );
}

function PageHeading({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle: string }) {
  return <div className="page-heading"><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{subtitle}</p></div>;
}
function InfoTile({ label, value }: { label: string; value: string }) {
  return <div className="info-tile"><small>{label}</small><strong>{value}</strong></div>;
}
function ExternalArrow() {
  return <span className="external-arrow"><ChevronRight size={16} /></span>;
}
