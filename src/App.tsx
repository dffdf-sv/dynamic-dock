import { useEffect, useMemo, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { getCurrentWebviewWindow } from "@tauri-apps/api/webviewWindow";
import { Effect } from "@tauri-apps/api/window";
import {
  Activity,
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
  Music2,
  Palette,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  X,
} from "lucide-react";

const settingsWindow = getCurrentWebviewWindow();

type Page = "controls" | "modules" | "appearance" | "shortcuts" | "advanced" | "about";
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
  { key: "Modules.QuickControls", label: "Quick Controls", description: "Show Wi-Fi, Bluetooth, sound, display, focus and power shortcuts inside the island", icon: SlidersHorizontal, defaultOn: true },
  { key: "Modules.Media", label: "Media player", description: "Album art, playback, seeking and multiple media sources", icon: Music2, defaultOn: true },
  { key: "Modules.Volume", label: "Volume indicator", description: "Show a larger left-edge volume slider when volume keys are pressed; auto-hide after five seconds", icon: Headphones, defaultOn: true },
  { key: "Modules.Brightness", label: "Brightness indicator", description: "Show a larger right-edge brightness slider when brightness keys are pressed; auto-hide after five seconds", icon: Sun, defaultOn: true },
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
  { key: "Modules.QuickLookup", label: "Quick Lookup", description: "Search apps, files, Windows settings and indexed emails, events and contacts; calculate expressions and conversions; press Space to preview or Tab for actions", icon: Search, defaultOn: false },
  { key: "Modules.SongRecognition", label: "Song recognition", description: "Identify music only when you trigger it", icon: Music2, defaultOn: true },
];


type AdvancedOption = { value: string; label: string };
type AdvancedSettingSpec = {
  key: string;
  label: string;
  description?: string;
  kind: "toggle" | "select" | "range" | "color" | "text" | "number";
  defaultValue?: string;
  min?: number;
  max?: number;
  step?: number;
  options?: AdvancedOption[];
};

const option = (values: string[], labels?: string[]): AdvancedOption[] =>
  values.map((value, index) => ({ value, label: labels?.[index] ?? value }));

const advancedGroups: { title: string; description: string; settings: AdvancedSettingSpec[] }[] = [
  {
    title: "Placement & layout",
    description: "Fine tune the island's screen placement and compact presentation.",
    settings: [
      { key: "Appearance.TargetMonitor", label: "Target monitor", kind: "select", options: option(["primary", "follow"], ["Primary monitor", "Follow the cursor monitor"]) },
      { key: "Appearance.OffsetX", label: "Horizontal offset", kind: "number", min: -1000, max: 1000 },
      { key: "Appearance.OffsetY", label: "Vertical offset", kind: "number", min: -500, max: 500 },
      { key: "Appearance.SeparateExpandedOffsetY", label: "Separate expanded offset", kind: "toggle" },
      { key: "Appearance.OffsetYExpanded", label: "Expanded vertical offset", kind: "number", min: -500, max: 500 },
      { key: "Appearance.BorderMergedMode", label: "Merge border with screen edge", kind: "toggle" },
      { key: "Appearance.StripMode", label: "Compact strip mode", kind: "toggle" },
      { key: "Appearance.StripSensitivity", label: "Strip sensitivity", kind: "select", options: option(["minimum", "low", "medium", "high", "maximum"]) },
      { key: "Appearance.AutoDpiScale", label: "Automatic DPI scaling", kind: "toggle", defaultValue: "true" },
      { key: "Appearance.ProgressStyle", label: "Progress indicator style", kind: "select", options: option(["slim", "wavy", "squiggle", "bar"], ["Slim", "Wavy", "Squiggle", "Bar"]) },
      { key: "Appearance.SpectrumStyle", label: "Audio visualiser style", kind: "select", options: option(["bars", "orb", "plasma", "led"], ["Bars", "Orb", "Plasma", "LED"]) },
    ],
  },
  {
    title: "Behaviour & animation",
    description: "Control idle visibility, hover behaviour and motion details.",
    settings: [
      { key: "Behavior.AutoHideIdleSeconds", label: "Auto-hide after idle (seconds)", kind: "number", min: -1, max: 3600, description: "-1 disables the idle island; 0 keeps it visible." },
      { key: "Behavior.UnhideOnHover", label: "Reveal when hovered", kind: "toggle", defaultValue: "true" },
      { key: "Animations.ExpandedMediaTransitions", label: "Animate expanded media transitions", kind: "toggle" },
      { key: "Animations.PillCoverSpin", label: "Rotate album artwork during transitions", kind: "toggle" },
    ],
  },
  {
    title: "Theme details",
    description: "Extra colours and visual switches beyond the main appearance controls.",
    settings: [
      { key: "Themes.AccentColorMode", label: "Accent colour source", kind: "select", options: option(["auto", "system", "custom"], ["Automatic", "System accent", "Custom colour"]) },
      { key: "Themes.CalendarAccent", label: "Calendar accent", kind: "select", options: option(["red", "system"], ["Accent colour", "System accent"]) },
      { key: "Themes.ClockAccentGlow", label: "Clock accent glow", kind: "toggle", defaultValue: "true" },
      { key: "Themes.ContourBorderMode", label: "Contour border", kind: "select", options: option(["borderless", "default", "auto"]) },
      { key: "Themes.ContourBorderHex", label: "Contour border colour", kind: "color", defaultValue: "#1E1E22" },
      { key: "Themes.PillBgColor", label: "Pill background colour", kind: "color", defaultValue: "#08080A" },
      { key: "Themes.TextPrimaryColor", label: "Primary text colour", kind: "color", defaultValue: "#FFFFFF" },
      { key: "Themes.TextSecondaryColor", label: "Secondary text colour", kind: "color", defaultValue: "#9B9BA5" },
    ],
  },
  {
    title: "Privacy indicators",
    description: "Choose which Windows activity indicators are shown.",
    settings: [
      { key: "Indicators.PrivacyDotsMic", label: "Microphone activity dot", kind: "toggle", defaultValue: "true" },
      { key: "Indicators.PrivacyDotsCam", label: "Camera activity dot", kind: "toggle", defaultValue: "true" },
      { key: "Indicators.PrivacyDotsMicHex", label: "Microphone dot colour", kind: "color", defaultValue: "#FF9500" },
      { key: "Indicators.PrivacyDotsCamHex", label: "Camera dot colour", kind: "color", defaultValue: "#34C759" },
      { key: "Indicators.MicMutedDotMode", label: "Muted microphone indicator", kind: "select", options: option(["in_use", "always", "never"], ["When in use", "Always", "Never"]) },
    ],
  },
  {
    title: "Media & system modules",
    description: "Configure the behaviours of the modules available in the island.",
    settings: [
      { key: "Modules.MediaAutoExpand", label: "Expand automatically for media", kind: "toggle" },
      { key: "Modules.MediaPillClock", label: "Show clock beside media", kind: "toggle" },
      { key: "Modules.MediaTabLyrics", label: "Show lyrics tab in expanded media", kind: "toggle", defaultValue: "true" },
      { key: "Modules.StatusCountdownProgress", label: "Show countdown progress", kind: "toggle" },
      { key: "Modules.CapsLock", label: "Caps Lock and Num Lock alerts", kind: "toggle", defaultValue: "true" },
      { key: "Modules.Battery", label: "Battery alerts", kind: "toggle", defaultValue: "true" },
      { key: "Modules.BluetoothIndicator", label: "Bluetooth connect/disconnect alerts", kind: "toggle", defaultValue: "true" },
      { key: "Modules.BluetoothLowBattery", label: "Bluetooth low-battery alerts", kind: "toggle", defaultValue: "true" },
      { key: "Modules.BluetoothShowBattery", label: "Show Bluetooth device battery", kind: "toggle", defaultValue: "true" },
      { key: "Modules.DoNotDisturbIndicator", label: "Do Not Disturb indicator", kind: "toggle", defaultValue: "true" },
      { key: "Modules.NotificationRespectDnD", label: "Respect Windows Do Not Disturb", kind: "toggle", defaultValue: "true" },
      { key: "Modules.Clipboard", label: "Clipboard event alerts", kind: "toggle", defaultValue: "true" },
    ],
  },
  {
    title: "Weather & air quality",
    description: "Configure the location and presentation of weather information.",
    settings: [
      { key: "Modules.WeatherInPill", label: "Show weather in collapsed island", kind: "toggle", defaultValue: "true" },
      { key: "Modules.WeatherCity", label: "Weather city", kind: "text" },
      { key: "Modules.WeatherFahrenheit", label: "Use Fahrenheit", kind: "toggle" },
      { key: "Modules.WeatherAnimation", label: "Weather animation", kind: "select", options: option(["everywhere", "expanded", "off"], ["Everywhere", "Expanded only", "Off"]) },
      { key: "Modules.AirQualityScale", label: "Air quality scale", kind: "select", options: option(["india", "us", "europe"], ["India", "US", "Europe"]) },
      { key: "Modules.AirQualityInPill", label: "Show AQI in collapsed island", kind: "toggle" },
    ],
  },
  {
    title: "Transfers",
    description: "Adjust supported transfer progress and completion notifications.",
    settings: [
      { key: "Modules.TransfersInPill", label: "Show transfer progress in collapsed island", kind: "toggle", defaultValue: "true" },
      { key: "Modules.TransferThreshold", label: "Minimum transfer size", kind: "select", options: option(["100kb", "1mb", "5mb"], ["100 KB", "1 MB", "5 MB"]) },
      { key: "Modules.TransferCoversOnline", label: "Include online transfer sources", kind: "toggle" },
      { key: "Modules.TransferFinishPopup", label: "Completion popup", kind: "select", options: option(["always", "never"], ["Always", "Never"]) },
      { key: "Modules.TransferUnits", label: "Transfer speed units", kind: "select", options: option(["bytes", "bits"], ["Bytes per second", "Bits per second"]) },
      { key: "Modules.TransferSound", label: "Play completion sound", kind: "toggle" },
      { key: "Modules.TransferHistory", label: "Keep transfer history", kind: "toggle" },
      { key: "Modules.TransferMutedApps", label: "Muted transfer apps", kind: "text", description: "Comma-separated executable names." },
    ],
  },
  {
    title: "Lyrics & recognition",
    description: "Personalise optional lyric and song identification features.",
    settings: [
      { key: "Modules.LyricsVisualizer", label: "Lyrics visualiser", kind: "toggle", defaultValue: "true" },
      { key: "Modules.KaraokeLyrics", label: "Karaoke highlighting", kind: "toggle", defaultValue: "true" },
      { key: "Modules.KaraokeLetterGlow", label: "Karaoke letter glow", kind: "toggle", defaultValue: "true" },
      { key: "Modules.LyricsOffsetMs", label: "Lyrics timing offset (ms)", kind: "number", min: -10000, max: 10000 },
      { key: "Modules.LyricsOffsetBluetoothMs", label: "Bluetooth lyrics offset (ms)", kind: "number", min: -10000, max: 10000 },
      { key: "Modules.LyricsNeighborLinesVisible", label: "Show neighbouring lyric lines", kind: "toggle" },
      { key: "Modules.LyricsCache", label: "Cache lyrics locally", kind: "toggle", defaultValue: "true" },
      { key: "Modules.LyricsCacheMaxMB", label: "Lyrics cache limit (MB)", kind: "number", min: 1, max: 512 },
      { key: "Modules.SongRecognitionSource", label: "Song recognition source", kind: "select", options: option(["system", "mic"], ["System audio", "Microphone"]) },
      { key: "Modules.SongRecognitionSeconds", label: "Recognition capture length (seconds)", kind: "number", min: 4, max: 15 },
      { key: "Modules.SongIdClickAction", label: "Open identified songs with", kind: "select", options: option(["shazam", "spotify", "ytmusic", "youtube", "copy"], ["Shazam", "Spotify", "YouTube Music", "YouTube", "Copy title"]) },
    ],
  },
  {
    title: "Clock, calendar & utilities",
    description: "Set regional formatting and widget defaults.",
    settings: [
      { key: "Modules.ClockDesign", label: "Enhanced clock design", kind: "toggle", defaultValue: "true" },
      { key: "Modules.DateFormat", label: "Custom date format", kind: "text" },
      { key: "Modules.DateFirst", label: "Show date before time", kind: "toggle" },
      { key: "Modules.FirstDayOfWeek", label: "First day of week", kind: "select", options: option(["auto", "sunday", "monday"]) },
      { key: "Modules.Language", label: "Interface language", kind: "select", options: option(["auto", "en", "es", "fr", "de", "pt", "ja", "zh"], ["Follow Windows", "English", "Spanish", "French", "German", "Portuguese", "Japanese", "Chinese"]) },
      { key: "Modules.PomodoroCycles", label: "Pomodoro cycles before long break", kind: "number", min: 1, max: 12 },
      { key: "Modules.PomodoroWorkMinutes", label: "Focus duration (minutes)", kind: "number", min: 1, max: 180 },
      { key: "Modules.PomodoroBreakMinutes", label: "Short break (minutes)", kind: "number", min: 1, max: 60 },
      { key: "Modules.PomodoroLongBreakMinutes", label: "Long break (minutes)", kind: "number", min: 1, max: 120 },
      { key: "Modules.FileTrayMaxItems", label: "File Tray item limit", kind: "number", min: 1, max: 100 },
      { key: "Modules.FileTrayNavigation", label: "File Tray navigation", kind: "select", options: option(["pager", "scroll", "both"]) },
      { key: "Modules.FileTrayPersist", label: "Keep File Tray after restart", kind: "toggle", defaultValue: "true" },
      { key: "Modules.MediaExpandBlocklist", label: "Media auto-expand exclusions", kind: "text", description: "Comma-separated app or executable names." },
    ],
  },
];



const pageItems: { id: Page; label: string; icon: typeof SlidersHorizontal }[] = [
  { id: "controls", label: "General", icon: SlidersHorizontal },
  { id: "modules", label: "Island", icon: LayoutGrid },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "shortcuts", label: "Shortcuts", icon: Keyboard },
  { id: "advanced", label: "Advanced", icon: Settings },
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

  const islandTypeLabel = shape === "notch" ? "Notch" : shape === "w11" ? "Windows 11" : "Pill";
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
        <button className="window-close" onClick={() => { void settingsWindow.close().catch((cause) => setError(`Could not close settings: ${String(cause)}`)); }} aria-label="Close settings" title="Close settings">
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
              <PageHeading eyebrow="DESKTOP COMMAND CENTRE" title="Dynamic Dock" subtitle="Your island, widgets and system controls stay available while the settings window is closed." />
              <div className="about-hero"><span className="about-logo"><Sparkles size={28} /></span><div><h2>Quick Controls are on the island</h2><p>Expand the island and scroll or swipe through its tabs to reach Wi-Fi, Bluetooth, Sound, Display, Focus and Power shortcuts.</p></div></div>
              <div className="section-heading"><div><h2>Island modules</h2><p>Toggle what appears in the Dynamic Island.</p></div><button className="text-button" onClick={() => setPage("modules")}>Manage modules <ChevronRight size={14} /></button></div>
              <div className="summary-strip">
                <span className="summary-icon"><Activity size={18} /></span>
                <div><strong>{enabledCount} modules enabled</strong><small>The island helper continues running in the background from the system tray.</small></div>
                <button className="secondary-button" onClick={() => setPage("modules")}>Configure</button>
              </div>
              <div className="note-card"><ShieldCheck size={17} /><span>Click a tile inside the island Quick Controls tab to open the matching Windows control page. The settings window can be closed without stopping the island; use Quit from the tray menu to exit fully.</span></div>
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

          {page === "advanced" && (
            <>
              <PageHeading eyebrow="ADVANCED CONFIGURATION" title="Advanced settings" subtitle="Fine-grained controls inspired by the full feature set. Changes are saved to Dynamic Dock and applied by its native helper." />
              {advancedGroups.map((group) => (
                <section className="advanced-group" key={group.title}>
                  <div className="section-heading first"><div><h2>{group.title}</h2><p>{group.description}</p></div></div>
                  <div className="advanced-grid">
                    {group.settings.map((spec) => (
                      <AdvancedSetting
                        key={spec.key}
                        spec={spec}
                        value={settings[spec.key] ?? spec.defaultValue ?? ""}
                        onSave={(value) => void saveSetting(spec.key, value)}
                      />
                    ))}
                  </div>
                </section>
              ))}
              <div className="note-card"><ShieldCheck size={17} /><span>These are Dynamic Dock's own settings. Windhawk is not required and is not launched by this page. Some options depend on the available Windows device or the relevant module being enabled.</span></div>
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
                <label className="field"><span>Screen position</span><select value={position} onChange={(event) => {
                  const nextPosition = event.target.value;
                  setPosition(nextPosition);
                  void saveSetting("Appearance.Position", nextPosition);
                  if (nextPosition.startsWith("bottom") && shape === "notch") {
                    setShape("default");
                    void saveSetting("Appearance.ShapeStyle", "default");
                  }
                }}><option value="top-center">Top centre</option><option value="top-left">Top left</option><option value="top-right">Top right</option><option value="bottom-center">Bottom centre</option><option value="bottom-left">Bottom left</option><option value="bottom-right">Bottom right</option></select></label>
                <label className="field checkbox-field island-type-toggle">
                  <span className="island-type-copy"><strong>Island type</strong><small>{islandTypeLabel}</small></span>
                  <button
                    className={`toggle ${shape !== "default" ? "on" : ""}`}
                    aria-pressed={shape !== "default"}
                    aria-label={`Island type: ${islandTypeLabel}. Cycle style`}
                    title={position.startsWith("bottom") ? "Click to switch between Pill and Windows 11" : "Click to cycle Pill, Windows 11 and Notch"}
                    onClick={() => {
                      const modes = position.startsWith("bottom")
                        ? ["default", "w11"]
                        : ["default", "w11", "notch"];
                      const current = Math.max(0, modes.indexOf(shape));
                      const next = modes[(current + 1) % modes.length];
                      setShape(next);
                      void saveSetting("Appearance.ShapeStyle", next);
                    }}
                  ><span /></button>
                </label>
              </div>

              <div className="section-heading"><div><h2>Size & typography</h2><p>Adjust the island independently from Windows display scaling.</p></div></div>
              <div className="range-grid">
                <RangeField label="Island scale (100% = normal)" value={Number(sizeScale)} min={0.7} max={1.5} step={0.05} display={`${Math.round(Number(sizeScale) * 100)}%`} onChange={(value) => setSizeScale(String(value))} onCommit={() => void saveSetting("Appearance.SizeScale", sizeScale)} />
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
                <InfoTile label="Release channel" value="GitHub Releases" />
                <InfoTile label="Native integration" value={runtime?.native_helper_running ? "Running" : "Not running"} />
              </div>
              <div className="note-card"><ShieldCheck size={17} /><span>The media, clipboard, transfer, weather, Bluetooth, notification and hardware modules run in the standalone native helper. The helper uses a local settings file and does not inject into Windhawk or Explorer.</span></div>
              {runtime?.native_helper_error && <div className="error-card">{runtime.native_helper_error}<p>Build the native helper with CMake, then relaunch Dynamic Dock.</p></div>}
              <div className="about-links"><a href="https://github.com/dffdf-sv/dynamic-dock/releases" target="_blank" rel="noreferrer">View releases & update history <ExternalArrow /></a><a href="https://github.com/dffdf-sv/dynamic-dock" target="_blank" rel="noreferrer">GitHub repository <ExternalArrow /></a><a href="https://github.com/devcode90/Dynamic-Island-for-Windows" target="_blank" rel="noreferrer">MIT upstream project <ExternalArrow /></a></div>
            </>
          )}

          {error && <div className="error-banner" role="alert">{error}</div>}
        </div>
      </section>
      </div>
    </main>
  );
}

function AdvancedSetting({ spec, value, onSave }: { spec: AdvancedSettingSpec; value: string; onSave: (value: string) => void }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);

  if (spec.kind === "toggle") {
    const enabled = (draft || spec.defaultValue || "false") === "true";
    return (
      <div className="advanced-setting advanced-toggle">
        <span className="advanced-setting-copy"><strong>{spec.label}</strong>{spec.description && <small>{spec.description}</small>}</span>
        <button className={`toggle ${enabled ? "on" : ""}`} role="switch" aria-checked={enabled} onClick={() => { const next = enabled ? "false" : "true"; setDraft(next); onSave(next); }}><span /></button>
      </div>
    );
  }

  if (spec.kind === "select") {
    return (
      <label className="advanced-setting">
        <span className="advanced-setting-copy"><strong>{spec.label}</strong>{spec.description && <small>{spec.description}</small>}</span>
        <select value={draft} onChange={(event) => { setDraft(event.target.value); onSave(event.target.value); }}>
          {(spec.options ?? []).map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
        </select>
      </label>
    );
  }

  if (spec.kind === "range") {
    const current = Number(draft || spec.defaultValue || "0");
    return (
      <div className="advanced-setting">
        <RangeField label={spec.label} value={current} min={spec.min ?? 0} max={spec.max ?? 100} step={spec.step ?? 1}
          display={`${current}`} onChange={(next) => setDraft(String(next))} onCommit={() => onSave(draft)} />
        {spec.description && <small>{spec.description}</small>}
      </div>
    );
  }

  if (spec.kind === "color") {
    const colour = /^#[0-9a-fA-F]{6}$/.test(draft) ? draft : (spec.defaultValue ?? "#ffffff");
    return (
      <label className="advanced-setting">
        <span className="advanced-setting-copy"><strong>{spec.label}</strong>{spec.description && <small>{spec.description}</small>}</span>
        <span className="advanced-colour"><input type="color" value={colour} onChange={(event) => { setDraft(event.target.value); onSave(event.target.value); }} /><input className="text-field" value={draft} spellCheck={false} onChange={(event) => setDraft(event.target.value)} onBlur={() => { if (/^#[0-9a-fA-F]{6}$/.test(draft)) onSave(draft); }} /></span>
      </label>
    );
  }

  return (
    <label className="advanced-setting">
      <span className="advanced-setting-copy"><strong>{spec.label}</strong>{spec.description && <small>{spec.description}</small>}</span>
      <input className="text-field" type={spec.kind === "number" ? "number" : "text"} min={spec.min} max={spec.max} value={draft}
        onChange={(event) => setDraft(event.target.value)} onBlur={() => { if (spec.kind !== "number" || draft === "" || Number.isFinite(Number(draft))) onSave(draft); }} />
    </label>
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
