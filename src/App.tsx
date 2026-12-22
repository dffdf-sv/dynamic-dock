import { useEffect, useMemo, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { getCurrentWebviewWindow } from "@tauri-apps/api/webviewWindow";
import { Effect } from "@tauri-apps/api/window";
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
  Keyboard,
  LayoutGrid,
  Mic,
  Moon,
  Music2,
  Palette,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Wifi,
  X,
} from "lucide-react";

const settingsWindow = getCurrentWebviewWindow();

type Page = "controls" | "modules" | "appearance" | "shortcuts" | "windhawk" | "about";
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
  { key: "Modules.Volume", label: "Volume indicator", description: "Show the volume alert at the right edge of the screen when audio changes", icon: Headphones, defaultOn: true },
  { key: "Modules.Brightness", label: "Brightness indicator", description: "Show brightness changes on supported built-in laptop displays", icon: Sun, defaultOn: false },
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
  { id: "controls", label: "General", icon: SlidersHorizontal },
  { id: "modules", label: "Island", icon: LayoutGrid },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "shortcuts", label: "Shortcuts", icon: Keyboard },
  { id: "windhawk", label: "Windhawk", icon: Settings },
  { id: "about", label: "About", icon: CircleHelp },
];

const modifierOptions = [
  { value: "ctrl_alt", label: "Ctrl + Alt" },
  { value: "ctrl_shift", label: "Ctrl + Shift" },
  { value: "alt_shift", label: "Alt + Shift" },
  { value: "win_alt", label: "Win + Alt" },
  { value: "ctrl_alt_shift", label: "Ctrl + Alt + Shift" },
];
const shortcutKeys = [
  "A","B","C","D","E","F","G","H","I","J","K","L","M",
  "N","O","P","Q","R","S","T","U","V","W","X","Y","Z",
  "0","1","2","3","4","5","6","7","8","9","Space",
  "F1","F2","F3","F4","F5","F6","F7","F8","F9","F10","F11","F12",
];
const simpleShortcutKeys = shortcutKeys.filter((key) => key.length === 1);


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
  const [sizeScale, setSizeScale] = useState("1.0");
  const [pillOpacity, setPillOpacity] = useState(96);
  const [textScale, setTextScale] = useState(100);
  const [backdrop, setBackdrop] = useState("acrylic");
  const [backdropTint, setBackdropTint] = useState(55);
  const [backdropFill, setBackdropFill] = useState(45);
  const [tintIntensity, setTintIntensity] = useState(72);
  const [accentBloom, setAccentBloom] = useState(100);
  const [materialDepth, setMaterialDepth] = useState(true);
  const [dropShadow, setDropShadow] = useState(true);
  const [alwaysOnTop, setAlwaysOnTop] = useState(true);
  const [expandOnHover, setExpandOnHover] = useState(true);
  const [autoHideFullscreen, setAutoHideFullscreen] = useState(true);
  const [animationStyle, setAnimationStyle] = useState("default");
  const [animationSpeed, setAnimationSpeed] = useState("normal");
  const [targetFps, setTargetFps] = useState("auto");
  const [accentHex, setAccentHex] = useState("#4cc9f0");
  const [fontFamily, setFontFamily] = useState("");
  const [clockFormat, setClockFormat] = useState("system");
  const [showSeconds, setShowSeconds] = useState(false);
  const [hideShowEnabled, setHideShowEnabled] = useState(false);
  const [hideShowModifiers, setHideShowModifiers] = useState("ctrl_alt");
  const [hideShowKey, setHideShowKey] = useState("D");
  const [lookupModifiers, setLookupModifiers] = useState("ctrl_alt");
  const [lookupKey, setLookupKey] = useState("Space");
  const [songIdModifiers, setSongIdModifiers] = useState("ctrl_alt");
  const [songIdKey, setSongIdKey] = useState("");
  const [micMuteModifiers, setMicMuteModifiers] = useState("ctrl_alt");
  const [micMuteKey, setMicMuteKey] = useState("");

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
      if (stored["Appearance.SizeScale"]) setSizeScale(stored["Appearance.SizeScale"]);
      if (stored["Themes.PillOpacity"]) setPillOpacity(Number(stored["Themes.PillOpacity"]));
      if (stored["Themes.TextScale"]) setTextScale(Number(stored["Themes.TextScale"]));
      if (stored["Themes.BackdropMaterial"]) setBackdrop(stored["Themes.BackdropMaterial"]);
      if (stored["Themes.BackdropTint"]) setBackdropTint(Number(stored["Themes.BackdropTint"]));
      if (stored["Themes.BackdropFillOpacity"]) setBackdropFill(Number(stored["Themes.BackdropFillOpacity"]));
      if (stored["Themes.TintIntensity"]) setTintIntensity(Number(stored["Themes.TintIntensity"]));
      if (stored["Themes.AccentBloom"]) setAccentBloom(Number(stored["Themes.AccentBloom"]));
      setMaterialDepth((stored["Themes.MaterialDepth"] ?? "true") === "true");
      setDropShadow((stored["Themes.DropShadow"] ?? "true") === "true");
      setAlwaysOnTop((stored["Behavior.AlwaysOnTop"] ?? "true") === "true");
      setExpandOnHover((stored["Behavior.ExpandOnHover"] ?? "true") === "true");
      setAutoHideFullscreen((stored["Behavior.AutoHideFullscreen"] ?? "true") === "true");
      if (stored["Animations.AnimationStyle"]) setAnimationStyle(stored["Animations.AnimationStyle"]);
      if (stored["Animations.AnimationSpeed"]) setAnimationSpeed(stored["Animations.AnimationSpeed"]);
      if (stored["Animations.TargetFPS"]) setTargetFps(stored["Animations.TargetFPS"]);
      if (stored["Themes.CustomAccentHex"]) setAccentHex(stored["Themes.CustomAccentHex"]);
      if (stored["Themes.FontFamily"]) setFontFamily(stored["Themes.FontFamily"]);
      if (stored["Modules.ClockFormat"]) setClockFormat(stored["Modules.ClockFormat"]);
      setShowSeconds((stored["Modules.ShowSeconds"] ?? "false") === "true");
      setHideShowEnabled((stored["Shortcuts.HideShowHotkeyEnabled"] ?? "false") === "true");
      setHideShowModifiers(stored["Shortcuts.HideShowModifiers"] ?? "ctrl_alt");
      setHideShowKey(stored["Shortcuts.HideShowKey"] ?? "D");
      setLookupModifiers(stored["Shortcuts.LookupModifiers"] ?? "ctrl_alt");
      setLookupKey(stored["Shortcuts.LookupKey"] ?? "Space");
      setSongIdModifiers(stored["Shortcuts.SongIdModifiers"] ?? "ctrl_alt");
      setSongIdKey(stored["Shortcuts.SongIdKey"] ?? "");
      setMicMuteModifiers(stored["Shortcuts.MicMuteModifiers"] ?? "ctrl_alt");
      setMicMuteKey(stored["Shortcuts.MicMuteKey"] ?? "");
    }).catch((cause) => setError(String(cause)));
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    void settingsWindow.setEffects({
      effects: ["mica" as Effect],
      state: "active" as any,
    }).catch(() => {});
  }, []);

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
      <header className="window-titlebar" data-tauri-drag-region>
        <span className="window-title-copy" data-tauri-drag-region>DYNAMIC DOCK SETTINGS</span>
        <button className="window-close" onClick={() => { void settingsWindow.close(); }} aria-label="Close settings" title="Close settings">
          <X size={14} strokeWidth={1.8} />
        </button>
      </header>
      <div className="settings-body">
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
                <Icon size={17} /><span>{item.label}</span>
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
              <div className="note-card"><ShieldCheck size={17} /><span>Enable Volume indicator and Brightness indicator under Modules to show change banners on the island. The Sound and Display shortcuts currently open Windows controls; interactive sliders inside the island are not wired up yet.</span></div>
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

          {page === "shortcuts" && (
            <>
              <PageHeading eyebrow="INPUT & ACCESSIBILITY" title="Keyboard shortcuts" subtitle="Assign global hotkeys for Dynamic Dock actions. Changes are applied by the native helper." />
              <div className="shortcut-list">
                <div className="shortcut-card">
                  <div className="shortcut-card-heading"><strong>Show / hide the island</strong><small>Toggle the island without using your mouse.</small></div>
                  <label className="field checkbox-field"><span>Enable shortcut</span><button className={`toggle ${hideShowEnabled ? "on" : ""}`} role="switch" aria-checked={hideShowEnabled} onClick={() => { const next = !hideShowEnabled; setHideShowEnabled(next); void saveSetting("Shortcuts.HideShowHotkeyEnabled", String(next)); }}><span /></button></label>
                  <div className="form-grid">
                    <label className="field"><span>Modifiers</span><select value={hideShowModifiers} onChange={(event) => { setHideShowModifiers(event.target.value); void saveSetting("Shortcuts.HideShowModifiers", event.target.value); }}>{modifierOptions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
                    <label className="field"><span>Key</span><select value={hideShowKey} onChange={(event) => { setHideShowKey(event.target.value); void saveSetting("Shortcuts.HideShowKey", event.target.value); }}>{shortcutKeys.map((key) => <option key={key} value={key}>{key}</option>)}</select></label>
                  </div>
                </div>
                <div className="shortcut-card">
                  <div className="shortcut-card-heading"><strong>Quick Lookup</strong><small>Open the lookup card. Enable the Quick Lookup module in Modules.</small></div>
                  <div className="form-grid">
                    <label className="field"><span>Modifiers</span><select value={lookupModifiers} onChange={(event) => { setLookupModifiers(event.target.value); void saveSetting("Shortcuts.LookupModifiers", event.target.value); }}>{modifierOptions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
                    <label className="field"><span>Key</span><select value={lookupKey} onChange={(event) => { setLookupKey(event.target.value); void saveSetting("Shortcuts.LookupKey", event.target.value); }}>{[...simpleShortcutKeys, "Space"].map((key) => <option key={key} value={key}>{key}</option>)}</select></label>
                  </div>
                </div>
                <div className="shortcut-card">
                  <div className="shortcut-card-heading"><strong>Identify song</strong><small>Start song recognition. The Song Recognition module must be enabled.</small></div>
                  <div className="form-grid">
                    <label className="field"><span>Modifiers</span><select value={songIdModifiers} onChange={(event) => { setSongIdModifiers(event.target.value); void saveSetting("Shortcuts.SongIdModifiers", event.target.value); }}>{modifierOptions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
                    <label className="field"><span>Key</span><select value={songIdKey} onChange={(event) => { setSongIdKey(event.target.value); void saveSetting("Shortcuts.SongIdKey", event.target.value); }}><option value="">Disabled</option>{shortcutKeys.map((key) => <option key={key} value={key}>{key}</option>)}</select></label>
                  </div>
                </div>
                <div className="shortcut-card">
                  <div className="shortcut-card-heading"><strong>Toggle microphone mute</strong><small>Use your microphone's mute state where the device supports it.</small></div>
                  <div className="form-grid">
                    <label className="field"><span>Modifiers</span><select value={micMuteModifiers} onChange={(event) => { setMicMuteModifiers(event.target.value); void saveSetting("Shortcuts.MicMuteModifiers", event.target.value); }}>{modifierOptions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
                    <label className="field"><span>Key</span><select value={micMuteKey} onChange={(event) => { setMicMuteKey(event.target.value); void saveSetting("Shortcuts.MicMuteKey", event.target.value); }}><option value="">Disabled</option>{simpleShortcutKeys.map((key) => <option key={key} value={key}>{key}</option>)}</select></label>
                  </div>
                </div>
              </div>
              <div className="note-card"><Keyboard size={17} /><span>Choose shortcuts that are not already used by Windows or another app. The native helper unregisters and re-registers them automatically when you save.</span></div>
            </>
          )}

          {page === "windhawk" && (
            <>
              <PageHeading eyebrow="OPTIONAL INTEGRATION" title="Windhawk settings" subtitle="Open the Windhawk desktop app to manage its installed mods and global options." />
              <div className="about-hero"><span className="about-logo"><Settings size={28} /></span><div><h2>Windhawk</h2><p>Dynamic Dock runs independently; Windhawk is optional and is not required for the island.</p></div></div>
              <div className="about-grid">
                <InfoTile label="Dynamic Dock mode" value="Standalone native helper" />
                <InfoTile label="Windhawk required" value="No" />
              </div>
              <div className="windhawk-actions">
                <button className="primary-button" onClick={() => { setError(""); void invoke("open_windhawk_settings").catch((cause) => setError(String(cause))); }}><Settings size={16} /> Open Windhawk app / settings</button>
              </div>
              <div className="note-card"><ShieldCheck size={17} /><span>This opens the installed Windhawk manager. Dynamic Dock's own island preferences remain in the Appearance, Modules and Keyboard shortcuts sections here.</span></div>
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
              <div className="section-heading"><div><h2>Island layout</h2><p>Changes are saved and applied by the native helper.</p></div></div>
              <div className="form-grid">
                <label className="field"><span>Screen position</span><select value={position} onChange={(event) => { setPosition(event.target.value); void saveSetting("Appearance.Position", event.target.value); }}><option value="top-center">Top centre</option><option value="top-left">Top left</option><option value="top-right">Top right</option><option value="bottom-center">Bottom centre</option><option value="bottom-left">Bottom left</option><option value="bottom-right">Bottom right</option></select></label>
                <label className="field"><span>Island shape</span><select value={shape} onChange={(event) => { setShape(event.target.value); void saveSetting("Appearance.ShapeStyle", event.target.value); }}><option value="default">Pill</option><option value="notch">macOS Notch</option><option value="w11">Windows 11</option></select></label>
              </div>

              <div className="section-heading"><div><h2>Size & typography</h2><p>Adjust the island independently from Windows display scaling.</p></div></div>
              <div className="range-grid">
                <RangeField label="Island scale" value={Number(sizeScale)} min={0.7} max={2.0} step={0.05} display={`${Math.round(Number(sizeScale) * 100)}%`} onChange={(value) => setSizeScale(String(value))} onCommit={() => void saveSetting("Appearance.SizeScale", sizeScale)} />
                <RangeField label="Pill opacity" value={pillOpacity} min={35} max={100} step={1} display={`${pillOpacity}%`} onChange={(value) => setPillOpacity(value)} onCommit={() => void saveSetting("Themes.PillOpacity", String(pillOpacity))} />
                <RangeField label="Text scale" value={textScale} min={70} max={200} step={1} display={`${textScale}%`} onChange={(value) => setTextScale(value)} onCommit={() => void saveSetting("Themes.TextScale", String(textScale))} />
              </div>

              <div className="section-heading"><div><h2>Material & animation</h2><p>Native Windows blur and spring animation controls.</p></div></div>
              <div className="form-grid">
                <label className="field"><span>Backdrop material</span><select value={backdrop} onChange={(event) => { setBackdrop(event.target.value); void saveSetting("Themes.BackdropMaterial", event.target.value); }}><option value="none">Solid</option><option value="blur">Windows blur</option><option value="acrylic">Frosted acrylic</option></select></label>
                <label className="field"><span>Animation style</span><select value={animationStyle} onChange={(event) => { setAnimationStyle(event.target.value); void saveSetting("Animations.AnimationStyle", event.target.value); }}><option value="default">Default</option><option value="smooth">Smooth</option><option value="bouncy">Bouncy</option><option value="snappy">Snappy</option></select></label>
                <label className="field"><span>Animation speed</span><select value={animationSpeed} onChange={(event) => { setAnimationSpeed(event.target.value); void saveSetting("Animations.AnimationSpeed", event.target.value); }}><option value="very-slow">Very slow</option><option value="slow">Slow</option><option value="normal">Normal</option><option value="fast">Fast</option><option value="very-fast">Very fast</option><option value="ultra-fast">Ultra fast</option></select></label>
                <label className="field"><span>Target refresh rate</span><select value={targetFps} onChange={(event) => { setTargetFps(event.target.value); void saveSetting("Animations.TargetFPS", event.target.value); }}><option value="auto">Automatic</option><option value="60">60 Hz</option><option value="90">90 Hz</option><option value="120">120 Hz</option><option value="144">144 Hz</option><option value="165">165 Hz</option><option value="240">240 Hz</option><option value="360">360 Hz</option><option value="500">500 Hz</option></select></label>
              </div>

              <div className="section-heading"><div><h2>Bloom effects</h2><p>Fine-tune the frosted surface, glow and depth.</p></div></div>
              <div className="range-grid">
                <RangeField label="Backdrop tint" value={backdropTint} min={0} max={100} step={1} display={`${backdropTint}%`} onChange={setBackdropTint} onCommit={() => void saveSetting("Themes.BackdropTint", String(backdropTint))} />
                <RangeField label="Backdrop fill" value={backdropFill} min={0} max={100} step={1} display={`${backdropFill}%`} onChange={setBackdropFill} onCommit={() => void saveSetting("Themes.BackdropFillOpacity", String(backdropFill))} />
                <RangeField label="Surface tint" value={tintIntensity} min={0} max={100} step={1} display={`${tintIntensity}%`} onChange={setTintIntensity} onCommit={() => void saveSetting("Themes.TintIntensity", String(tintIntensity))} />
                <RangeField label="Accent bloom" value={accentBloom} min={0} max={200} step={5} display={`${accentBloom}%`} onChange={setAccentBloom} onCommit={() => void saveSetting("Themes.AccentBloom", String(accentBloom))} />
              </div>
              <div className="form-grid bloom-toggles">
                <label className="field checkbox-field"><span>Material depth</span><button className={`toggle ${materialDepth ? "on" : ""}`} role="switch" aria-checked={materialDepth} onClick={() => { const next = !materialDepth; setMaterialDepth(next); void saveSetting("Themes.MaterialDepth", String(next)); }}><span /></button></label>
                <label className="field checkbox-field"><span>Drop shadow</span><button className={`toggle ${dropShadow ? "on" : ""}`} role="switch" aria-checked={dropShadow} onClick={() => { const next = !dropShadow; setDropShadow(next); void saveSetting("Themes.DropShadow", String(next)); }}><span /></button></label>
              </div>
              <div className="section-heading"><div><h2>Behaviour</h2><p>Control how the island stays visible and expands.</p></div></div>
              <div className="form-grid bloom-toggles">
                <label className="field checkbox-field"><span>Keep island above windows</span><button className={`toggle ${alwaysOnTop ? "on" : ""}`} role="switch" aria-checked={alwaysOnTop} onClick={() => { const next = !alwaysOnTop; setAlwaysOnTop(next); void saveSetting("Behavior.AlwaysOnTop", String(next)); }}><span /></button></label>
                <label className="field checkbox-field"><span>Expand on hover</span><button className={`toggle ${expandOnHover ? "on" : ""}`} role="switch" aria-checked={expandOnHover} onClick={() => { const next = !expandOnHover; setExpandOnHover(next); void saveSetting("Behavior.ExpandOnHover", String(next)); }}><span /></button></label>
                <label className="field checkbox-field"><span>Hide in fullscreen apps</span><button className={`toggle ${autoHideFullscreen ? "on" : ""}`} role="switch" aria-checked={autoHideFullscreen} onClick={() => { const next = !autoHideFullscreen; setAutoHideFullscreen(next); void saveSetting("Behavior.AutoHideFullscreen", String(next)); }}><span /></button></label>
              </div>

              <div className="section-heading"><div><h2>Accent & clock</h2><p>Customise colour, font and time display.</p></div></div>
              <div className="form-grid accent-grid">
                <label className="field"><span>Custom accent colour</span><div className="colour-field"><input type="color" value={accentHex} onChange={(event) => setAccentHex(event.target.value)} onBlur={() => { void saveSetting("Themes.AccentColorMode", "custom"); void saveSetting("Themes.CustomAccentHex", accentHex); }} /><input value={accentHex} spellCheck={false} onChange={(event) => setAccentHex(event.target.value)} onBlur={() => { if (/^#[0-9a-fA-F]{6}$/.test(accentHex)) { void saveSetting("Themes.AccentColorMode", "custom"); void saveSetting("Themes.CustomAccentHex", accentHex); } }} /></div></label>
                <label className="field"><span>Font family</span><input className="text-field" value={fontFamily} onChange={(event) => setFontFamily(event.target.value)} onBlur={() => void saveSetting("Themes.FontFamily", fontFamily)} placeholder="System default" /></label>
                <label className="field"><span>Clock format</span><select value={clockFormat} onChange={(event) => { setClockFormat(event.target.value); void saveSetting("Modules.ClockFormat", event.target.value); }}><option value="system">Follow Windows</option><option value="12h">12-hour</option><option value="24h">24-hour</option></select></label>
                <label className="field checkbox-field"><span>Show seconds</span><button className={`toggle ${showSeconds ? "on" : ""}`} role="switch" aria-checked={showSeconds} onClick={() => { const next = !showSeconds; setShowSeconds(next); void saveSetting("Modules.ShowSeconds", next ? "true" : "false"); }}><span /></button></label>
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
      </div>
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


function RangeField({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
  onCommit,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (value: number) => void;
  onCommit: () => void;
}) {
  return (
    <label className="range-field">
      <span className="range-label"><span>{label}</span><strong>{display}</strong></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} onPointerUp={onCommit} onBlur={onCommit} />
    </label>
  );
}
