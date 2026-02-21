"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useStore } from "@/store/useStore";
import { toPng, toJpeg, toSvg, toBlob } from "html-to-image";
import { useDebouncedCallback } from "use-debounce";
import {
  getTerminalConfig,
  backgrounds,
  aspectRatios,
  paddingSizes,
  qualityPixelRatio,
  TerminalConfig,
} from "@/data/theme/page";

type ExportFormat = "png" | "jpg" | "svg" | "webp";
type ExportQuality = "1x" | "2x" | "3x" | "4k";
type AspectRatio = "auto" | "16:9" | "4:3" | "1:1" | "9:16" | "21:9";
type BackgroundMode = "gradient" | "anime" | "solid" | "blur" | "mesh";
type PaddingSize = "compact" | "normal" | "spacious" | "ultra";

interface AnimeResult {
  mal_id: number;
  title: string;
  images: { jpg: { large_image_url: string; image_url: string } };
  score?: number;
  year?: number;
  type?: string;
  synopsis?: string;
}

const GRADIENT_MAP: Record<string, string> = {
  midnight: "linear-gradient(135deg, #0f0c29 0%, #302b63 50%, #24243e 100%)",
  ocean: "linear-gradient(135deg, #0f2027 0%, #203a43 50%, #2c5364 100%)",
  sunset: "linear-gradient(135deg, #f12711 0%, #f5af19 100%)",
  forest: "linear-gradient(135deg, #134e5e 0%, #71b280 100%)",
  neon: "linear-gradient(135deg, #ff00cc 0%, #333399 100%)",
  cherry: "linear-gradient(135deg, #eb3349 0%, #f45c43 100%)",
  gold: "linear-gradient(135deg, #f7971e 0%, #ffd200 100%)",
  ice: "linear-gradient(135deg, #74ebd5 0%, #acb6e5 100%)",
  fire: "linear-gradient(135deg, #f00000 0%, #dc281e 100%)",
  matrix: "linear-gradient(135deg, #000000 0%, #0a3d00 50%, #003300 100%)",
  pure: "linear-gradient(135deg, #000000 0%, #1a1a1a 50%, #000000 100%)",
  galaxy: "linear-gradient(135deg, #360033 0%, #0b8793 100%)",
  blood: "linear-gradient(135deg, #900000 0%, #d32f2f 100%)",
  toxic: "linear-gradient(135deg, #134e5e 0%, #39ff14 100%)",
  coffee: "linear-gradient(135deg, #4b1818 0%, #854a00 100%)",
};

// ── Strip comments dari kode berdasarkan bahasa ──
function stripComments(code: string, lang: string): string {
  // Bahasa dengan komentar // dan /* */
  const cStyleLangs = [
    "typescript",
    "tsx",
    "javascript",
    "jsx",
    "java",
    "kotlin",
    "csharp",
    "cpp",
    "c",
    "go",
    "rust",
    "swift",
    "dart",
    "php",
    "css",
    "scss",
  ];
  // Bahasa dengan komentar # (per baris)
  const hashLangs = ["python", "ruby", "bash", "yaml", "shell"];
  // SQL: --
  const sqlLangs = ["sql"];
  // HTML: <!-- -->
  const htmlLangs = ["html", "xml"];

  let result = code;

  if (htmlLangs.includes(lang)) {
    result = result.replace(/<!--[\s\S]*?-->/g, "");
  } else if (sqlLangs.includes(lang)) {
    result = result.replace(/--.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
  } else if (hashLangs.includes(lang)) {
    // Jaga shebang (#!) di baris pertama
    const lines = result.split("\n");
    return lines
      .map((line, i) => {
        if (i === 0 && line.startsWith("#!")) return line;
        return line.replace(/#.*$/, "");
      })
      .filter((line, i, arr) => {
        // Hapus baris kosong beruntun (max 1)
        if (line.trim() === "") {
          return i === 0 || arr[i - 1]?.trim() !== "";
        }
        return true;
      })
      .join("\n")
      .trim();
  } else if (cStyleLangs.includes(lang)) {
    // Hapus block comments /* */ terlebih dahulu
    result = result.replace(/\/\*[\s\S]*?\*\//g, "");
    // Hapus inline comments // (hati-hati: jangan hapus URL http://)
    result = result.replace(/(?<!:)\/\/(?!.*["'`].*\/\/).*$/gm, "");
  } else if (lang === "graphql") {
    result = result.replace(/#.*$/gm, "");
  }

  // Bersihkan baris kosong beruntun
  return result
    .split("\n")
    .filter((line, i, arr) => {
      if (line.trim() === "") {
        return i === 0 || arr[i - 1]?.trim() !== "";
      }
      return true;
    })
    .join("\n")
    .trim();
}

export default function Preview() {
  const {
    code,
    lang,
    theme,
    bg,
    title,
    exportQuality,
    exportFormat,
    terminalStyle,
    fontSize,
    padding,
    showLineNumbers,
    showWatermark,
    watermarkText,
    fontFamily,
    windowTitle,
    showWindowTitle,
    previewDataUrl,
    aspectRatio,
    backgroundMode,
    selectedAnime,
    activeGradient,
    updatePreview,
    set,
  } = useStore();

  const [isExporting, setIsExporting] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeTab, setActiveTab] = useState<
    "background" | "terminal" | "settings" | null
  >(null);
  const [animeSearch, setAnimeSearch] = useState("");
  const [animeResults, setAnimeResults] = useState<AnimeResult[]>([]);
  const [isSearchingAnime, setIsSearchingAnime] = useState(false);
  const [terminalSearch, setTerminalSearch] = useState("");
  const [hoveredGradient, setHoveredGradient] = useState<string | null>(null);

  // ── State untuk feedback tombol copy ──
  const [copyCodeStatus, setCopyCodeStatus] = useState<
    "idle" | "copied" | "copied-clean"
  >("idle");

  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeBackground =
    backgrounds.find((b) => b.name.toLowerCase() === activeGradient) ||
    backgrounds[0];

  const resolvedGradient =
    GRADIENT_MAP[activeGradient] ||
    GRADIENT_MAP[activeBackground?.name?.toLowerCase()] ||
    GRADIENT_MAP["midnight"];

  const getWrapperStyle = (): React.CSSProperties => {
    switch (backgroundMode) {
      case "anime":
        if (bg || selectedAnime?.images?.jpg?.large_image_url) {
          return {
            backgroundImage: `url(${bg || selectedAnime?.images?.jpg?.large_image_url})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            backgroundRepeat: "no-repeat",
          };
        }
        return { background: resolvedGradient };
      case "solid":
        return { background: "#080808" };
      case "blur":
        return { background: resolvedGradient };
      case "mesh":
        return {
          backgroundImage: `
            ${resolvedGradient},
            radial-gradient(at 15% 25%, rgba(255,80,150,0.55) 0px, transparent 50%),
            radial-gradient(at 85% 10%, rgba(0,200,255,0.45) 0px, transparent 50%),
            radial-gradient(at 5% 70%, rgba(120,0,255,0.45) 0px, transparent 50%),
            radial-gradient(at 90% 85%, rgba(255,180,0,0.3) 0px, transparent 50%)
          `,
        };
      case "gradient":
      default:
        return { background: resolvedGradient };
    }
  };

  const generatePreview = useDebouncedCallback(async () => {
    if (!containerRef.current) return;
    setIsGenerating(true);
    try {
      const dataUrl = await toPng(containerRef.current, {
        quality: 0.95,
        pixelRatio: qualityPixelRatio[exportQuality],
        backgroundColor: "transparent",
        cacheBust: true,
      });
      updatePreview(dataUrl);
    } catch (err) {
      console.error("Preview generation failed", err);
    } finally {
      setIsGenerating(false);
    }
  }, 300);

  useEffect(() => {
    generatePreview();
  }, [
    code,
    lang,
    theme,
    bg,
    title,
    terminalStyle,
    fontSize,
    padding,
    showLineNumbers,
    fontFamily,
    activeGradient,
    showWatermark,
    watermarkText,
    aspectRatio,
    backgroundMode,
    selectedAnime,
    generatePreview,
  ]);

  const searchAnime = useDebouncedCallback(async (query: string) => {
    if (!query.trim()) {
      setAnimeResults([]);
      return;
    }
    setIsSearchingAnime(true);
    try {
      const res = await fetch(
        `https://api.jikan.moe/v4/anime?q=${encodeURIComponent(query)}&limit=8&sfw=true`,
      );
      const data = await res.json();
      if (data?.data) setAnimeResults(data.data);
    } catch (e) {
      console.error("Anime search failed:", e);
    } finally {
      setIsSearchingAnime(false);
    }
  }, 300);

  useEffect(() => {
    searchAnime(animeSearch);
  }, [animeSearch, searchAnime]);

  const selectAnimeBg = (anime: AnimeResult) => {
    set({
      bg: anime.images.jpg.large_image_url,
      selectedAnime: anime,
      backgroundMode: "anime",
    });
    setAnimeSearch("");
    setAnimeResults([]);
  };

  const handleImageUpload = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onloadend = () => {
          set({ bg: reader.result as string, backgroundMode: "anime" });
        };
        reader.readAsDataURL(file);
      }
    },
    [set],
  );

  const exportImage = async () => {
    if (!containerRef.current) return;
    setIsExporting(true);
    try {
      const options = {
        quality: 0.95,
        pixelRatio: qualityPixelRatio[exportQuality],
        backgroundColor: "transparent",
      };
      let dataUrl: string;
      switch (exportFormat) {
        case "jpg":
          dataUrl = await toJpeg(containerRef.current, {
            ...options,
            quality: 0.95,
          });
          break;
        case "svg":
          dataUrl = await toSvg(containerRef.current, options);
          break;
        case "webp": {
          const blob = await toBlob(containerRef.current, {
            ...options,
            type: "image/webp",
          });
          dataUrl = blob
            ? URL.createObjectURL(blob)
            : await toPng(containerRef.current, options);
          break;
        }
        default:
          dataUrl = await toPng(containerRef.current, options);
      }
      const link = document.createElement("a");
      link.download = `${title || "nightfall"}-${Date.now()}.${exportFormat}`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("Export failed", err);
    } finally {
      setIsExporting(false);
    }
  };

  const copyToClipboard = async () => {
    if (!previewDataUrl) return;
    try {
      const response = await fetch(previewDataUrl);
      const blob = await response.blob();
      await navigator.clipboard.write([
        new ClipboardItem({ [blob.type]: blob }),
      ]);
    } catch (err) {
      console.error("Copy failed", err);
    }
  };

  // ── Copy code biasa ──
  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopyCodeStatus("copied");
      setTimeout(() => setCopyCodeStatus("idle"), 2000);
    } catch (err) {
      console.error("Copy failed", err);
    }
  };

  // ── Copy code tanpa komentar ──
  const copyCodeNoComments = async () => {
    try {
      const clean = stripComments(code, lang);
      await navigator.clipboard.writeText(clean);
      setCopyCodeStatus("copied-clean");
      setTimeout(() => setCopyCodeStatus("idle"), 2000);
    } catch (err) {
      console.error("Copy failed", err);
    }
  };

  const currentStyle = getTerminalConfig(terminalStyle);
  const lineCount = Math.max(code.split("\n").length, 1);
  const { terminalStyles } = useStore.getState();

  const filteredTerminals = terminalStyles.filter(
    (t) =>
      t.name.toLowerCase().includes(terminalSearch.toLowerCase()) ||
      t.category.toLowerCase().includes(terminalSearch.toLowerCase()),
  );

  const groupedTerminals = filteredTerminals.reduce(
    (acc, t) => {
      if (!acc[t.category]) acc[t.category] = [];
      acc[t.category].push(t);
      return acc;
    },
    {} as Record<string, typeof terminalStyles>,
  );

  const renderTerminalHeader = (style: TerminalConfig) => {
    if (style.retro) {
      return (
        <div className={style.controls}>
          <span className={style.titleBar}>
            {windowTitle || style.windowTitle}
          </span>
        </div>
      );
    }
    return (
      <div className={style.controls}>
        {style.dots?.map((color: string, i: number) => (
          <div
            key={i}
            className={`w-3 h-3 rounded-full ${style.neon ? "neon-glow" : ""}`}
            style={{
              backgroundColor: color,
              boxShadow: style.neon ? `0 0 10px ${color}` : undefined,
            }}
          />
        ))}
        {showWindowTitle && style.titleBar && (
          <div className="flex-1 text-center">
            <span className={style.titleBar}>
              {windowTitle || style.windowTitle}
            </span>
          </div>
        )}
      </div>
    );
  };

  const renderCodeContent = () => {
    if (showLineNumbers) {
      const digits = String(lineCount).length;
      const lineNumMinWidth = digits * 9 + 28;
      return (
        <table
          className="w-full border-collapse"
          style={{ tableLayout: "fixed" }}
        >
          <colgroup>
            <col style={{ width: lineNumMinWidth }} />
            <col />
          </colgroup>
          <tbody>
            <tr>
              <td
                className="select-none text-right text-white/20 text-xs align-top"
                style={{
                  width: lineNumMinWidth,
                  minWidth: lineNumMinWidth,
                  paddingRight: 16,
                  paddingLeft: 8,
                  verticalAlign: "top",
                }}
              >
                {Array.from({ length: lineCount }, (_, i) => (
                  <div
                    key={i}
                    className={currentStyle.matrix ? "text-green-600" : ""}
                    style={{
                      lineHeight: `${fontSize * 1.625}px`,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {i + 1}
                  </div>
                ))}
              </td>
              <td
                className="align-top"
                style={{ verticalAlign: "top", paddingLeft: 0 }}
              >
                <pre className="m-0 p-0 bg-transparent whitespace-pre-wrap">
                  <code>{code}</code>
                </pre>
              </td>
            </tr>
          </tbody>
        </table>
      );
    }
    return (
      <pre className="m-0 p-0 bg-transparent whitespace-pre-wrap">
        <code>{code}</code>
      </pre>
    );
  };

  const TabButton = ({
    id,
    icon,
    label,
    color,
  }: {
    id: "background" | "terminal" | "settings";
    icon: string;
    label: string;
    color: string;
  }) => {
    const isActive = activeTab === id;
    const colors: Record<string, { bg: string; text: string; glow: string }> = {
      pink: {
        bg: "rgba(236, 72, 153, 0.15)",
        text: "#ec4899",
        glow: "rgba(236, 72, 153, 0.4)",
      },
      purple: {
        bg: "rgba(139, 92, 246, 0.15)",
        text: "#8b5cf6",
        glow: "rgba(139, 92, 246, 0.4)",
      },
      indigo: {
        bg: "rgba(99, 102, 241, 0.15)",
        text: "#6366f1",
        glow: "rgba(99, 102, 241, 0.4)",
      },
    };
    const c = colors[color];
    return (
      <button
        onClick={() => setActiveTab(isActive ? null : id)}
        className="relative group px-4 py-3 rounded-2xl transition-all duration-300 ease-out"
        style={{
          background: isActive ? c.bg : "rgba(255, 255, 255, 0.03)",
          border: `1px solid ${isActive ? c.glow : "rgba(255, 255, 255, 0.08)"}`,
          boxShadow: isActive ? `0 0 20px ${c.glow}` : "none",
        }}
      >
        <div className="flex items-center gap-2.5">
          <span className="text-xl">{icon}</span>
          <span
            className={`text-sm font-medium ${isActive ? "text-white" : "text-gray-400 group-hover:text-gray-200"}`}
          >
            {label}
          </span>
        </div>
        {isActive && (
          <div
            className="absolute inset-0 rounded-2xl animate-pulse"
            style={{ boxShadow: `0 0 30px ${c.glow}`, opacity: 0.5 }}
          />
        )}
      </button>
    );
  };

  return (
    <div className="space-y-6">
      <style>{`
        @keyframes gradient-shift {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
        }
        @keyframes glow {
          0%, 100% { opacity: 0.5; }
          50% { opacity: 1; }
        }
        @keyframes slide-up {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes scale-in {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        .custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.15); border-radius: 3px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.25); }
        .matrix-text { text-shadow: 0 0 5px #0f0, 0 0 10px #0f0; }
        .neon-glow { box-shadow: 0 0 10px currentColor, 0 0 20px currentColor; }
        .crt::before {
          content: " "; display: block; position: absolute; top: 0; left: 0; bottom: 0; right: 0;
          background: linear-gradient(rgba(18,16,16,0) 50%, rgba(0,0,0,0.25) 50%),
                     linear-gradient(90deg, rgba(255,0,0,0.06), rgba(0,255,0,0.02), rgba(0,0,255,0.06));
          z-index: 2; background-size: 100% 2px, 3px 100%; pointer-events: none;
        }
        .glass-panel {
          background: rgba(20, 20, 35, 0.6);
          backdrop-filter: blur(24px) saturate(180%);
          border: 1px solid rgba(255, 255, 255, 0.08);
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4), inset 0 0 0 1px rgba(255, 255, 255, 0.05);
        }
        .gradient-text {
          background: linear-gradient(135deg, #ec4899, #8b5cf6, #6366f1);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        .mode-card { transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); }
        .mode-card:hover { transform: translateY(-2px); }
        .mode-active {
          background: linear-gradient(135deg, rgba(236,72,153,0.2), rgba(139,92,246,0.2)) !important;
          border-color: rgba(236,72,153,0.5) !important;
          box-shadow: 0 0 20px rgba(236,72,153,0.2) !important;
        }
        .gradient-btn {
          background: linear-gradient(135deg, #ec4899, #8b5cf6, #6366f1);
          background-size: 200% 200%;
          animation: gradient-shift 4s ease infinite;
          position: relative; overflow: hidden;
        }
        .gradient-btn::before {
          content: ''; position: absolute; inset: 0;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent);
          transform: translateX(-100%); transition: transform 0.6s;
        }
        .gradient-btn:hover::before { transform: translateX(100%); }
        .preview-glow {
          box-shadow: 0 0 60px rgba(236, 72, 153, 0.15), 0 0 100px rgba(139, 92, 246, 0.1);
        }
        .copy-btn-group { position: relative; }
        .copy-dropdown {
          position: absolute; top: calc(100% + 8px); right: 0;
          background: rgba(12, 15, 24, 0.97);
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 12px; overflow: hidden;
          box-shadow: 0 12px 40px rgba(0,0,0,0.5);
          z-index: 50; min-width: 200px;
          animation: scale-in 0.15s ease both;
        }
        .copy-dropdown-item {
          display: flex; align-items: center; gap: 10px;
          width: 100%; padding: 11px 14px;
          background: none; border: none; cursor: pointer;
          font-size: 13px; color: rgba(255,255,255,0.6);
          transition: all 0.12s; text-align: left;
          font-family: inherit;
        }
        .copy-dropdown-item:hover {
          background: rgba(255,255,255,0.06);
          color: rgba(255,255,255,0.95);
        }
        .copy-dropdown-item + .copy-dropdown-item {
          border-top: 1px solid rgba(255,255,255,0.05);
        }
        .copy-dropdown-icon {
          width: 28px; height: 28px; border-radius: 8px;
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
        }
      `}</style>

      {/* Floating Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-pink-500 to-purple-500 rounded-xl blur-lg opacity-50 animate-pulse" />
            <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center text-white font-bold text-lg">
              ✦
            </div>
          </div>
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight">
            snipset <span className="gradient-text">Studio</span>
            </h2>
            <div className="flex items-center gap-2 text-xs text-gray-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live Preview Active
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* ── Copy Code Dropdown ── */}
          <CopyCodeMenu
            onCopy={copyCode}
            onCopyClean={copyCodeNoComments}
            status={copyCodeStatus}
          />

          {/* Copy Image */}
          {previewDataUrl && (
            <button
              onClick={copyToClipboard}
              className="glass-panel px-4 py-2.5 rounded-xl text-sm text-gray-300 hover:text-white transition-all duration-300 hover:scale-105 flex items-center gap-2 group"
            >
              <svg
                className="w-4 h-4 group-hover:rotate-12 transition-transform"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
              Image
            </button>
          )}
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-3 mb-6">
        <TabButton id="background" icon="🎨" label="Background" color="pink" />
        <TabButton id="terminal" icon="⌘" label="Terminal" color="purple" />
        <TabButton id="settings" icon="⚡" label="Export" color="indigo" />
      </div>

      {/* Background Panel */}
      {activeTab === "background" && (
        <div
          className="glass-panel rounded-3xl p-6 space-y-6"
          style={{ animation: "slide-up 0.4s ease-out" }}
        >
          <div>
            <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-pink-500 animate-pulse" />
              Background Mode
            </h3>
            <div className="grid grid-cols-5 gap-3">
              {(
                [
                  {
                    id: "gradient",
                    icon: "🌈",
                    label: "Gradient",
                    desc: "Smooth blends",
                  },
                  {
                    id: "anime",
                    icon: "🎌",
                    label: "Anime",
                    desc: "Art covers",
                  },
                  {
                    id: "solid",
                    icon: "⬛",
                    label: "Solid",
                    desc: "Clean dark",
                  },
                  { id: "blur", icon: "🌫️", label: "Blur", desc: "Frosted" },
                  { id: "mesh", icon: "✨", label: "Mesh", desc: "Organic" },
                ] as {
                  id: BackgroundMode;
                  icon: string;
                  label: string;
                  desc: string;
                }[]
              ).map((mode) => (
                <button
                  key={mode.id}
                  onClick={() => set({ backgroundMode: mode.id })}
                  className={`mode-card relative p-4 rounded-2xl border text-left group ${backgroundMode === mode.id ? "mode-active" : "bg-white/[0.03] border-white/10 hover:border-white/20 hover:bg-white/[0.06]"}`}
                >
                  <div className="text-2xl mb-2 group-hover:scale-110 transition-transform duration-300">
                    {mode.icon}
                  </div>
                  <div className="text-sm font-medium text-white mb-0.5">
                    {mode.label}
                  </div>
                  <div className="text-xs text-gray-500">{mode.desc}</div>
                  {backgroundMode === mode.id && (
                    <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-pink-500" />
                  )}
                </button>
              ))}
            </div>
          </div>

          {(backgroundMode === "gradient" ||
            backgroundMode === "blur" ||
            backgroundMode === "mesh") && (
            <div>
              <label className="text-xs text-gray-500 uppercase tracking-wider mb-3 block font-semibold">
                Gradient Presets
              </label>
              <div className="flex gap-3 flex-wrap">
                {backgrounds.map((bgItem) => {
                  const gv =
                    GRADIENT_MAP[bgItem.name.toLowerCase()] ||
                    GRADIENT_MAP["midnight"];
                  const isActive = activeGradient === bgItem.name.toLowerCase();
                  return (
                    <button
                      key={bgItem.name}
                      onClick={() =>
                        set({ activeGradient: bgItem.name.toLowerCase() })
                      }
                      onMouseEnter={() => setHoveredGradient(bgItem.name)}
                      onMouseLeave={() => setHoveredGradient(null)}
                      className={`relative w-12 h-12 rounded-2xl transition-all duration-300 ${isActive ? "ring-2 ring-white scale-110 shadow-lg shadow-white/20" : "hover:scale-105 hover:ring-2 hover:ring-white/30"}`}
                      style={{
                        background: gv,
                        transform:
                          hoveredGradient === bgItem.name
                            ? "scale(1.15) rotate(3deg)"
                            : undefined,
                      }}
                    >
                      <span className="absolute inset-0 flex items-center justify-center text-lg opacity-0 hover:opacity-100 transition-opacity drop-shadow-lg">
                        {bgItem.icon}
                      </span>
                      {isActive && (
                        <div className="absolute -inset-1 rounded-2xl bg-white/20 blur-md -z-10" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {backgroundMode === "anime" && (
            <div className="space-y-4">
              <div className="flex gap-3">
                <div className="relative flex-1">
                  <svg
                    className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg>
                  <input
                    value={animeSearch}
                    onChange={(e) => setAnimeSearch(e.target.value)}
                    placeholder="Search anime artwork..."
                    className="w-full pl-11 pr-4 py-3 bg-black/40 border border-white/10 rounded-2xl text-sm text-gray-200 focus:outline-none focus:border-pink-500/50 focus:ring-2 focus:ring-pink-500/20 placeholder:text-gray-600 transition-all"
                  />
                  {isSearchingAnime && (
                    <svg
                      className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 animate-spin"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                  )}
                </div>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleImageUpload}
                  accept="image/*"
                  className="hidden"
                />
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-3 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 transition-all text-gray-300 hover:text-white flex items-center gap-2"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                    />
                  </svg>
                  Upload
                </button>
              </div>

              {animeResults.length > 0 && (
                <div className="grid grid-cols-4 gap-3 max-h-56 overflow-y-auto custom-scrollbar p-1">
                  {animeResults.map((anime, idx) => (
                    <button
                      key={anime.mal_id}
                      onClick={() => selectAnimeBg(anime)}
                      className="relative aspect-[3/4] rounded-2xl overflow-hidden group ring-2 ring-transparent hover:ring-pink-500/50 transition-all duration-300 hover:scale-[1.02]"
                      style={{
                        animation: `scale-in 0.3s ease-out ${idx * 0.05}s both`,
                      }}
                    >
                      <img
                        src={anime.images.jpg.image_url}
                        alt={anime.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-300">
                        <p className="absolute bottom-3 left-3 right-3 text-xs text-white font-medium line-clamp-2 leading-tight">
                          {anime.title}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {selectedAnime && (
                <div
                  className="flex items-center gap-4 p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm"
                  style={{ animation: "slide-up 0.3s ease-out" }}
                >
                  <img
                    src={selectedAnime.images?.jpg?.image_url}
                    alt={selectedAnime.title}
                    className="w-14 h-20 rounded-xl object-cover ring-2 ring-white/10 shadow-lg"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-white truncate mb-1">
                      {selectedAnime.title}
                    </p>
                    <p className="text-xs text-gray-400">
                      {selectedAnime.year} · {selectedAnime.type}
                      {selectedAnime.score && ` · ⭐ ${selectedAnime.score}`}
                    </p>
                  </div>
                  <button
                    onClick={() =>
                      set({
                        bg: "",
                        selectedAnime: null,
                        backgroundMode: "gradient",
                      })
                    }
                    className="p-2.5 rounded-xl hover:bg-red-500/10 text-gray-500 hover:text-red-400 transition-all hover:rotate-90 duration-300"
                  >
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Terminal Panel */}
      {activeTab === "terminal" && (
        <div
          className="glass-panel rounded-3xl p-6 space-y-4"
          style={{ animation: "slide-up 0.4s ease-out" }}
        >
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-purple-500 animate-pulse" />
              Terminal Style
              <span className="text-xs text-gray-500 font-normal bg-white/5 px-2 py-0.5 rounded-full">
                {terminalStyles.length}
              </span>
            </h3>
            <div className="relative">
              <svg
                className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
              <input
                value={terminalSearch}
                onChange={(e) => setTerminalSearch(e.target.value)}
                placeholder="Search styles..."
                className="pl-10 pr-4 py-2 bg-black/40 border border-white/10 rounded-xl text-sm text-gray-200 focus:outline-none focus:border-purple-500/50 w-48 placeholder:text-gray-600"
              />
            </div>
          </div>
          <div className="max-h-72 overflow-y-auto custom-scrollbar space-y-4 pr-2">
            {Object.entries(groupedTerminals).map(
              ([category, terminals], catIdx) => (
                <div
                  key={category}
                  style={{
                    animation: `slide-up 0.3s ease-out ${catIdx * 0.1}s both`,
                  }}
                >
                  <h4 className="text-xs text-gray-500 uppercase tracking-wider mb-3 font-bold flex items-center gap-2">
                    <span className="w-1 h-1 rounded-full bg-purple-400" />
                    {category}
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                    {terminals.map((t, idx) => (
                      <button
                        key={t.id}
                        onClick={() => {
                          set({ terminalStyle: t.id });
                          setActiveTab(null);
                        }}
                        className={`relative px-4 py-3 rounded-xl text-xs font-medium transition-all duration-300 text-left overflow-hidden group ${terminalStyle === t.id ? "bg-gradient-to-r from-pink-600/90 to-purple-600/90 text-white shadow-lg shadow-purple-500/25 ring-1 ring-white/20" : "bg-white/[0.04] text-gray-400 hover:bg-white/[0.08] hover:text-white hover:translate-x-1"}`}
                        style={{
                          animation: `scale-in 0.2s ease-out ${idx * 0.03}s both`,
                        }}
                      >
                        <span className="relative z-10">{t.name}</span>
                        {terminalStyle === t.id && (
                          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              ),
            )}
          </div>
        </div>
      )}

      {/* Settings Panel */}
      {activeTab === "settings" && (
        <div
          className="glass-panel rounded-3xl p-6 space-y-6"
          style={{ animation: "slide-up 0.4s ease-out" }}
        >
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="space-y-3">
              <label className="text-xs text-gray-500 uppercase tracking-wider font-bold block">
                Quality
              </label>
              <div className="flex gap-1 p-1 bg-black/40 rounded-xl">
                {(["1x", "2x", "3x", "4k"] as ExportQuality[]).map((q) => (
                  <button
                    key={q}
                    onClick={() => set({ exportQuality: q })}
                    className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all duration-300 ${exportQuality === q ? "bg-white/10 text-white shadow-lg" : "text-gray-500 hover:text-gray-300"}`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-3">
              <label className="text-xs text-gray-500 uppercase tracking-wider font-bold block">
                Format
              </label>
              <div className="flex gap-1 p-1 bg-black/40 rounded-xl">
                {(["png", "jpg", "svg", "webp"] as ExportFormat[]).map((f) => (
                  <button
                    key={f}
                    onClick={() => set({ exportFormat: f })}
                    className={`flex-1 py-2 rounded-lg text-xs font-bold uppercase transition-all duration-300 ${exportFormat === f ? "bg-white/10 text-white shadow-lg" : "text-gray-500 hover:text-gray-300"}`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-3">
              <label className="text-xs text-gray-500 uppercase tracking-wider font-bold block">
                Aspect Ratio
              </label>
              <select
                value={aspectRatio}
                onChange={(e) =>
                  set({ aspectRatio: e.target.value as AspectRatio })
                }
                className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-gray-200 focus:outline-none focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/20 transition-all"
              >
                {["auto", "16:9", "4:3", "1:1", "9:16", "21:9"].map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-3">
              <label className="text-xs text-gray-500 uppercase tracking-wider font-bold block">
                Padding
              </label>
              <div className="flex gap-1 p-1 bg-black/40 rounded-xl">
                {(
                  ["compact", "normal", "spacious", "ultra"] as PaddingSize[]
                ).map((p) => (
                  <button
                    key={p}
                    onClick={() => set({ padding: p })}
                    className={`flex-1 py-2 rounded-lg text-xs font-bold capitalize transition-all duration-300 ${padding === p ? "bg-white/10 text-white shadow-lg" : "text-gray-500 hover:text-gray-300"}`}
                  >
                    {p[0]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-4 border-t border-white/[0.06]">
            {[
              {
                key: "showLineNumbers",
                label: "Line Numbers",
                val: showLineNumbers,
              },
              { key: "showWatermark", label: "Watermark", val: showWatermark },
              {
                key: "showWindowTitle",
                label: "Window Title",
                val: showWindowTitle,
              },
            ].map(({ key, label, val }) => (
              <label
                key={key}
                className="flex items-center gap-3 cursor-pointer group"
                onClick={() => set({ [key]: !val } as any)}
              >
                <div
                  className={`relative w-11 h-6 rounded-full transition-all duration-300 ${val ? "bg-indigo-500" : "bg-white/10"}`}
                >
                  <div
                    className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow-lg transition-all duration-300 ${val ? "translate-x-6" : "translate-x-1"}`}
                  />
                </div>
                <span
                  className={`text-sm transition-colors ${val ? "text-white" : "text-gray-400 group-hover:text-gray-200"}`}
                >
                  {label}
                </span>
              </label>
            ))}
          </div>

          {showWatermark && (
            <div
              className="relative"
              style={{ animation: "slide-up 0.3s ease-out" }}
            >
              <input
                value={watermarkText}
                onChange={(e) => set({ watermarkText: e.target.value })}
                placeholder="Enter watermark text..."
                className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-gray-200 focus:outline-none focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/20 placeholder:text-gray-600 transition-all"
              />
            </div>
          )}
        </div>
      )}

      {/* Preview Container */}
      <div className="relative group">
        <div className="absolute -inset-1 rounded-[2rem] bg-gradient-to-r from-pink-600 via-purple-600 to-indigo-600 opacity-30 group-hover:opacity-60 blur-xl transition-all duration-700 group-hover:blur-2xl" />
        <div className="absolute -inset-0.5 rounded-[2rem] bg-gradient-to-r from-pink-500/20 via-purple-500/20 to-indigo-500/20" />
        <div
          ref={containerRef}
          className={`relative overflow-hidden ${currentStyle.windowRadius} shadow-2xl ${aspectRatios[aspectRatio]} ${currentStyle.crt ? "crt" : ""} preview-glow`}
          style={getWrapperStyle()}
        >
          {backgroundMode === "anime" && (bg || selectedAnime) && (
            <div className="absolute inset-0 z-0 bg-black/40 backdrop-blur-[2px]" />
          )}
          {backgroundMode === "blur" && (
            <div className="absolute inset-0 z-0 bg-black/20 backdrop-blur-[20px] saturate-150" />
          )}
          {backgroundMode === "mesh" && (
            <>
              <div
                className="absolute z-0 pointer-events-none animate-[float_8s_ease-in-out_infinite]"
                style={{
                  width: 300,
                  height: 300,
                  borderRadius: "50%",
                  background:
                    "radial-gradient(circle, rgba(236,72,153,0.4) 0%, transparent 70%)",
                  filter: "blur(40px)",
                  top: "-10%",
                  left: "-10%",
                }}
              />
              <div
                className="absolute z-0 pointer-events-none animate-[float_10s_ease-in-out_infinite_reverse]"
                style={{
                  width: 350,
                  height: 350,
                  borderRadius: "50%",
                  background:
                    "radial-gradient(circle, rgba(99,102,241,0.4) 0%, transparent 70%)",
                  filter: "blur(40px)",
                  bottom: "-15%",
                  right: "-10%",
                }}
              />
              <div
                className="absolute z-0 pointer-events-none animate-[float_12s_ease-in-out_infinite]"
                style={{
                  width: 250,
                  height: 250,
                  borderRadius: "50%",
                  background:
                    "radial-gradient(circle, rgba(0,200,255,0.3) 0%, transparent 70%)",
                  filter: "blur(30px)",
                  top: "40%",
                  right: "20%",
                }}
              />
            </>
          )}

          <div className={`relative z-10 ${currentStyle.header}`}>
            {renderTerminalHeader(currentStyle)}
          </div>
          <div
            className={`relative z-10 ${currentStyle.contentBg} ${paddingSizes[padding]}`}
            style={{ background: "transparent" }}
          >
            <div
              className={`font-mono leading-relaxed ${currentStyle.matrix ? "matrix-text text-green-400" : currentStyle.amber ? "text-[#ffb000]" : "text-gray-100"}`}
              style={{ fontSize: `${fontSize}px`, fontFamily }}
            >
              {renderCodeContent()}
            </div>
          </div>

          {showWatermark && (
            <div className="absolute bottom-4 right-6 z-20 text-xs text-white/40 font-medium tracking-widest uppercase">
              {watermarkText}
            </div>
          )}
          {currentStyle.neon && (
            <div className="absolute bottom-0 left-0 right-0 z-20 h-1 bg-gradient-to-r from-[#ff003c] via-[#00ff9f] to-[#00f0ff] animate-[glow_3s_ease-in-out_infinite]" />
          )}
        </div>

        {isGenerating && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/20 backdrop-blur-sm rounded-[2rem] z-30">
            <div className="flex items-center gap-3 px-6 py-3 rounded-full bg-black/60 border border-white/10">
              <div
                className="w-2 h-2 rounded-full bg-pink-500 animate-bounce"
                style={{ animationDelay: "0ms" }}
              />
              <div
                className="w-2 h-2 rounded-full bg-purple-500 animate-bounce"
                style={{ animationDelay: "150ms" }}
              />
              <div
                className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce"
                style={{ animationDelay: "300ms" }}
              />
              <span className="text-sm text-white font-medium ml-2">
                Rendering...
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Generated Preview */}
      {previewDataUrl && (
        <div
          className="glass-panel rounded-3xl p-5 space-y-4"
          style={{ animation: "slide-up 0.4s ease-out" }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-sm font-medium text-gray-300">
                Generated Preview
              </span>
            </div>
            <div className="flex gap-2">
              <span className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-gray-400 font-medium">
                {exportQuality}
              </span>
              <span className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs text-gray-400 font-medium uppercase">
                {exportFormat}
              </span>
            </div>
          </div>
          <div className="relative rounded-2xl overflow-hidden bg-black/40 border border-white/[0.06] group">
            <img
              src={previewDataUrl}
              alt="Preview"
              className="w-full h-auto max-h-56 object-contain transition-transform duration-500 group-hover:scale-[1.02]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          </div>
        </div>
      )}

      {/* Export Button */}
      <button
        onClick={exportImage}
        disabled={isExporting}
        className="gradient-btn w-full relative overflow-hidden px-8 py-5 rounded-2xl font-bold text-white shadow-2xl shadow-purple-500/25 active:scale-[0.98] transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed group"
      >
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMSIgY3k9IjEiIHI9IjEiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC4xKSIvPjwvc3ZnPg==')] opacity-30" />
        <span className="relative flex items-center justify-center gap-3 text-base">
          {isExporting ? (
            <>
              <svg
                className="w-6 h-6 animate-spin"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              <span>Processing Export...</span>
            </>
          ) : (
            <>
              <svg
                className="w-6 h-6 group-hover:translate-y-[-2px] transition-transform"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                />
              </svg>
              <span>Export {exportFormat.toUpperCase()}</span>
              <span className="opacity-60">·</span>
              <span className="opacity-80 text-sm">{exportQuality}</span>
            </>
          )}
        </span>
      </button>
    </div>
  );
}

// ── Komponen CopyCodeMenu ──
function CopyCodeMenu({
  onCopy,
  onCopyClean,
  status,
}: {
  onCopy: () => void;
  onCopyClean: () => void;
  status: "idle" | "copied" | "copied-clean";
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Tutup dropdown setelah copy
  useEffect(() => {
    if (status !== "idle") setOpen(false);
  }, [status]);

  const isCopied = status === "copied";
  const isCopiedClean = status === "copied-clean";

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button
        onClick={() => setOpen(!open)}
        className="glass-panel px-4 py-2.5 rounded-xl text-sm transition-all duration-300 hover:scale-105 flex items-center gap-2 group"
        style={{
          color: isCopied || isCopiedClean ? "#4ade80" : "rgb(209 213 219)",
        }}
      >
        {isCopied || isCopiedClean ? (
          <>
            <svg
              className="w-4 h-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
            {isCopiedClean ? "Copied (clean)!" : "Copied!"}
          </>
        ) : (
          <>
            <svg
              className="w-4 h-4 group-hover:rotate-12 transition-transform"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
              />
            </svg>
            Copy Code
            <svg
              style={{ width: 12, height: 12, opacity: 0.5, marginLeft: 2 }}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 9l6 6 6-6"
              />
            </svg>
          </>
        )}
      </button>

      {open && (
        <div className="copy-dropdown">
          {/* Copy with comments */}
          <button className="copy-dropdown-item" onClick={onCopy}>
            <div
              className="copy-dropdown-icon"
              style={{ background: "rgba(99,102,241,0.15)" }}
            >
              <svg
                width="14"
                height="14"
                fill="none"
                viewBox="0 0 24 24"
                stroke="#818cf8"
                strokeWidth="2"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
            </div>
            <div>
              <div
                style={{
                  fontSize: 13,
                  color: "rgba(255,255,255,0.8)",
                  fontWeight: 500,
                }}
              >
                Copy with comments
              </div>
              <div
                style={{
                  fontSize: 11,
                  color: "rgba(255,255,255,0.3)",
                  marginTop: 1,
                }}
              >
                Salin kode lengkap
              </div>
            </div>
          </button>

          {/* Copy without comments */}
          <button className="copy-dropdown-item" onClick={onCopyClean}>
            <div
              className="copy-dropdown-icon"
              style={{ background: "rgba(236,72,153,0.15)" }}
            >
              <svg
                width="14"
                height="14"
                fill="none"
                viewBox="0 0 24 24"
                stroke="#f472b6"
                strokeWidth="2"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"
                />
              </svg>
            </div>
            <div>
              <div
                style={{
                  fontSize: 13,
                  color: "rgba(255,255,255,0.8)",
                  fontWeight: 500,
                }}
              >
                Copy no comments
              </div>
              <div
                style={{
                  fontSize: 11,
                  color: "rgba(255,255,255,0.3)",
                  marginTop: 1,
                }}
              >
                Strip // /* */ # dst.
              </div>
            </div>
          </button>
        </div>
      )}
    </div>
  );
}
