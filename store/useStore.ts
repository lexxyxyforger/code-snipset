import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface TerminalStyle {
  id: string;
  name: string;
  category: "classic" | "modern" | "retro" | "minimal" | "anime" | "editor";
}

export interface AnimeData {
  mal_id: number;
  title: string;
  images: {
    jpg: {
      large_image_url: string;
      image_url: string;
    };
  };
  score?: number;
  year?: number;
  type?: string;
  synopsis?: string;
}

export interface StoreState {
  code: string;
  lang: string;
  theme: string;
  bg: string;
  title: string;
  loading: boolean;
  isGenerating: boolean;
  exportQuality: "1x" | "2x" | "3x" | "4k";
  exportFormat: "png" | "jpg" | "svg" | "webp";
  terminalStyle: string;
  fontSize: number;
  padding: "compact" | "normal" | "spacious" | "ultra";
  showLineNumbers: boolean;
  showWatermark: boolean;
  watermarkText: string;
  fontFamily: string;
  windowTitle: string;
  showWindowTitle: boolean;
  previewDataUrl: string | null;
  aspectRatio: "auto" | "16:9" | "4:3" | "1:1" | "9:16" | "21:9";
  backgroundMode: "gradient" | "anime" | "solid" | "blur" | "mesh";
  selectedAnime: AnimeData | null;
  activeGradient: string;
  terminalStyles: TerminalStyle[];
  set: (state: Partial<StoreState>) => void;
  setThemePreset: (name: string) => void;
  updatePreview: (dataUrl: string) => void;
  resetSettings: () => void;
  setBackgroundMode: (mode: StoreState["backgroundMode"]) => void;
  setActiveGradient: (gradient: string) => void;
  setTerminalStyle: (styleId: string) => void;
  setExportSettings: (
    quality: StoreState["exportQuality"],
    format: StoreState["exportFormat"],
  ) => void;
  toggleLineNumbers: () => void;
  toggleWatermark: () => void;
  toggleWindowTitle: () => void;
  clearAnimeSelection: () => void;
  setCode: (code: string) => void;
  setLanguage: (lang: string) => void;
  setIsGenerating: (value: boolean) => void;
}

const themes: Record<string, { bg: string; accent: string }> = {
  midnight: {
    bg: "from-slate-900 via-purple-950 to-slate-900",
    accent: "purple",
  },
  ocean: { bg: "from-blue-950 via-cyan-950 to-slate-900", accent: "cyan" },
  sunset: { bg: "from-orange-950 via-red-950 to-pink-950", accent: "orange" },
  forest: {
    bg: "from-green-950 via-emerald-950 to-teal-950",
    accent: "emerald",
  },
  neon: {
    bg: "from-fuchsia-950 via-purple-950 to-indigo-950",
    accent: "fuchsia",
  },
  cherry: { bg: "from-pink-950 via-rose-950 to-red-950", accent: "pink" },
  gold: { bg: "from-yellow-950 via-amber-950 to-orange-950", accent: "amber" },
  ice: { bg: "from-cyan-950 via-blue-950 to-indigo-950", accent: "cyan" },
  fire: { bg: "from-red-950 via-orange-950 to-yellow-950", accent: "orange" },
  matrix: { bg: "from-green-950 via-emerald-900 to-black", accent: "green" },
  pure: { bg: "from-black via-neutral-950 to-black", accent: "neutral" },
  galaxy: {
    bg: "from-indigo-950 via-purple-950 to-pink-950",
    accent: "indigo",
  },
  blood: { bg: "from-red-950 via-rose-900 to-red-950", accent: "red" },
  toxic: { bg: "from-lime-950 via-green-900 to-emerald-950", accent: "lime" },
  coffee: {
    bg: "from-amber-950 via-yellow-900 to-orange-950",
    accent: "amber",
  },
};

export const terminalStyles: TerminalStyle[] = [
  { id: "macos", name: "macOS Classic", category: "classic" },
  { id: "macos-modern", name: "macOS Modern", category: "classic" },
  { id: "macos-dark", name: "macOS Dark Pro", category: "classic" },
  { id: "windows", name: "Windows 11", category: "classic" },
  { id: "windows-10", name: "Windows 10", category: "classic" },
  { id: "windows-xp", name: "Windows XP", category: "classic" },
  { id: "windows-95", name: "Windows 95", category: "retro" },
  { id: "windows-7", name: "Windows 7", category: "classic" },
  { id: "ubuntu", name: "Ubuntu", category: "classic" },
  { id: "debian", name: "Debian", category: "classic" },
  { id: "arch", name: "Arch Linux", category: "classic" },
  { id: "kali", name: "Kali Linux", category: "classic" },
  { id: "fedora", name: "Fedora", category: "classic" },
  { id: "manjaro", name: "Manjaro", category: "classic" },
  { id: "popos", name: "Pop!_OS", category: "classic" },
  { id: "minimal", name: "Minimal", category: "minimal" },
  { id: "minimal-dark", name: "Minimal Dark", category: "minimal" },
  { id: "minimal-glass", name: "Minimal Glass", category: "minimal" },
  { id: "minimal-border", name: "Minimal Border", category: "minimal" },
  { id: "minimal-clean", name: "Minimal Clean", category: "minimal" },
  { id: "cyberpunk", name: "Cyberpunk 2077", category: "modern" },
  { id: "cyberpunk-red", name: "Cyberpunk Red", category: "modern" },
  { id: "neon", name: "Neon Nights", category: "modern" },
  { id: "neon-blue", name: "Neon Blue", category: "modern" },
  { id: "neon-pink", name: "Neon Pink", category: "modern" },
  { id: "synthwave", name: "Synthwave", category: "modern" },
  { id: "synthwave-purple", name: "Synthwave Purple", category: "modern" },
  { id: "vaporwave", name: "Vaporwave", category: "modern" },
  { id: "outrun", name: "Outrun", category: "modern" },
  { id: "dracula", name: "Dracula", category: "modern" },
  { id: "nord", name: "Nord", category: "modern" },
  { id: "gruvbox", name: "Gruvbox", category: "modern" },
  { id: "monokai", name: "Monokai", category: "modern" },
  { id: "glass", name: "Glass Light", category: "modern" },
  { id: "glass-dark", name: "Glass Dark", category: "modern" },
  { id: "glass-aurora", name: "Glass Aurora", category: "modern" },
  { id: "glass-morphism", name: "Glass Morph", category: "modern" },
  { id: "glass-crystal", name: "Glass Crystal", category: "modern" },
  { id: "glass-frost", name: "Glass Frost", category: "modern" },
  { id: "retro", name: "Retro CRT", category: "retro" },
  { id: "retro-green", name: "Matrix Terminal", category: "retro" },
  { id: "retro-amber", name: "Amber Terminal", category: "retro" },
  { id: "retro-ibm", name: "IBM Terminal", category: "retro" },
  { id: "commodore", name: "Commodore 64", category: "retro" },
  { id: "commodore-vic", name: "Commodore VIC-20", category: "retro" },
  { id: "amiga", name: "Amiga Workbench", category: "retro" },
  { id: "atari", name: "Atari ST", category: "retro" },
  { id: "msx", name: "MSX", category: "retro" },
  { id: "zx-spectrum", name: "ZX Spectrum", category: "retro" },
  { id: "apple2", name: "Apple II", category: "retro" },
  { id: "macos-classic", name: "Mac OS Classic", category: "retro" },
  { id: "beos", name: "BeOS", category: "retro" },
  { id: "os2", name: "OS/2 Warp", category: "retro" },
  { id: "solaris", name: "Solaris CDE", category: "retro" },
  { id: "irix", name: "SGI IRIX", category: "retro" },
  { id: "nextstep", name: "NeXTSTEP", category: "retro" },
  { id: "anime-pink", name: "Anime Pink", category: "anime" },
  { id: "anime-purple", name: "Anime Purple", category: "anime" },
  { id: "anime-blue", name: "Anime Blue", category: "anime" },
  { id: "anime-red", name: "Anime Red", category: "anime" },
  { id: "anime-green", name: "Anime Green", category: "anime" },
  { id: "itasha", name: "Itasha Style", category: "anime" },
  { id: "itasha-pink", name: "Itasha Pink", category: "anime" },
  { id: "waifu", name: "Waifu Terminal", category: "anime" },
  { id: "chibi", name: "Chibi OS", category: "anime" },
  { id: "kawaii", name: "Kawaii Box", category: "anime" },
  { id: "magical-girl", name: "Magical Girl", category: "anime" },
  { id: "mecha", name: "Mecha Interface", category: "anime" },
  { id: "evangelion", name: "NERV Terminal", category: "anime" },
  { id: "ghost-shell", name: "Section 9", category: "anime" },
  { id: "serial-lain", name: "Wired", category: "anime" },
  { id: "vscode", name: "VS Code", category: "editor" },
  { id: "vscode-insiders", name: "VS Code Insiders", category: "editor" },
  { id: "jetbrains", name: "JetBrains", category: "editor" },
  { id: "webstorm", name: "WebStorm", category: "editor" },
  { id: "phpstorm", name: "PhpStorm", category: "editor" },
  { id: "pycharm", name: "PyCharm", category: "editor" },
  { id: "sublime", name: "Sublime Text", category: "editor" },
  { id: "atom", name: "Atom", category: "editor" },
  { id: "brackets", name: "Brackets", category: "editor" },
  { id: "notepadpp", name: "Notepad++", category: "editor" },
  { id: "vim", name: "Vim", category: "editor" },
  { id: "neovim", name: "Neovim", category: "editor" },
  { id: "emacs", name: "Emacs", category: "editor" },
  { id: "nano", name: "GNU Nano", category: "editor" },
  { id: "micro", name: "Micro", category: "editor" },
  { id: "helix", name: "Helix", category: "editor" },
  { id: "kakoune", name: "Kakoune", category: "editor" },
  { id: "acme", name: "Acme", category: "editor" },
  { id: "ed", name: "ed", category: "editor" },
  { id: "gedit", name: "gedit", category: "editor" },
  { id: "kate", name: "Kate", category: "editor" },
  { id: "mousepad", name: "Mousepad", category: "editor" },
  { id: "leafpad", name: "Leafpad", category: "editor" },
  { id: "geany", name: "Geany", category: "editor" },
  { id: "bluefish", name: "Bluefish", category: "editor" },
  { id: "scite", name: "SciTE", category: "editor" },
  { id: "textadept", name: "Textadept", category: "editor" },
  { id: "lime", name: "Lime Text", category: "editor" },
  { id: "lighttable", name: "Light Table", category: "editor" },
  { id: "zed", name: "Zed", category: "editor" },
  { id: "lapce", name: "Lapce", category: "editor" },
  { id: "xi", name: "Xi Editor", category: "editor" },
  { id: "onivim", name: "Onivim", category: "editor" },
  { id: "vscodium", name: "VSCodium", category: "editor" },
  { id: "codeoss", name: "Code - OSS", category: "editor" },
  { id: "eclipse", name: "Eclipse", category: "editor" },
  { id: "netbeans", name: "NetBeans", category: "editor" },
  { id: "intellij", name: "IntelliJ IDEA", category: "editor" },
  { id: "android-studio", name: "Android Studio", category: "editor" },
  { id: "xcode", name: "Xcode", category: "editor" },
  { id: "appcode", name: "AppCode", category: "editor" },
  { id: "clion", name: "CLion", category: "editor" },
  { id: "datagrip", name: "DataGrip", category: "editor" },
  { id: "goland", name: "GoLand", category: "editor" },
  { id: "rider", name: "Rider", category: "editor" },
  { id: "rubymine", name: "RubyMine", category: "editor" },
  { id: "rustrover", name: "RustRover", category: "editor" },
  { id: "aquastudio", name: "Aqua", category: "editor" },
  { id: "fleet", name: "Fleet", category: "editor" },
  { id: "nova", name: "Nova", category: "editor" },
  { id: "textmate", name: "TextMate", category: "editor" },
  { id: "bbedit", name: "BBEdit", category: "editor" },
  { id: "coderunner", name: "CodeRunner", category: "editor" },
  { id: "kdevelop", name: "KDevelop", category: "editor" },
  { id: "anjuta", name: "Anjuta", category: "editor" },
  { id: "glade", name: "Glade", category: "editor" },
  { id: "builder", name: "GNOME Builder", category: "editor" },
  { id: "elementary-code", name: "Code", category: "editor" },
  { id: "scratch", name: "Scratch", category: "editor" },
  { id: "deepin-editor", name: "Deepin Editor", category: "editor" },
  { id: "cutepad", name: "CutePad", category: "editor" },
  { id: "notepadqq", name: "Notepadqq", category: "editor" },
  { id: "jedit", name: "jEdit", category: "editor" },
  { id: "jed", name: "JED", category: "editor" },
  { id: "mcedit", name: "MC Edit", category: "editor" },
  { id: "mined", name: "Mined", category: "editor" },
  { id: "mp", name: "MP", category: "editor" },
  { id: "fte", name: "FTE", category: "editor" },
  { id: "setedit", name: "SETEdit", category: "editor" },
  { id: "rhide", name: "RHIDE", category: "editor" },
  { id: "thunder", name: "Thundersoft", category: "editor" },
  { id: "pe", name: "Programmer's Editor", category: "editor" },
  { id: "qedit", name: "QEdit", category: "editor" },
  { id: "tse", name: "The SemWare Editor", category: "editor" },
  { id: "brief", name: "BRIEF", category: "editor" },
  { id: "epsilon", name: "Epsilon", category: "editor" },
  { id: "slickedit", name: "SlickEdit", category: "editor" },
  { id: "codewright", name: "CodeWright", category: "editor" },
  { id: "multiedit", name: "Multi-Edit", category: "editor" },
  { id: "boxer", name: "Boxer", category: "editor" },
  { id: "ultraedit", name: "UltraEdit", category: "editor" },
  { id: "editplus", name: "EditPlus", category: "editor" },
  { id: "notepad2", name: "Notepad2", category: "editor" },
  { id: "notepad3", name: "Notepad3", category: "editor" },
  { id: "akelpad", name: "AkelPad", category: "editor" },
  { id: "metapad", name: "Metapad", category: "editor" },
  { id: "pspad", name: "PSPad", category: "editor" },
  { id: "context", name: "ConTEXT", category: "editor" },
  { id: "syn", name: "Syn", category: "editor" },
  { id: "crimson", name: "Crimson Editor", category: "editor" },
  { id: "emeditor", name: "EmEditor", category: "editor" },
  { id: "win32pad", name: "Win32Pad", category: "editor" },
  { id: "tednotepad", name: "TED Notepad", category: "editor" },
  { id: "minipad2", name: "minipad2", category: "editor" },
  { id: "desyred", name: "Desyred", category: "editor" },
  { id: "notetab", name: "NoteTab", category: "editor" },
  { id: "editpad", name: "EditPad", category: "editor" },
  { id: "hexedit", name: "HexEdit", category: "editor" },
  { id: "hexworkshop", name: "Hex Workshop", category: "editor" },
  { id: "hxd", name: "HxD", category: "editor" },
  { id: "010editor", name: "010 Editor", category: "editor" },
  { id: "frhed", name: "Frhed", category: "editor" },
  { id: "bvi", name: "BVI", category: "editor" },
  { id: "hexer", name: "Hexer", category: "editor" },
  { id: "dhex", name: "DHEX", category: "editor" },
  { id: "hexcurse", name: "HexCurse", category: "editor" },
  { id: "hexeditel", name: "HexEdit", category: "editor" },
  { id: "jeex", name: "Jeex", category: "editor" },
  { id: "ghex", name: "GHex", category: "editor" },
  { id: "bless", name: "Bless", category: "editor" },
  { id: "okteta", name: "Okteta", category: "editor" },
  { id: "wxhexeditor", name: "wxHexEditor", category: "editor" },
  { id: "madedit", name: "MadEdit", category: "editor" },
  { id: "madedit-mod", name: "MadEdit-Mod", category: "editor" },
];

const defaultState = {
  code: `import React from 'react'

export const App = () => {
  return (
    <div className="container">
      <h1>Hello World</h1>
      <p>Welcome to Nightfall</p>
    </div>
  )
}`,
  lang: "tsx",
  theme: "midnight",
  bg: "",
  title: "App",
  loading: false,
  isGenerating: false,
  exportQuality: "2x" as const,
  exportFormat: "png" as const,
  terminalStyle: "macos",
  fontSize: 14,
  padding: "normal" as const,
  showLineNumbers: true,
  showWatermark: true,
  watermarkText: "Generated with Nightfall",
  fontFamily: "JetBrains Mono, monospace",
  windowTitle: "",
  showWindowTitle: true,
  previewDataUrl: null,
  aspectRatio: "auto" as const,
  backgroundMode: "gradient" as const,
  selectedAnime: null,
  activeGradient: "midnight",
  terminalStyles: terminalStyles,
};

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      ...defaultState,

      set: (state) => set((prev) => ({ ...prev, ...state })),

      setThemePreset: (name) => {
        const theme = themes[name.toLowerCase()] || themes.midnight;
        // ── FIX: ...theme contains `bg`, so place explicit `bg: ""` AFTER
        //         the spread to avoid the duplicate-key TS error ──
        set({
          theme: name.toLowerCase(),
          activeGradient: name.toLowerCase(),
          backgroundMode: "gradient",
          selectedAnime: null,
          ...theme,
          bg: "",
        });
      },

      updatePreview: (dataUrl) => set({ previewDataUrl: dataUrl }),

      resetSettings: () => set(defaultState),

      setBackgroundMode: (mode) => set({ backgroundMode: mode }),

      setActiveGradient: (gradient) => set({ activeGradient: gradient }),

      setTerminalStyle: (styleId) => set({ terminalStyle: styleId }),

      setExportSettings: (quality, format) =>
        set({ exportQuality: quality, exportFormat: format }),

      toggleLineNumbers: () =>
        set((state) => ({ showLineNumbers: !state.showLineNumbers })),

      toggleWatermark: () =>
        set((state) => ({ showWatermark: !state.showWatermark })),

      toggleWindowTitle: () =>
        set((state) => ({ showWindowTitle: !state.showWindowTitle })),

      clearAnimeSelection: () =>
        set({ bg: "", selectedAnime: null, backgroundMode: "gradient" }),

      setCode: (code) => set({ code }),

      setLanguage: (lang) => set({ lang }),

      setIsGenerating: (value) => set({ isGenerating: value }),
    }),
    {
      name: "nightfall-storage",
      partialize: (state) => ({
        theme: state.theme,
        terminalStyle: state.terminalStyle,
        fontSize: state.fontSize,
        padding: state.padding,
        showLineNumbers: state.showLineNumbers,
        showWatermark: state.showWatermark,
        watermarkText: state.watermarkText,
        fontFamily: state.fontFamily,
        exportQuality: state.exportQuality,
        exportFormat: state.exportFormat,
        aspectRatio: state.aspectRatio,
        backgroundMode: state.backgroundMode,
        activeGradient: state.activeGradient,
      }),
    },
  ),
);