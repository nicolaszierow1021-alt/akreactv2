"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  Plus,
  Pencil,
  Trash2,
  Star,
  LogOut,
  Loader2,
  Search,
  AppWindow,
  ExternalLink,
  Rocket,
  Layers,
  Gamepad2,
  LayoutGrid,
  List,
  RefreshCw,
  Eye,
  EyeOff,
  X,
  Check,
  Clock,
  ShieldCheck,
  ArrowUpDown,
  AlertTriangle,
} from "lucide-react";

interface AppItem {
  id: string;
  title: string;
  publisher: string;
  category: string;
  version: string;
  rating: number;
  iconUrl: string;
  featured: boolean;
  updatedAt: string;
}

type CategoryFilter = "all" | "Juegos" | "Aplicaciones" | "featured";
type SortOption = "recent" | "rating" | "title";
type ViewMode = "grid" | "list";

function formatRelativeDate(dateStr?: string): string {
  if (!dateStr) return "Sin fecha";
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "Sin fecha";
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "Ahora";
  if (diffMins < 60) return `Hace ${diffMins}m`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `Hace ${diffHours}h`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return "Ayer";
  if (diffDays < 7) return `Hace ${diffDays}d`;
  return date.toLocaleDateString("es-ES", { day: "2-digit", month: "short" });
}

export default function AdminPage() {
  const [token, setToken] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  const [apps, setApps] = useState<AppItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const [sortBy, setSortBy] = useState<SortOption>("recent");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");

  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteAllModal, setShowDeleteAllModal] = useState(false);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [deletingAll, setDeletingAll] = useState(false);
  const [deleteAllError, setDeleteAllError] = useState("");
  const [deploying, setDeploying] = useState(false);
  const [deploySuccess, setDeploySuccess] = useState<boolean | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem("admin_token");
    if (saved) setToken(saved);
  }, []);

  useEffect(() => {
    if (token) fetchApps();
  }, [token]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginLoading(true);
    setLoginError("");

    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();

      if (data.success) {
        localStorage.setItem("admin_token", data.token);
        setToken(data.token);
      } else {
        setLoginError(data.error || "Contraseña incorrecta");
      }
    } catch {
      setLoginError("Error de conexión con el servidor");
    }

    setLoginLoading(false);
  }

  function handleLogout() {
    localStorage.removeItem("admin_token");
    setToken(null);
    setApps([]);
    setPassword("");
  }

  async function fetchApps() {
    setLoading(true);
    try {
      const res = await fetch("/api/apps");
      const data = await res.json();
      setApps(Array.isArray(data) ? data : []);
    } catch {
      console.error("Error fetching apps");
    }
    setLoading(false);
  }

  async function handleDelete(id: string) {
    setDeleting(true);
    try {
      const res = await fetch(`/api/apps/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setApps((prev) => prev.filter((a) => a.id !== id));
        setDeleteId(null);
      }
    } catch {
      console.error("Error deleting app");
    }
    setDeleting(false);
  }

  async function handleDeleteAll() {
    if (!confirmDeleteAll) return;
    setDeletingAll(true);
    setDeleteAllError("");
    try {
      const res = await fetch("/api/apps", {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "No se pudo vaciar el catálogo");
      }
      setApps([]);
      setShowDeleteAllModal(false);
      setConfirmDeleteAll(false);
    } catch (err: any) {
      setDeleteAllError(err.message || "Error al eliminar todo");
    }
    setDeletingAll(false);
  }

  async function handleDeploy() {
    setDeploying(true);
    setDeploySuccess(null);
    try {
      const res = await fetch("/api/deploy", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setDeploySuccess(true);
      } else {
        setDeploySuccess(false);
      }
    } catch {
      setDeploySuccess(false);
    }
    setDeploying(false);
    setTimeout(() => setDeploySuccess(null), 3500);
  }

  const stats = useMemo(() => {
    const total = apps.length;
    const games = apps.filter((a) => a.category === "Juegos").length;
    const utilities = apps.filter((a) => a.category !== "Juegos").length;
    const featured = apps.filter((a) => a.featured).length;
    return { total, games, utilities, featured };
  }, [apps]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = apps.filter((app) => {
      const matchesFilter =
        categoryFilter === "all"
          ? true
          : categoryFilter === "featured"
            ? Boolean(app.featured)
            : categoryFilter === "Juegos"
              ? app.category === "Juegos"
              : app.category !== "Juegos";

      if (!matchesFilter) return false;
      if (!q) return true;

      return (
        app.title.toLowerCase().includes(q) ||
        app.publisher.toLowerCase().includes(q) ||
        app.category.toLowerCase().includes(q) ||
        app.id.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "rating") return (b.rating || 0) - (a.rating || 0);
      if (sortBy === "title") return a.title.localeCompare(b.title);
      const dateA = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
      const dateB = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
      return dateB - dateA;
    });
  }, [apps, search, categoryFilter, sortBy]);

  const recentApps = useMemo(() => {
    return [...apps]
      .sort((a, b) => {
        const dateA = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
        const dateB = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
        return dateB - dateA;
      })
      .slice(0, 6);
  }, [apps]);

  const appToDelete = useMemo(
    () => apps.find((a) => a.id === deleteId),
    [apps, deleteId]
  );

  // ─── LOGIN SCREEN ─────────────────────────────
  if (!token) {
    return (
      <div className="min-h-screen bg-[#050914] flex items-center justify-center p-4 selection:bg-red-500/30 relative overflow-hidden">
        {/* Ambient Brand Glow */}
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          <div className="absolute -top-40 -left-40 w-96 h-96 bg-red-600/15 rounded-full blur-3xl" />
          <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-violet-600/15 rounded-full blur-3xl" />
        </div>

        <div className="w-full max-w-md relative z-10 animate-in fade-in zoom-in-95 duration-500">
          <div className="text-center mb-8">
            <div className="w-20 h-20 mx-auto mb-5 rounded-3xl p-1 bg-gradient-to-br from-red-600/30 to-violet-600/30 border border-white/10 shadow-[0_0_40px_rgba(220,38,38,0.2)] flex items-center justify-center">
              <img
                src="/logo.png"
                alt="ZiroApk"
                className="w-full h-full object-contain rounded-2xl"
              />
            </div>
            <div className="inline-flex items-center gap-2 mb-2">
              <span className="text-3xl font-black tracking-tight bg-gradient-to-r from-red-500 to-violet-500 bg-clip-text text-transparent">
                ZiroApk
              </span>
              <span className="text-[11px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-white/10 text-slate-300 border border-white/10">
                Admin
              </span>
            </div>
            <p className="text-sm text-slate-400">
              Ingresa tu clave de acceso para gestionar el catálogo
            </p>
          </div>

          <form
            onSubmit={handleLogin}
            className="bg-[#0a0f1c]/90 backdrop-blur-xl rounded-3xl p-7 sm:p-8 border border-white/10 shadow-2xl space-y-6 relative overflow-hidden"
          >
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-600 via-rose-500 to-violet-600" />

            <div>
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-400 mb-2.5 uppercase tracking-wider">
                <ShieldCheck className="w-4 h-4 text-red-500" />
                Clave de administrador
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl pl-4 pr-12 py-3.5 text-base text-white font-mono focus:outline-none focus:ring-2 focus:ring-red-500/40 focus:border-red-500/60 transition-all placeholder:text-slate-600"
                  placeholder="••••••••"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
                  aria-label={showPassword ? "Ocultar clave" : "Mostrar clave"}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {loginError && (
              <div className="text-red-400 text-xs font-medium text-center bg-red-500/10 border border-red-500/20 px-4 py-3 rounded-xl">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={loginLoading || !password}
              className="w-full bg-gradient-to-r from-red-600 to-violet-600 hover:from-red-500 hover:to-violet-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3.5 rounded-xl text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-red-600/20 hover:shadow-red-600/35 cursor-pointer"
            >
              {loginLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Verificando...
                </>
              ) : (
                "Entrar al Panel"
              )}
            </button>
          </form>

          <div className="text-center mt-6">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-300 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Volver a ZiroApk
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ─── ADMIN DASHBOARD ──────────────────────────
  return (
    <div className="min-h-screen bg-[#050914] text-slate-200 selection:bg-red-500/30 font-sans pb-20 relative">
      {/* Subtle Ambient Glow */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-96 overflow-hidden">
        <div className="absolute -top-32 left-1/4 w-96 h-96 bg-red-600/8 rounded-full blur-3xl" />
        <div className="absolute -top-32 right-1/4 w-96 h-96 bg-violet-600/8 rounded-full blur-3xl" />
      </div>

      {/* Header */}
      <header className="sticky top-0 z-50 bg-[#0a0f1c]/80 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/logo.png"
              alt="ZiroApk"
              className="w-9 h-9 rounded-xl object-contain shrink-0 shadow-md"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-black text-lg tracking-tight bg-gradient-to-r from-red-500 to-violet-500 bg-clip-text text-transparent">
                  ZiroApk
                </span>
                <span className="text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full bg-white/10 text-slate-300 border border-white/10">
                  Admin
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                {stats.total} aplicaciones en catálogo
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={fetchApps}
              disabled={loading}
              className="p-2.5 text-slate-400 hover:text-white hover:bg-white/5 rounded-xl transition-all border border-transparent hover:border-white/10 cursor-pointer disabled:opacity-50"
              title="Actualizar lista"
            >
              <RefreshCw
                className={`w-4 h-4 ${loading ? "animate-spin text-red-400" : ""}`}
              />
            </button>

            <Link
              href="/"
              target="_blank"
              className="px-3 py-2 text-slate-300 hover:text-white hover:bg-white/5 rounded-xl transition-all text-xs font-semibold flex items-center gap-1.5 border border-white/10"
              title="Abrir sitio público"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Ver Web</span>
            </Link>

            <button
              onClick={handleDeploy}
              disabled={deploying}
              className={`${
                deploySuccess === true
                  ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-400"
                  : deploySuccess === false
                    ? "bg-red-500/15 border-red-500/30 text-red-400"
                    : "bg-white/5 border-white/10 hover:bg-white/10 text-slate-200"
              } border px-3.5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50`}
              title="Lanzar deploy en Cloudflare"
            >
              {deploying ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : deploySuccess === true ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Rocket className="w-3.5 h-3.5 text-sky-400" />
              )}
              <span className="hidden sm:inline">
                {deploySuccess === true
                  ? "Desplegado"
                  : deploySuccess === false
                    ? "Error"
                    : "Desplegar"}
              </span>
            </button>

            <Link
              href="/ziropanel/new"
              className="bg-gradient-to-r from-red-600 to-violet-600 hover:from-red-500 hover:to-violet-500 text-white px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-lg shadow-red-600/20"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span className="hidden sm:inline">Nueva App</span>
            </Link>

            <button
              onClick={handleLogout}
              className="p-2.5 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all cursor-pointer"
              title="Cerrar sesión"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 py-7 relative z-10">
        {/* KPI Analytics Cards (clickable quick filters) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
          <button
            type="button"
            onClick={() => setCategoryFilter("all")}
            className={`text-left bg-[#0a0f1c]/90 border rounded-2xl p-5 transition-all cursor-pointer relative overflow-hidden group ${
              categoryFilter === "all"
                ? "border-red-500/50 ring-1 ring-red-500/30"
                : "border-white/5 hover:border-white/15"
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Total Catálogo
              </span>
              <div className="w-9 h-9 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400">
                <Layers className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-white">{stats.total}</span>
              <span className="text-xs text-slate-500">registros</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              setCategoryFilter(categoryFilter === "Juegos" ? "all" : "Juegos")
            }
            className={`text-left bg-[#0a0f1c]/90 border rounded-2xl p-5 transition-all cursor-pointer relative overflow-hidden group ${
              categoryFilter === "Juegos"
                ? "border-emerald-500/50 ring-1 ring-emerald-500/30"
                : "border-white/5 hover:border-white/15"
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Juegos
              </span>
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                <Gamepad2 className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-white">{stats.games}</span>
              <span className="text-xs text-slate-500">
                {stats.total ? Math.round((stats.games / stats.total) * 100) : 0}%
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              setCategoryFilter(
                categoryFilter === "Aplicaciones" ? "all" : "Aplicaciones"
              )
            }
            className={`text-left bg-[#0a0f1c]/90 border rounded-2xl p-5 transition-all cursor-pointer relative overflow-hidden group ${
              categoryFilter === "Aplicaciones"
                ? "border-violet-500/50 ring-1 ring-violet-500/30"
                : "border-white/5 hover:border-white/15"
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Aplicaciones
              </span>
              <div className="w-9 h-9 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-400">
                <LayoutGrid className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-white">
                {stats.utilities}
              </span>
              <span className="text-xs text-slate-500">
                {stats.total
                  ? Math.round((stats.utilities / stats.total) * 100)
                  : 0}
                %
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              setCategoryFilter(categoryFilter === "featured" ? "all" : "featured")
            }
            className={`text-left bg-[#0a0f1c]/90 border rounded-2xl p-5 transition-all cursor-pointer relative overflow-hidden group ${
              categoryFilter === "featured"
                ? "border-amber-500/50 ring-1 ring-amber-500/30"
                : "border-white/5 hover:border-white/15"
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Destacados
              </span>
              <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                <Star className="w-4 h-4 fill-current" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-white">
                {stats.featured}
              </span>
              <span className="text-xs text-slate-500">en portada</span>
            </div>
          </button>
        </div>

        <div className="flex flex-col xl:flex-row gap-7">
          {/* Main Catalog Section */}
          <div className="flex-1 min-w-0">
            {/* Toolbar: Search + Filters + Sort + View Mode */}
            <div className="bg-[#0a0f1c]/90 border border-white/10 rounded-2xl p-4 mb-6 space-y-3.5">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1 group">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-red-400 transition-colors" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Buscar por nombre, desarrollador, categoría o slug..."
                    className="w-full bg-black/40 border border-white/10 rounded-xl pl-10 pr-9 py-2.5 text-sm text-white focus:outline-none focus:border-red-500/50 focus:ring-1 focus:ring-red-500/40 transition-all placeholder:text-slate-500"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white rounded-lg cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex items-center gap-1.5 bg-black/40 border border-white/10 rounded-xl px-3 py-2">
                    <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as SortOption)}
                      className="bg-transparent text-xs font-semibold text-slate-200 focus:outline-none cursor-pointer"
                    >
                      <option value="recent" className="bg-[#0a0f1c]">
                        Más recientes
                      </option>
                      <option value="rating" className="bg-[#0a0f1c]">
                        Mejor valoradas
                      </option>
                      <option value="title" className="bg-[#0a0f1c]">
                        Nombre (A-Z)
                      </option>
                    </select>
                  </div>

                  <div className="flex items-center bg-black/40 border border-white/10 rounded-xl p-1">
                    <button
                      type="button"
                      onClick={() => setViewMode("grid")}
                      className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                        viewMode === "grid"
                          ? "bg-white/10 text-white"
                          : "text-slate-500 hover:text-slate-300"
                      }`}
                      title="Vista en cuadrícula"
                    >
                      <LayoutGrid className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("list")}
                      className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                        viewMode === "list"
                          ? "bg-white/10 text-white"
                          : "text-slate-500 hover:text-slate-300"
                      }`}
                      title="Vista en lista"
                    >
                      <List className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: "all", label: "Todas", count: stats.total },
                      { id: "Juegos", label: "Juegos", count: stats.games },
                      {
                        id: "Aplicaciones",
                        label: "Aplicaciones",
                        count: stats.utilities,
                      },
                      {
                        id: "featured",
                        label: "Destacados",
                        count: stats.featured,
                      },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setCategoryFilter(tab.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
                        categoryFilter === tab.id
                          ? "bg-gradient-to-r from-red-600/90 to-violet-600/90 text-white shadow-sm"
                          : "bg-white/5 text-slate-400 hover:text-white hover:bg-white/10"
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                          categoryFilter === tab.id
                            ? "bg-black/25 text-white"
                            : "bg-black/30 text-slate-500"
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-500">
                    Mostrando <strong className="text-slate-300">{filtered.length}</strong> de {stats.total}
                  </span>
                  {stats.total > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmDeleteAll(false);
                        setDeleteAllError("");
                        setShowDeleteAllModal(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/25 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Eliminar todo
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Apps Catalog */}
            {loading ? (
              <div className="flex flex-col items-center justify-center py-28 bg-[#0a0f1c]/50 rounded-3xl border border-white/5">
                <Loader2 className="w-9 h-9 text-red-500 animate-spin mb-3" />
                <p className="text-xs font-medium text-slate-400">
                  Cargando catálogo...
                </p>
              </div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-24 bg-[#0a0f1c]/50 rounded-3xl border border-white/5">
                <AppWindow className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                <p className="text-sm font-semibold text-slate-300 mb-1">
                  {search || categoryFilter !== "all"
                    ? "No se encontraron coincidencias"
                    : "El catálogo está vacío"}
                </p>
                <p className="text-xs text-slate-500 mb-5">
                  {search || categoryFilter !== "all"
                    ? "Prueba limpiando los filtros o usando otro término."
                    : "Crea tu primera aplicación para empezar."}
                </p>
                {(search || categoryFilter !== "all") && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setCategoryFilter("all");
                    }}
                    className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition-colors cursor-pointer"
                  >
                    Limpiar filtros
                  </button>
                )}
              </div>
            ) : viewMode === "grid" ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filtered.map((app) => (
                  <div
                    key={app.id}
                    className="bg-[#0a0f1c]/90 border border-white/10 rounded-2xl p-4 flex flex-col hover:border-white/25 transition-all group shadow-lg hover:-translate-y-0.5 duration-200 relative overflow-hidden"
                  >
                    <div className="flex items-start gap-3.5 mb-4">
                      <div className="w-14 h-14 rounded-2xl overflow-hidden shrink-0 bg-black/50 border border-white/10 relative">
                        {app.iconUrl ? (
                          <img
                            src={app.iconUrl}
                            alt={app.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <AppWindow className="w-6 h-6 text-slate-600" />
                          </div>
                        )}
                        {app.featured && (
                          <div
                            className="absolute -top-1 -right-1 w-5 h-5 bg-amber-500 rounded-full flex items-center justify-center shadow"
                            title="Destacado"
                          >
                            <Star className="w-3 h-3 text-white fill-current" />
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 mb-1">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                              app.category === "Juegos"
                                ? "bg-emerald-500/15 text-emerald-400"
                                : "bg-violet-500/15 text-violet-400"
                            }`}
                          >
                            {app.category}
                          </span>
                          <span className="text-[11px] font-mono text-slate-400">
                            v{app.version}
                          </span>
                        </div>
                        <h3 className="text-[15px] font-bold text-white truncate group-hover:text-red-400 transition-colors">
                          {app.title}
                        </h3>
                        <p className="text-xs text-slate-500 truncate">
                          {app.publisher}
                        </p>
                      </div>
                    </div>

                    <div className="mt-auto pt-3 border-t border-white/5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="inline-flex items-center gap-1 bg-black/40 px-2.5 py-1 rounded-lg border border-white/5 text-xs font-semibold text-slate-300">
                          <Star className="w-3.5 h-3.5 text-amber-400 fill-current" />
                          {app.rating}
                        </span>
                        <span className="text-[11px] text-slate-500 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatRelativeDate(app.updatedAt)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <Link
                          href={`/app/${app.id}`}
                          target="_blank"
                          className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-all"
                          title="Ver en la web"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </Link>
                        <Link
                          href={`/ziropanel/edit?id=${app.id}`}
                          className="p-2 text-sky-400/80 hover:text-sky-300 hover:bg-sky-500/15 rounded-lg transition-all"
                          title="Editar"
                        >
                          <Pencil className="w-4 h-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDeleteId(app.id)}
                          className="p-2 text-red-400/80 hover:text-red-300 hover:bg-red-500/15 rounded-lg transition-all cursor-pointer"
                          title="Eliminar"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-[#0a0f1c]/90 border border-white/10 rounded-2xl overflow-hidden">
                <div className="divide-y divide-white/5">
                  {filtered.map((app) => (
                    <div
                      key={app.id}
                      className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-white/[0.03] transition-colors"
                    >
                      <div className="flex items-center gap-3.5 min-w-0 flex-1">
                        <div className="w-11 h-11 rounded-xl overflow-hidden shrink-0 bg-black/50 border border-white/10">
                          {app.iconUrl ? (
                            <img
                              src={app.iconUrl}
                              alt={app.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <AppWindow className="w-5 h-5 text-slate-600" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <h3 className="text-sm font-bold text-white truncate">
                              {app.title}
                            </h3>
                            {app.featured && (
                              <Star className="w-3.5 h-3.5 text-amber-400 fill-current shrink-0" />
                            )}
                          </div>
                          <p className="text-xs text-slate-500 truncate">
                            {app.publisher} • v{app.version}
                          </p>
                        </div>
                      </div>

                      <div className="hidden md:flex items-center gap-3 shrink-0">
                        <span
                          className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg ${
                            app.category === "Juegos"
                              ? "bg-emerald-500/15 text-emerald-400"
                              : "bg-violet-500/15 text-violet-400"
                          }`}
                        >
                          {app.category}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-300 w-12">
                          <Star className="w-3.5 h-3.5 text-amber-400 fill-current" />
                          {app.rating}
                        </span>
                        <span className="text-xs text-slate-500 w-24 text-right">
                          {formatRelativeDate(app.updatedAt)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <Link
                          href={`/app/${app.id}`}
                          target="_blank"
                          className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-all"
                          title="Ver en la web"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </Link>
                        <Link
                          href={`/ziropanel/edit?id=${app.id}`}
                          className="p-2 text-sky-400/80 hover:text-sky-300 hover:bg-sky-500/15 rounded-lg transition-all"
                          title="Editar"
                        >
                          <Pencil className="w-4 h-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDeleteId(app.id)}
                          className="p-2 text-red-400/80 hover:text-red-300 hover:bg-red-500/15 rounded-lg transition-all cursor-pointer"
                          title="Eliminar"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar: Actividad Reciente */}
          <aside className="w-full xl:w-80 shrink-0">
            <div className="bg-[#0a0f1c]/90 rounded-2xl border border-white/10 p-5 shadow-xl sticky top-22">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  Actividad reciente
                </h3>
                <span className="text-[11px] text-slate-500">Últimas 6</span>
              </div>

              <div className="space-y-2.5">
                {recentApps.map((app) => (
                  <div
                    key={`recent-${app.id}`}
                    className="flex items-center gap-3 p-2.5 rounded-xl bg-black/30 border border-white/5 hover:border-white/15 transition-all group"
                  >
                    <div className="w-10 h-10 rounded-xl overflow-hidden shrink-0 bg-black/50 border border-white/5">
                      {app.iconUrl ? (
                        <img
                          src={app.iconUrl}
                          alt={app.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <AppWindow className="w-full h-full p-2.5 text-slate-600" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs font-bold text-slate-200 truncate group-hover:text-red-400 transition-colors">
                        {app.title}
                      </h4>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        v{app.version} • {formatRelativeDate(app.updatedAt)}
                      </p>
                    </div>
                    <Link
                      href={`/ziropanel/edit?id=${app.id}`}
                      className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-slate-400 hover:text-white hover:bg-red-600 transition-all shrink-0"
                      title="Editar"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ))}

                {apps.length === 0 && (
                  <div className="text-center py-8">
                    <p className="text-xs text-slate-500">
                      Sin actividad reciente
                    </p>
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* Delete Confirmation Modal */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-[200] flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-[#0a0f1c] rounded-3xl p-7 max-w-sm w-full shadow-2xl border border-white/10 animate-in zoom-in-95 duration-200 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-600 to-violet-600" />
            <div className="w-12 h-12 bg-red-500/10 rounded-2xl flex items-center justify-center mb-5 border border-red-500/20">
              <Trash2 className="w-6 h-6 text-red-500" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">
              ¿Eliminar aplicación?
            </h3>
            <p className="text-sm text-slate-400 mb-6 leading-relaxed">
              Estás por eliminar{" "}
              <strong className="text-white">
                {appToDelete?.title || deleteId}
              </strong>
              . Esta acción no se puede deshacer.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteId(null)}
                className="flex-1 py-3 rounded-xl text-sm font-semibold bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white transition-all border border-white/10 cursor-pointer disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => handleDelete(deleteId)}
                className="flex-1 py-3 rounded-xl text-sm font-bold bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-600/30 transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {deleting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Eliminando...
                  </>
                ) : (
                  "Eliminar"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete All Confirmation Modal */}
      {showDeleteAllModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[200] flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-[#0a0f1c] rounded-3xl p-7 max-w-md w-full shadow-2xl border border-red-500/30 animate-in zoom-in-95 duration-200 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-red-600" />
            <div className="w-12 h-12 bg-red-500/15 rounded-2xl flex items-center justify-center mb-5 border border-red-500/30">
              <AlertTriangle className="w-6 h-6 text-red-500" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">
              ¿Eliminar todas las apps y juegos?
            </h3>
            <p className="text-sm text-slate-400 mb-5 leading-relaxed">
              Esta acción eliminará permanentemente los{" "}
              <strong className="text-white">{stats.total} registros</strong>{" "}
              (apps y juegos) de la base de datos. No se puede deshacer.
            </p>

            <label className="flex items-start gap-3 p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 mb-5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={confirmDeleteAll}
                onChange={(e) => setConfirmDeleteAll(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-red-500/40 bg-black/50 text-red-600 focus:ring-red-500 cursor-pointer"
              />
              <span className="text-xs font-medium text-red-200 leading-relaxed">
                Confirmo que quiero eliminar permanentemente todas las apps y juegos del catálogo.
              </span>
            </label>

            {deleteAllError && (
              <div className="mb-4 text-xs text-red-300 bg-red-500/15 border border-red-500/30 rounded-xl px-3.5 py-2.5">
                {deleteAllError}
              </div>
            )}

            <div className="flex gap-3">
              <button
                type="button"
                disabled={deletingAll}
                onClick={() => {
                  setShowDeleteAllModal(false);
                  setConfirmDeleteAll(false);
                }}
                className="flex-1 py-3 rounded-xl text-sm font-semibold bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white transition-all border border-white/10 cursor-pointer disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={deletingAll || !confirmDeleteAll}
                onClick={handleDeleteAll}
                className="flex-1 py-3 rounded-xl text-sm font-bold bg-red-600 hover:bg-red-500 disabled:opacity-40 disabled:cursor-not-allowed text-white shadow-lg shadow-red-600/30 transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                {deletingAll ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Eliminando...
                  </>
                ) : (
                  "Eliminar todo"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
