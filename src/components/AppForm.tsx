"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  X,
  Loader2,
  Save,
  Image as ImageIcon,
  Trash2,
  Check,
  Copy,
  Pencil,
  Sparkles,
  Download,
  Star,
  Link2,
  Smartphone,
  Info,
  CheckCircle2,
  Circle,
  Wand2,
} from "lucide-react";

interface DownloadLink {
  name: string;
  description: string;
  size: string;
  url: string;
}

interface AppFormData {
  id: string;
  title: string;
  publisher: string;
  category: string;
  subcategory: string;
  description: string;
  version: string;
  size: string;
  rating: number;
  ageRating: string;
  modType: string;
  modInfo: string[];
  iconUrl: string;
  bannerUrl: string;
  screenshots: string[];
  downloadLinks: DownloadLink[];
  featured: boolean;
  badgeType?: string;
  installationInstructions?: string;
}

interface AppFormProps {
  initialData?: AppFormData;
  isEditing?: boolean;
}

export function AppForm({ initialData, isEditing = false }: AppFormProps) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [showTelegramModal, setShowTelegramModal] = useState(false);
  const [telegramMessage, setTelegramMessage] = useState("");
  const [copiedTelegram, setCopiedTelegram] = useState(false);
  const [screenshotInput, setScreenshotInput] = useState("");
  const [scrapeUrl, setScrapeUrl] = useState("");
  const [scraping, setScraping] = useState(false);
  const [scrapeStatus, setScrapeStatus] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  const gameSubcategories = [
    "Acción",
    "Arcade",
    "Aventura",
    "Carreras",
    "Casual",
    "Deporte",
    "Estrategia",
    "Horror",
    "Juegos de rol",
    "Música",
    "Paid",
    "Puzzle",
    "Simulación",
    "Supervivencia",
    "Terror",
  ];

  const appSubcategories = [
    "Aplicaciones de vídeo",
    "Arte y Diseño",
    "Cómics",
    "Comunicación",
    "Edición",
    "Educación",
    "Empresa",
    "Entretenimiento",
    "Estilo de vida",
    "Fotografía",
    "Herramientas",
    "Mapas y navegación",
    "Música y audio",
    "Películas",
    "Personalización",
    "Productividad",
    "Salud y bienestar",
    "Ser padres",
    "Social",
    "Televisión",
    "Tiempo",
    "Tools",
    "Viajes y guías",
  ];

  const [form, setForm] = useState<AppFormData>(
    initialData || {
      id: "",
      title: "",
      publisher: "",
      category: "Aplicaciones",
      subcategory: "",
      description: "",
      version: "1.0.0",
      size: "",
      rating: 4.5,
      ageRating: "3+",
      modType: "Premium",
      modInfo: [""],
      iconUrl: "",
      bannerUrl: "",
      screenshots: [],
      downloadLinks: [{ name: "APK", description: "Premium", size: "", url: "" }],
      featured: false,
      installationInstructions: "",
    }
  );

  function getToken() {
    return localStorage.getItem("admin_token") || "";
  }

  async function handleScrape() {
    const url = scrapeUrl.trim();
    if (!url) return;
    setScraping(true);
    setScrapeStatus(null);
    try {
      const res = await fetch("/api/scrape", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "No se pudo importar la URL");
      }

      setForm((prev) => ({
        ...prev,
        title: data.title || prev.title,
        id: isEditing ? prev.id : generateSlug(data.title || prev.title),
        publisher: data.publisher || prev.publisher,
        category: data.category || prev.category,
        subcategory: data.subcategory || prev.subcategory,
        description: data.description || prev.description,
        version: data.version || prev.version,
        size: data.size || prev.size,
        rating: data.rating ?? prev.rating,
        modType: data.modType ?? prev.modType,
        badgeType: data.badgeType ?? prev.badgeType,
        iconUrl: data.iconUrl || prev.iconUrl,
        screenshots: Array.isArray(data.screenshots) && data.screenshots.length > 0 ? data.screenshots : prev.screenshots,
        downloadLinks: Array.isArray(data.downloadLinks) && data.downloadLinks.length > 0 ? data.downloadLinks : prev.downloadLinks,
      }));
      setScrapeStatus({ type: "ok", msg: "Datos y enlace directo importados correctamente." });
    } catch (err: any) {
      setScrapeStatus({ type: "err", msg: err.message || "Error al importar" });
    }
    setScraping(false);
  }

  function generateSlug(title: string) {
    return title
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .trim();
  }

  function generateTelegramMessage(data: AppFormData) {
    const isMod = data.badgeType?.toUpperCase() === "MOD";
    const isPremium = data.badgeType?.toUpperCase() === "PREMIUM";

    const finalId = data.id || generateSlug(data.title);
    const appUrl = `https://ziroapk.online/app/${finalId}`;

    const parts = [
      "🔥 𝗡𝗨𝗘𝗩𝗔 𝗔𝗖𝗧𝗨𝗔𝗟𝗜𝗭𝗔𝗖𝗜𝗢́𝗡 🔥\n",
      `📱 𝗔𝗽𝗽: ${data.title}`,
      `🏷️ 𝗖𝗮𝘁𝗲𝗴𝗼𝗿𝗶́𝗮: ${data.subcategory || data.category}`,
      `👑 𝗩𝗲𝗿𝘀𝗶𝗼́𝗻: ${data.version || "1.0.0"}`,
      `📦 𝗣𝗲𝘀𝗼: ${data.size}\n`,
      "✨ 𝗖𝗮𝗿𝗮𝗰𝘁𝗲𝗿𝗶́𝘀𝘁𝗶𝗰𝗮𝘀:",
    ];

    const validFeatures = (data.modInfo || []).filter((f) => f.trim() !== "");
    if (validFeatures.length > 0) {
      validFeatures.forEach((feature) => {
        parts.push(`✅ ${feature.trim()}`);
      });
    } else if (isMod) {
      parts.push("✅ Versión Modificada (MOD)");
    } else if (isPremium) {
      parts.push("✅ Premium Desbloqueado");
    }

    parts.push(`\n━━━━━━━━━━━━━━━━━━`);
    parts.push(`👇 𝗗𝗘𝗦𝗖𝗔𝗥𝗚𝗔 𝗦𝗘𝗚𝗨𝗥𝗔 𝗔𝗤𝗨𝗜́ 👇`);
    parts.push(appUrl);
    parts.push(`━━━━━━━━━━━━━━━━━━`);

    return parts.join("\n");
  }

  function updateField<K extends keyof AppFormData>(
    key: K,
    value: AppFormData[K]
  ) {
    setForm((prev) => {
      const next = { ...prev, [key]: value };

      if (key === "size" && next.downloadLinks && next.downloadLinks.length > 0) {
        const links = [...next.downloadLinks];
        if (links[0].size === "" || links[0].size === prev.size) {
          links[0] = { ...links[0], size: value as string };
          next.downloadLinks = links;
        }
      }

      if (key === "title" && next.downloadLinks && next.downloadLinks.length > 0) {
        const links = [...next.downloadLinks];
        if (
          links[0].name === "" ||
          links[0].name === "APK" ||
          links[0].name === prev.title
        ) {
          links[0] = { ...links[0], name: value as string };
          next.downloadLinks = links;
        }
      }

      return next;
    });
  }

  function addScreenshot() {
    const val = screenshotInput.trim();
    if (!val) return;
    updateField("screenshots", [...form.screenshots, val]);
    setScreenshotInput("");
  }

  function removeScreenshot(index: number) {
    updateField(
      "screenshots",
      form.screenshots.filter((_, i) => i !== index)
    );
  }

  function addModInfo() {
    updateField("modInfo", [...form.modInfo, ""]);
  }

  function updateModInfo(index: number, value: string) {
    const updated = [...form.modInfo];
    updated[index] = value;
    updateField("modInfo", updated);
  }

  function removeModInfo(index: number) {
    updateField(
      "modInfo",
      form.modInfo.filter((_, i) => i !== index)
    );
  }

  function addDownloadLink() {
    updateField("downloadLinks", [
      ...form.downloadLinks,
      { name: "APK", description: "", size: "", url: "" },
    ]);
  }

  function updateDownloadLink(
    index: number,
    key: keyof DownloadLink,
    value: string
  ) {
    const updated = [...form.downloadLinks];
    updated[index] = { ...updated[index], [key]: value };
    updateField("downloadLinks", updated);
  }

  function removeDownloadLink(index: number) {
    updateField(
      "downloadLinks",
      form.downloadLinks.filter((_, i) => i !== index)
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);

    try {
      const payload = {
        ...form,
        modInfo: form.modInfo.filter((m) => m.trim() !== ""),
      };

      if (!isEditing) {
        payload.id = payload.id || generateSlug(payload.title);
      }

      const url = isEditing ? `/api/apps/${form.id}` : "/api/apps";
      const method = isEditing ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Error al guardar");
      }

      router.push("/ziropanel");
    } catch (err: any) {
      setError(err.message);
    }

    setSaving(false);
  }

  const inputClass =
    "w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-red-500/35 focus:border-red-500/60 transition-all placeholder:text-slate-600 disabled:opacity-60 disabled:cursor-not-allowed";
  const selectClass =
    "w-full bg-[#070b16] border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-red-500/35 focus:border-red-500/60 transition-all cursor-pointer";
  const labelClass =
    "block text-[11px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider";

  const hasDownloadLink = form.downloadLinks.some((l) => l.url.trim() !== "");

  return (
    <div className="min-h-screen bg-[#050914] text-slate-200 selection:bg-red-500/30 relative">
      {/* Subtle Ambient Glow */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-96 overflow-hidden">
        <div className="absolute -top-32 left-1/4 w-96 h-96 bg-red-600/8 rounded-full blur-3xl" />
        <div className="absolute -top-32 right-1/4 w-96 h-96 bg-violet-600/8 rounded-full blur-3xl" />
      </div>

      {/* Header */}
      <header className="sticky top-0 z-50 bg-[#0a0f1c]/80 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => router.push("/ziropanel")}
              className="flex items-center gap-2 text-xs font-semibold text-slate-300 hover:text-white transition-colors bg-white/5 hover:bg-white/10 border border-white/10 px-3.5 py-2 rounded-xl cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Volver al Panel</span>
            </button>
            <div className="hidden md:flex items-center gap-2 text-xs text-slate-500 truncate">
              <img
                src="/logo.png"
                alt="ZiroApk"
                className="w-6 h-6 rounded-md object-contain"
              />
              <span className="font-bold text-slate-300">ZiroApk Admin</span>
              <span>/</span>
              <span className="text-slate-400 truncate">
                {isEditing ? form.title || "Editar App" : "Nueva App"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setTelegramMessage(generateTelegramMessage(form));
                setCopiedTelegram(false);
                setShowTelegramModal(true);
              }}
              disabled={!form.title}
              className="bg-[#0088cc]/15 border border-[#0088cc]/35 hover:bg-[#0088cc] text-sky-300 hover:text-white px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" /> Telegram
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={saving || !form.title}
              className="bg-gradient-to-r from-red-600 to-violet-600 hover:from-red-500 hover:to-violet-500 disabled:opacity-40 disabled:cursor-not-allowed text-white px-5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-lg shadow-red-600/20 cursor-pointer"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              {isEditing ? "Guardar Cambios" : "Publicar App"}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-7 pb-24 relative z-10">
        {/* Page Heading + Section Pills */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-7">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 text-[11px] font-bold uppercase tracking-wider mb-2">
              {isEditing ? (
                <>
                  <Pencil className="w-3 h-3" /> Editando ficha
                </>
              ) : (
                <>
                  <Plus className="w-3 h-3" /> Nuevo lanzamiento
                </>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              {isEditing ? form.title || "Editar Aplicación" : "Registrar Aplicación"}
            </h1>
          </div>

          <nav className="flex flex-wrap items-center gap-1.5">
            {[
              { href: "#sec-info", label: "1. Información" },
              { href: "#sec-media", label: "2. Multimedia" },
              { href: "#sec-mod", label: "3. MOD" },
              { href: "#sec-links", label: "4. Descargas" },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-300 hover:text-white transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>

        {error && (
          <div className="mb-6 bg-red-500/10 border border-red-500/30 text-red-300 text-sm px-4 py-3.5 rounded-2xl flex items-center gap-3">
            <X className="w-4 h-4 text-red-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-7 items-start">
          {/* ─── LEFT: FORM SECTIONS ─────────────────── */}
          <form onSubmit={handleSubmit} className="flex-1 min-w-0 w-full space-y-6">
            {/* 0. SCRAPER IMPORT */}
            <section className="bg-gradient-to-r from-red-600/10 via-[#0a0f1c]/95 to-violet-600/10 rounded-2xl p-5 border border-white/15 shadow-xl">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-red-500/20 to-violet-500/20 border border-white/10 flex items-center justify-center text-red-400 shrink-0">
                  <Wand2 className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-white">
                    Importar automáticamente desde URL
                  </h2>
                  <p className="text-xs text-slate-400">
                    Pega un enlace de <span className="text-slate-200 font-medium">androforever.com</span> o <span className="text-slate-200 font-medium">adescargar.net</span> para rellenar todo y obtener el enlace directo
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="url"
                  value={scrapeUrl}
                  onChange={(e) => setScrapeUrl(e.target.value)}
                  placeholder="https://androforever.com/waze-premium-apk/ o https://adescargar.net/kawaii-anime-apk/"
                  className={`${inputClass} flex-1`}
                />
                <button
                  type="button"
                  onClick={handleScrape}
                  disabled={scraping || !scrapeUrl.trim()}
                  className="bg-gradient-to-r from-red-600 to-violet-600 hover:from-red-500 hover:to-violet-500 disabled:opacity-40 disabled:cursor-not-allowed text-white px-5 py-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer shadow-md shadow-red-600/20"
                >
                  {scraping ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Importando...
                    </>
                  ) : (
                    <>
                      <Wand2 className="w-4 h-4" />
                      Importar datos
                    </>
                  )}
                </button>
              </div>

              {scrapeStatus && (
                <p
                  className={`mt-2.5 text-xs font-medium ${
                    scrapeStatus.type === "ok" ? "text-emerald-400" : "text-red-400"
                  }`}
                >
                  {scrapeStatus.msg}
                </p>
              )}
            </section>

            {/* 1. BASIC INFO */}
            <section
              id="sec-info"
              className="bg-[#0a0f1c]/90 rounded-2xl p-5 sm:p-7 border border-white/10 space-y-5 shadow-xl scroll-mt-24"
            >
              <div className="flex items-center gap-3 pb-4 border-b border-white/5">
                <div className="w-9 h-9 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400 shrink-0">
                  <Info className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">
                    Información básica
                  </h2>
                  <p className="text-xs text-slate-500">
                    Datos principales, versión y categorización en el catálogo
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className={labelClass}>Título *</label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => {
                      updateField("title", e.target.value);
                      if (!isEditing) {
                        updateField("id", generateSlug(e.target.value));
                      }
                    }}
                    className={inputClass}
                    placeholder="Ej: YouTube Music Premium"
                    required
                  />
                </div>

                <div>
                  <label className={labelClass}>Slug (URL ID) *</label>
                  <input
                    type="text"
                    value={form.id}
                    onChange={(e) => updateField("id", e.target.value)}
                    className={`${inputClass} font-mono text-xs`}
                    placeholder="youtube-music-premium"
                    disabled={isEditing}
                    required
                  />
                  <p className="text-[11px] text-slate-500 mt-1.5 font-mono truncate">
                    ziroapk.online/app/{form.id || "slug"}
                  </p>
                </div>

                <div>
                  <label className={labelClass}>Desarrollador / Publisher *</label>
                  <input
                    type="text"
                    value={form.publisher}
                    onChange={(e) => updateField("publisher", e.target.value)}
                    className={inputClass}
                    placeholder="Ej: Google LLC"
                    required
                  />
                </div>

                <div>
                  <label className={labelClass}>Categoría</label>
                  <select
                    value={form.category}
                    onChange={(e) => {
                      updateField("category", e.target.value);
                      updateField("subcategory", "");
                    }}
                    className={selectClass}
                  >
                    <option value="Aplicaciones" className="bg-[#0a0f1c]">
                      Aplicaciones
                    </option>
                    <option value="Juegos" className="bg-[#0a0f1c]">
                      Juegos
                    </option>
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Subcategoría</label>
                  <select
                    value={form.subcategory}
                    onChange={(e) => updateField("subcategory", e.target.value)}
                    className={selectClass}
                  >
                    <option value="" className="bg-[#0a0f1c]">
                      Sin subcategoría
                    </option>
                    {(form.category === "Juegos"
                      ? gameSubcategories
                      : appSubcategories
                    ).map((sub) => (
                      <option key={sub} value={sub} className="bg-[#0a0f1c]">
                        {sub}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Versión</label>
                  <input
                    type="text"
                    value={form.version}
                    onChange={(e) => updateField("version", e.target.value)}
                    className={inputClass}
                    placeholder="9.22.53"
                  />
                </div>

                <div>
                  <label className={labelClass}>Tamaño</label>
                  <div className="flex rounded-xl overflow-hidden border border-white/10 focus-within:ring-2 focus-within:ring-red-500/35 focus-within:border-red-500/60 transition-all bg-black/40">
                    <input
                      type="number"
                      step="0.01"
                      value={form.size.replace(/(MB|GB|M|G|\s)/gi, "")}
                      onChange={(e) => {
                        const unit = form.size.toUpperCase().includes("G")
                          ? "GB"
                          : "MB";
                        updateField("size", `${e.target.value} ${unit}`);
                      }}
                      className="w-full bg-transparent px-4 py-3 text-sm text-white focus:outline-none min-w-0 placeholder:text-slate-600"
                      placeholder="48"
                    />
                    <select
                      value={form.size.toUpperCase().includes("G") ? "GB" : "MB"}
                      onChange={(e) => {
                        const num = form.size.replace(/(MB|GB|M|G|\s)/gi, "");
                        updateField("size", `${num} ${e.target.value}`);
                      }}
                      className="bg-[#0c1222] border-l border-white/10 px-3.5 text-xs font-bold text-slate-300 focus:outline-none cursor-pointer"
                    >
                      <option value="MB" className="bg-[#0a0f1c]">
                        MB
                      </option>
                      <option value="GB" className="bg-[#0a0f1c]">
                        GB
                      </option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Calificación (0 - 5)</label>
                  <input
                    type="number"
                    min="0"
                    max="5"
                    step="0.1"
                    value={form.rating}
                    onChange={(e) =>
                      updateField("rating", parseFloat(e.target.value) || 0)
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Clasificación de Edad</label>
                  <select
                    value={form.ageRating}
                    onChange={(e) => updateField("ageRating", e.target.value)}
                    className={selectClass}
                  >
                    {["3+", "7+", "12+", "16+", "18+"].map((age) => (
                      <option key={age} value={age} className="bg-[#0a0f1c]">
                        {age}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Tipo de MOD</label>
                  <input
                    type="text"
                    value={form.modType}
                    onChange={(e) => updateField("modType", e.target.value)}
                    className={inputClass}
                    placeholder="Premium, Dinero ilimitado..."
                  />
                </div>

                <div>
                  <label className={labelClass}>Etiqueta en el Ícono</label>
                  <select
                    value={form.badgeType || ""}
                    onChange={(e) => updateField("badgeType", e.target.value)}
                    className={selectClass}
                  >
                    <option value="" className="bg-[#0a0f1c]">
                      Ninguna
                    </option>
                    <option value="MOD" className="bg-[#0a0f1c]">
                      MOD
                    </option>
                    <option value="PREMIUM" className="bg-[#0a0f1c]">
                      PREMIUM
                    </option>
                  </select>
                </div>

                {/* Featured Toggle Card */}
                <div className="md:col-span-2">
                  <label
                    htmlFor="featured"
                    className={`flex items-center justify-between gap-4 p-4 rounded-xl border transition-all cursor-pointer ${
                      form.featured
                        ? "bg-amber-500/10 border-amber-500/30"
                        : "bg-black/30 border-white/10 hover:border-white/20"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                          form.featured
                            ? "bg-amber-500/20 text-amber-400"
                            : "bg-white/5 text-slate-400"
                        }`}
                      >
                        <Star
                          className={`w-4 h-4 ${form.featured ? "fill-current" : ""}`}
                        />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white">
                          App Destacada en portada
                        </p>
                        <p className="text-xs text-slate-400">
                          Aparecerá en el carrusel principal de ZiroApk
                        </p>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      id="featured"
                      checked={form.featured}
                      onChange={(e) => updateField("featured", e.target.checked)}
                      className="sr-only"
                    />
                    <div
                      className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 ${
                        form.featured ? "bg-amber-500" : "bg-white/15"
                      }`}
                    >
                      <div
                        className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                          form.featured ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </div>
                  </label>
                </div>
              </div>

              <div>
                <label className={labelClass}>Descripción</label>
                <textarea
                  value={form.description}
                  onChange={(e) => updateField("description", e.target.value)}
                  rows={5}
                  className={inputClass}
                  placeholder="Describe las funciones, novedades y características de la aplicación..."
                />
              </div>

              <div>
                <label className={labelClass}>
                  Instrucciones de Instalación (Opcional)
                </label>
                <textarea
                  value={form.installationInstructions || ""}
                  onChange={(e) =>
                    updateField("installationInstructions", e.target.value)
                  }
                  rows={3}
                  className={inputClass}
                  placeholder="Ej: 1. Descarga el archivo APK. 2. Permite orígenes desconocidos e instala..."
                />
              </div>
            </section>

            {/* 2. MULTIMEDIA */}
            <section
              id="sec-media"
              className="bg-[#0a0f1c]/90 rounded-2xl p-5 sm:p-7 border border-white/10 space-y-6 shadow-xl scroll-mt-24"
            >
              <div className="flex items-center gap-3 pb-4 border-b border-white/5">
                <div className="w-9 h-9 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400 shrink-0">
                  <ImageIcon className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">Multimedia</h2>
                  <p className="text-xs text-slate-500">
                    Ícono cuadrado, banner horizontal y capturas de pantalla
                  </p>
                </div>
              </div>

              {/* Icon */}
              <div>
                <label className={labelClass}>Ícono de la App</label>
                <div className="flex items-center gap-4">
                  <div className="w-18 h-18 rounded-2xl overflow-hidden bg-black/50 border border-white/10 flex items-center justify-center shrink-0">
                    {form.iconUrl ? (
                      <img
                        src={form.iconUrl}
                        alt="Icon"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="w-7 h-7 text-slate-600" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <input
                      type="text"
                      value={form.iconUrl}
                      onChange={(e) => updateField("iconUrl", e.target.value)}
                      className={inputClass}
                      placeholder="https://ejemplo.com/icono.png"
                    />
                  </div>
                </div>
              </div>

              {/* Banner */}
              <div>
                <label className={labelClass}>
                  Banner (para carrusel de Destacados)
                </label>
                <div className="space-y-3">
                  {form.bannerUrl && (
                    <div className="relative w-full max-w-md aspect-video rounded-2xl overflow-hidden bg-black/50 border border-white/10">
                      <img
                        src={form.bannerUrl}
                        alt="Banner"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => updateField("bannerUrl", "")}
                        className="absolute top-2.5 right-2.5 w-7 h-7 bg-black/70 hover:bg-red-600 text-white rounded-full flex items-center justify-center transition-colors cursor-pointer"
                        title="Quitar banner"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                  <input
                    type="text"
                    value={form.bannerUrl}
                    onChange={(e) => updateField("bannerUrl", e.target.value)}
                    className={inputClass}
                    placeholder="https://ejemplo.com/banner.png"
                  />
                </div>
              </div>

              {/* Screenshots */}
              <div>
                <label className={labelClass}>Capturas de Pantalla</label>
                {form.screenshots.length > 0 && (
                  <div className="flex flex-wrap gap-3 mb-3">
                    {form.screenshots.map((url, i) => (
                      <div
                        key={i}
                        className="relative w-24 h-40 rounded-xl overflow-hidden bg-black/50 border border-white/10 group"
                      >
                        <img
                          src={url}
                          alt={`Screenshot ${i + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removeScreenshot(i)}
                          className="absolute top-1.5 right-1.5 w-6 h-6 bg-black/75 hover:bg-red-600 text-white rounded-full flex items-center justify-center transition-colors cursor-pointer"
                          title="Eliminar captura"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={screenshotInput}
                    onChange={(e) => setScreenshotInput(e.target.value)}
                    placeholder="https://ejemplo.com/captura.png"
                    className={`${inputClass} flex-1`}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addScreenshot();
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={addScreenshot}
                    className="bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> Agregar
                  </button>
                </div>
              </div>
            </section>

            {/* 3. MOD INFO */}
            <section
              id="sec-mod"
              className="bg-[#0a0f1c]/90 rounded-2xl p-5 sm:p-7 border border-white/10 space-y-5 shadow-xl scroll-mt-24"
            >
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/5">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-400 shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-white">
                      Características MOD
                    </h2>
                    <p className="text-xs text-slate-500">
                      Lista de ventajas desbloqueadas que se muestran en la ficha y Telegram
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={addModInfo}
                  className="px-3 py-1.5 rounded-xl bg-violet-500/15 border border-violet-500/25 hover:bg-violet-500/25 text-violet-300 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" /> Añadir
                </button>
              </div>

              <div className="space-y-2.5">
                {form.modInfo.map((item, i) => (
                  <div key={i} className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-lg bg-white/5 text-[11px] font-mono text-slate-400 flex items-center justify-center shrink-0">
                      {i + 1}
                    </span>
                    <input
                      type="text"
                      value={item}
                      onChange={(e) => updateModInfo(i, e.target.value)}
                      className={`${inputClass} flex-1`}
                      placeholder="Ej: Sin anuncios / Funciones Premium desbloqueadas"
                    />
                    <button
                      type="button"
                      onClick={() => removeModInfo(i)}
                      className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-colors cursor-pointer"
                      title="Quitar"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {/* 4. DOWNLOAD LINKS */}
            <section
              id="sec-links"
              className="bg-[#0a0f1c]/90 rounded-2xl p-5 sm:p-7 border border-white/10 space-y-5 shadow-xl scroll-mt-24"
            >
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/5">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                    <Download className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-white">
                      Enlaces de Descarga
                    </h2>
                    <p className="text-xs text-slate-500">
                      Archivos APK, OBB o servidores espejo disponibles
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={addDownloadLink}
                  className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/25 hover:bg-emerald-500/25 text-emerald-300 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" /> Nuevo Enlace
                </button>
              </div>

              <div className="space-y-4">
                {form.downloadLinks.map((link, i) => (
                  <div
                    key={i}
                    className="bg-black/35 border border-white/10 rounded-2xl p-4 sm:p-5 space-y-4 relative hover:border-white/20 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                        <Link2 className="w-3.5 h-3.5" />
                        Servidor #{i + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeDownloadLink(i)}
                        className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors cursor-pointer"
                        title="Eliminar enlace"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className={labelClass}>Nombre</label>
                        <input
                          type="text"
                          value={link.name}
                          onChange={(e) =>
                            updateDownloadLink(i, "name", e.target.value)
                          }
                          className={inputClass}
                          placeholder="APK"
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Descripción</label>
                        <input
                          type="text"
                          value={link.description}
                          onChange={(e) =>
                            updateDownloadLink(i, "description", e.target.value)
                          }
                          className={inputClass}
                          placeholder="Premium, MicroG..."
                        />
                      </div>
                      <div>
                        <label className={labelClass}>Tamaño</label>
                        <div className="flex rounded-xl overflow-hidden border border-white/10 focus-within:ring-2 focus-within:ring-red-500/35 focus-within:border-red-500/60 transition-all bg-black/40">
                          <input
                            type="number"
                            step="0.01"
                            value={link.size.replace(/(MB|GB|M|G|\s)/gi, "")}
                            onChange={(e) => {
                              const unit = link.size.toUpperCase().includes("G")
                                ? "GB"
                                : "MB";
                              updateDownloadLink(
                                i,
                                "size",
                                `${e.target.value} ${unit}`
                              );
                            }}
                            className="w-full bg-transparent px-4 py-3 text-sm text-white focus:outline-none min-w-0 placeholder:text-slate-600"
                            placeholder="120"
                          />
                          <select
                            value={
                              link.size.toUpperCase().includes("G") ? "GB" : "MB"
                            }
                            onChange={(e) => {
                              const num = link.size.replace(
                                /(MB|GB|M|G|\s)/gi,
                                ""
                              );
                              updateDownloadLink(
                                i,
                                "size",
                                `${num} ${e.target.value}`
                              );
                            }}
                            className="bg-[#0c1222] border-l border-white/10 px-3.5 text-xs font-bold text-slate-300 focus:outline-none cursor-pointer"
                          >
                            <option value="MB" className="bg-[#0a0f1c]">
                              MB
                            </option>
                            <option value="GB" className="bg-[#0a0f1c]">
                              GB
                            </option>
                          </select>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className={labelClass}>URL de Descarga</label>
                      <input
                        type="text"
                        value={link.url}
                        onChange={(e) =>
                          updateDownloadLink(i, "url", e.target.value)
                        }
                        className={inputClass}
                        placeholder="https://example.com/download.apk"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </form>

          {/* ─── RIGHT: LIVE PREVIEW & CHECKLIST ─────── */}
          <aside className="w-full lg:w-80 xl:w-96 shrink-0 space-y-5 lg:sticky lg:top-22">
            {/* Live Card Preview */}
            <div className="bg-[#0a0f1c]/90 rounded-2xl border border-white/10 p-5 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                  <Smartphone className="w-3.5 h-3.5 text-red-400" />
                  Vista previa
                </span>
                {form.badgeType && (
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-gradient-to-r from-red-600 to-violet-600 text-white uppercase">
                    {form.badgeType}
                  </span>
                )}
              </div>

              <div className="bg-black/40 border border-white/10 rounded-2xl p-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-16 h-16 rounded-2xl overflow-hidden bg-white/5 border border-white/10 flex items-center justify-center shrink-0 relative">
                    {form.iconUrl ? (
                      <img
                        src={form.iconUrl}
                        alt={form.title || "Preview"}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="w-6 h-6 text-slate-600" />
                    )}
                    {form.featured && (
                      <div className="absolute -top-1 -right-1 w-5 h-5 bg-amber-500 rounded-full flex items-center justify-center shadow">
                        <Star className="w-3 h-3 text-white fill-current" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <span
                      className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-md mb-1 ${
                        form.category === "Juegos"
                          ? "bg-emerald-500/15 text-emerald-400"
                          : "bg-violet-500/15 text-violet-400"
                      }`}
                    >
                      {form.subcategory || form.category}
                    </span>
                    <h3 className="text-sm font-bold text-white truncate">
                      {form.title || "Nombre de la App"}
                    </h3>
                    <p className="text-xs text-slate-500 truncate">
                      {form.publisher || "Desarrollador"}
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-xs text-slate-400">
                  <span className="font-mono">v{form.version || "1.0.0"}</span>
                  <span>{form.size.trim() || "0 MB"}</span>
                  <span className="inline-flex items-center gap-1 text-amber-400 font-semibold">
                    <Star className="w-3 h-3 fill-current" />
                    {form.rating}
                  </span>
                </div>
              </div>
            </div>

            {/* Publication Checklist */}
            <div className="bg-[#0a0f1c]/90 rounded-2xl border border-white/10 p-5 shadow-xl">
              <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3.5">
                Checklist de publicación
              </h3>
              <ul className="space-y-2.5 text-xs">
                {[
                  { label: "Título y desarrollador", done: Boolean(form.title && form.publisher) },
                  { label: "Ícono configurado", done: Boolean(form.iconUrl) },
                  { label: "Descripción añadida", done: Boolean(form.description.trim()) },
                  { label: "Al menos 1 enlace de descarga", done: hasDownloadLink },
                ].map((item) => (
                  <li
                    key={item.label}
                    className={`flex items-center gap-2.5 ${
                      item.done ? "text-emerald-400" : "text-slate-500"
                    }`}
                  >
                    {item.done ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{item.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </main>

      {/* Telegram Modal */}
      {showTelegramModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-[#0a0f1c] rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden border border-white/10 animate-in fade-in zoom-in-95 duration-200 relative">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-sky-500 to-violet-600" />
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 bg-[#0088cc]/15 border border-[#0088cc]/30 rounded-xl flex items-center justify-center">
                  <Copy className="w-5 h-5 text-sky-400" />
                </div>
                <button
                  type="button"
                  onClick={() => setShowTelegramModal(false)}
                  className="p-2 text-slate-400 hover:text-white hover:bg-white/5 rounded-xl transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <h3 className="text-lg font-bold text-white mb-1">
                Mensaje para Telegram
              </h3>
              <p className="text-sm text-slate-400 mb-5">
                Edita el texto antes de copiarlo para tu canal de ZiroApk:
              </p>

              <div className="relative">
                <textarea
                  value={telegramMessage}
                  onChange={(e) => setTelegramMessage(e.target.value)}
                  className="w-full h-[260px] bg-black/40 border border-white/10 rounded-2xl p-4 text-[13px] font-mono text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500/40 focus:border-sky-500/60 resize-none transition-all"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 mt-5">
                <button
                  type="button"
                  onClick={() => setShowTelegramModal(false)}
                  className="px-4 py-3 rounded-xl text-sm font-semibold text-slate-300 bg-white/5 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(telegramMessage);
                      setCopiedTelegram(true);
                      setTimeout(() => {
                        setShowTelegramModal(false);
                        setCopiedTelegram(false);
                      }, 1200);
                    } catch (err) {
                      console.error(err);
                      alert("Error al copiar al portapapeles.");
                    }
                  }}
                  className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold text-white transition-all shadow-lg cursor-pointer ${
                    copiedTelegram
                      ? "bg-emerald-600 shadow-emerald-600/20"
                      : "bg-[#0088cc] hover:bg-[#0077b3] shadow-[#0088cc]/20"
                  }`}
                >
                  {copiedTelegram ? (
                    <>
                      <Check className="w-4 h-4" /> ¡Copiado!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" /> Copiar Mensaje
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
