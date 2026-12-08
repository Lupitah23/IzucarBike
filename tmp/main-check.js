import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { Activity, ArrowDownToLine, ArrowRight, Bike, CalendarDays, ChartNoAxesCombined, Check, ChevronDown, ClipboardList, Clock3, Download, ExternalLink, FileText, Flag, HeartPulse, LayoutDashboard, LogOut, Menu, MoreHorizontal, Plus, Radio, Search, Settings, ShieldCheck, TicketCheck, Users, Wifi, WifiOff, X } from "lucide-react";
import "./style.css";
import "./print.css";
const openOfflineDB = () => new Promise((resolve, reject) => {
  const r = indexedDB.open("cicloregistro-offline", 1);
  r.onupgradeneeded = () => {
    const db = r.result;
    if (!db.objectStoreNames.contains("authorized")) db.createObjectStore("authorized", { keyPath: "key" });
  };
  r.onsuccess = () => resolve(r.result);
  r.onerror = () => reject(r.error);
}), saveOffline = async (values) => {
  const db = await openOfflineDB();
  const tx = db.transaction("authorized", "readwrite");
  for (const [key, value] of Object.entries(values)) tx.objectStore("authorized").put({ key, value, updatedAt: (/* @__PURE__ */ new Date()).toISOString() });
  return new Promise((resolve, reject) => {
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
};
const api = async (path, options = {}) => {
  const token = localStorage.getItem("cr-token"), r = await fetch("/api" + path, { ...options, headers: { ...options.body ? { "Content-Type": "application/json" } : {}, ...token ? { Authorization: "Bearer " + token } : {}, ...options.headers } });
  if (!r.ok) {
    let e = await r.json().catch(() => ({ error: "Error de conexi\xF3n" }));
    throw Error(e.error || "Error");
  }
  return r.json();
}, money = (n) => new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 }).format(n), shortDate = (s) => new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short" }).format(new Date(s));
function App() {
  const [view, setView] = useState("dashboard"), [logged, setLogged] = useState(!!localStorage.getItem("cr-token")), [user, setUser] = useState(JSON.parse(localStorage.getItem("cr-user") || "null")), [event, setEvent] = useState(null), [cats, setCats] = useState([]), [riders, setRiders] = useState([]), [stats, setStats] = useState(null), [loading, setLoading] = useState(true), [query, setQuery] = useState(""), [filter, setFilter] = useState("Todos"), [modal, setModal] = useState(""), [toast, setToast] = useState(""), [online, setOnline] = useState(navigator.onLine), [installPrompt, setInstallPrompt] = useState(null);
  const notify = (m) => {
    setToast(m);
    setTimeout(() => setToast(""), 3200);
  };
  useEffect(() => {
    api("/event").then((x) => {
      setEvent(x.event);
      setCats(x.categories);
    }).catch(() => {
    });
    const upd = () => setOnline(navigator.onLine);
    window.addEventListener("online", upd);
    window.addEventListener("offline", upd);
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    });
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {
    });
    return () => {
      window.removeEventListener("online", upd);
      window.removeEventListener("offline", upd);
    };
  }, []);
  const refresh = async () => {
    setLoading(true);
    try {
      const [a, b] = await Promise.all([api("/riders"), api("/stats")]);
      setRiders(a.riders);
      setStats(b);
      const ridersOffline = a.riders.map((r) => ({ id: r.id, folio: r.folio, name: r.name, category: r.category, status: r.status, payment: r.payment, bib: r.bib, club: r.club, createdAt: r.createdAt, kit: r.kit }));
      localStorage.setItem("cr-offline-riders", JSON.stringify(ridersOffline));
      localStorage.setItem("cr-offline-stats", JSON.stringify(b));
      const c = await api("/event");
      setCats(c.categories);
      setEvent(c.event);
      localStorage.setItem("cr-offline-event", JSON.stringify(c));
      localStorage.setItem("cr-last-sync", (/* @__PURE__ */ new Date()).toISOString());
      await saveOffline({ riders: ridersOffline, stats: b, event: c });
      return true;
    } catch (e) {
      if (e.message.includes("Inicia sesi\xF3n")) setLogged(false);
      else {
        setRiders(JSON.parse(localStorage.getItem("cr-offline-riders") || "[]"));
        setStats(JSON.parse(localStorage.getItem("cr-offline-stats") || "null"));
        const cached = JSON.parse(localStorage.getItem("cr-offline-event") || "null");
        if (cached) {
          setCats(cached.categories || []);
          setEvent(cached.event);
        }
        notify("Sin conexi\xF3n: mostrando la \xFAltima lista sincronizada");
      }
      return false;
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    if (logged) refresh();
    else setLoading(false);
  }, [logged]);
  useEffect(() => {
    if (online && logged) refresh();
  }, [online]);
  const filtered = useMemo(() => riders.filter((r) => {
    const q = query.toLowerCase();
    return (!q || [r.name, r.folio, r.club || "", r.bib || ""].join(" ").toLowerCase().includes(q)) && (filter === "Todos" || r.status === filter);
  }), [riders, query, filter]);
  const login = async (e) => {
    e.preventDefault();
    let f = new FormData(e.currentTarget);
    try {
      const x = await api("/login", { method: "POST", body: JSON.stringify({ email: f.get("email"), password: f.get("password") }) });
      localStorage.setItem("cr-token", x.token);
      localStorage.setItem("cr-user", JSON.stringify(x.user));
      setUser(x.user);
      setLogged(true);
      notify("Bienvenida al panel");
    } catch (e2) {
      notify(e2.message);
    }
  };
  const action = async (path, opts, msg) => {
    try {
      await api(path, opts);
      notify(msg);
      await refresh();
      setModal("");
    } catch (e) {
      notify(e.message);
    }
  };
  const download = async () => {
    try {
      const token = localStorage.getItem("cr-token"), r = await fetch("/api/export.csv", { headers: { Authorization: "Bearer " + token } });
      if (!r.ok) throw Error("No se pudo exportar");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(await r.blob());
      a.download = "cicloregistro-participantes.csv";
      a.click();
      URL.revokeObjectURL(a.href);
    } catch (e) {
      notify(e.message);
    }
  };
  const logout = () => {
    localStorage.removeItem("cr-token");
    localStorage.removeItem("cr-user");
    setLogged(false);
    setUser(null);
  };
  if (!logged) return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(Public, { event, cats, notify }), toast && /* @__PURE__ */ React.createElement("div", { className: "toast" }, toast));
  const nav = [["dashboard", "Resumen", LayoutDashboard], ["participants", "Participantes", Users], ["categories", "Categor\xEDas y dorsales", TicketCheck], ["payments", "Pagos", Radio], ["kits", "Entrega de kits", ClipboardList], ["reports", "Reportes", ChartNoAxesCombined], ["audit", "Bit\xE1cora", ShieldCheck], ["settings", "Configuraci\xF3n", Settings]];
  return /* @__PURE__ */ React.createElement("div", { className: "app" }, /* @__PURE__ */ React.createElement("aside", { className: "sidebar" }, /* @__PURE__ */ React.createElement("div", { className: "brand" }, /* @__PURE__ */ React.createElement("div", { className: "brand-icon" }, /* @__PURE__ */ React.createElement(Bike, { size: 23 })), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("b", null, "CICLO", /* @__PURE__ */ React.createElement("span", null, "REGISTRO")), /* @__PURE__ */ React.createElement("small", null, "CONTROL DE EVENTO"))), /* @__PURE__ */ React.createElement("div", { className: "event-chip" }, /* @__PURE__ */ React.createElement("span", { className: "live-dot" }), " OPERACI\xD3N ACTIVA ", /* @__PURE__ */ React.createElement(ChevronDown, { size: 14 })), /* @__PURE__ */ React.createElement("div", { className: "nav-label" }, "ESPACIO DE TRABAJO"), /* @__PURE__ */ React.createElement("nav", null, nav.map(([id, label, Icon]) => /* @__PURE__ */ React.createElement("button", { key: id, className: view === id ? "nav-active" : "", onClick: () => setView(id) }, /* @__PURE__ */ React.createElement(Icon, { size: 18 }), label, id === "participants" && /* @__PURE__ */ React.createElement("small", null, riders.length)))), /* @__PURE__ */ React.createElement("div", { className: "sidebar-foot" }, /* @__PURE__ */ React.createElement("div", { className: "help-box" }, /* @__PURE__ */ React.createElement("div", { className: "help-icon" }, /* @__PURE__ */ React.createElement(HeartPulse, { size: 18 })), /* @__PURE__ */ React.createElement("b", null, "Todo listo para el reto"), /* @__PURE__ */ React.createElement("p", null, "Organiza el evento en un solo lugar."), /* @__PURE__ */ React.createElement("button", { onClick: () => setView("reports") }, "Ver resumen ", /* @__PURE__ */ React.createElement(ArrowRight, { size: 14 }))), /* @__PURE__ */ React.createElement("div", { className: "profile" }, /* @__PURE__ */ React.createElement("div", { className: "avatar" }, user?.name?.[0] || "A"), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("b", null, user?.name || "Administraci\xF3n"), /* @__PURE__ */ React.createElement("small", null, "Administrador")), /* @__PURE__ */ React.createElement("button", { title: "Cerrar sesi\xF3n", onClick: logout }, /* @__PURE__ */ React.createElement(LogOut, { size: 16 }))))), /* @__PURE__ */ React.createElement("main", { className: "main" }, /* @__PURE__ */ React.createElement("header", { className: "topbar" }, /* @__PURE__ */ React.createElement("button", { className: "mobile-menu" }, /* @__PURE__ */ React.createElement(Menu, null)), /* @__PURE__ */ React.createElement("div", { className: "breadcrumb" }, "Reto Bike Iz\xFAcar ", /* @__PURE__ */ React.createElement("span", null, "/"), " ", /* @__PURE__ */ React.createElement("b", null, nav.find((n) => n[0] === view)?.[1])), /* @__PURE__ */ React.createElement("div", { className: "top-actions" }, /* @__PURE__ */ React.createElement("div", { className: "connection " + (online ? "" : "off") }, /* @__PURE__ */ React.createElement("i", null), online ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(Wifi, { size: 14 }), " Conectado") : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(WifiOff, { size: 14 }), " Sin conexi\xF3n")), /* @__PURE__ */ React.createElement("button", { className: "icon-btn", title: "Notificaciones" }, /* @__PURE__ */ React.createElement(Radio, { size: 18 }), /* @__PURE__ */ React.createElement("i", null)), /* @__PURE__ */ React.createElement("div", { className: "top-avatar" }, user?.name?.[0] || "A"))), view === "dashboard" && /* @__PURE__ */ React.createElement(Dashboard, { stats, event, riders, cats, setView, download, loading }), view === "participants" && /* @__PURE__ */ React.createElement("section", { className: "content" }, /* @__PURE__ */ React.createElement("div", { className: "page-title" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("span", { className: "eyebrow" }, "GESTI\xD3N DE CICLISTAS"), /* @__PURE__ */ React.createElement("h1", null, "Participantes"), /* @__PURE__ */ React.createElement("p", null, "Consulta registros, estados y dorsales asignados.")), /* @__PURE__ */ React.createElement("button", { className: "btn-primary", onClick: () => setModal("new") }, /* @__PURE__ */ React.createElement(Plus, { size: 17 }), " Nueva inscripci\xF3n")), /* @__PURE__ */ React.createElement("div", { className: "table-tools" }, /* @__PURE__ */ React.createElement("div", { className: "search" }, /* @__PURE__ */ React.createElement(Search, { size: 17 }), /* @__PURE__ */ React.createElement("input", { placeholder: "Buscar por nombre, folio, equipo o dorsal...", value: query, onChange: (e) => setQuery(e.target.value) })), /* @__PURE__ */ React.createElement("select", { value: filter, onChange: (e) => setFilter(e.target.value) }, /* @__PURE__ */ React.createElement("option", null, "Todos"), ["Solicitud recibida", "En revisi\xF3n", "Pendiente de pago", "Confirmada", "Dorsal asignado", "Kit/dorsal entregado", "Cancelada", "Rechazada"].map((x) => /* @__PURE__ */ React.createElement("option", null, x))), /* @__PURE__ */ React.createElement("button", { className: "btn-outline", onClick: download }, /* @__PURE__ */ React.createElement(Download, { size: 16 }), " Exportar CSV")), /* @__PURE__ */ React.createElement(RiderTable, { riders: filtered, action, notify, refresh, setModal })), view === "categories" && /* @__PURE__ */ React.createElement(Categories, { cats, all: riders, admin: user?.role === "admin", action, notify }), view === "payments" && /* @__PURE__ */ React.createElement(Payments, { riders, action, refresh, notify }), view === "kits" && /* @__PURE__ */ React.createElement(Kits, { riders, action, refresh, notify }), view === "reports" && /* @__PURE__ */ React.createElement(Reports, { stats, riders, cats, download }), view === "settings" && /* @__PURE__ */ React.createElement(SettingsPage, { event, user, notify, installPrompt, refresh }), view === "audit" && /* @__PURE__ */ React.createElement(AuditView, null)), modal === "new" && /* @__PURE__ */ React.createElement(NewRider, { cats, close: () => setModal(""), action }), modal.startsWith("payment:") && /* @__PURE__ */ React.createElement(PaymentModal, { rider: riders.find((r) => r.id === modal.split(":")[1]), close: () => setModal(""), action }), modal.startsWith("receipt:") && /* @__PURE__ */ React.createElement(ReceiptModal, { rider: riders.find((r) => r.id === modal.split(":")[1]), event, close: () => setModal("") }), modal.startsWith("promo:") && /* @__PURE__ */ React.createElement(PromoModal, { rider: riders.find((r) => r.id === modal.split(":")[1]), event, close: () => setModal("") }), modal.startsWith("edit:") && /* @__PURE__ */ React.createElement(EditRider, { rider: riders.find((r) => r.id === modal.split(":")[1]), cats, close: () => setModal(""), action }), toast && /* @__PURE__ */ React.createElement("div", { className: "toast" }, /* @__PURE__ */ React.createElement(Check, { size: 17 }), toast));
}
function Dashboard({ stats, event, riders, cats, setView, download, loading }) {
  return /* @__PURE__ */ React.createElement("div", { className: "content" }, /* @__PURE__ */ React.createElement("div", { className: "hero" }, /* @__PURE__ */ React.createElement("div", { className: "hero-copy" }, /* @__PURE__ */ React.createElement("div", { className: "hero-overline" }, /* @__PURE__ */ React.createElement("span", null), " 2.\xAA EDICI\xD3N ", /* @__PURE__ */ React.createElement("span", { className: "hero-sep" }, "\xB7"), " IZ\xDACAR DE MATAMOROS"), /* @__PURE__ */ React.createElement("h1", null, "El reto comienza", /* @__PURE__ */ React.createElement("br", null), "con ", /* @__PURE__ */ React.createElement("em", null, "una buena ruta.")), /* @__PURE__ */ React.createElement("p", null, "Inscripciones, dorsales y operaci\xF3n del evento en un solo lugar."), /* @__PURE__ */ React.createElement("div", { className: "hero-meta" }, /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement(CalendarDays, { size: 16 }), "29 nov 2026"), /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement(Flag, { size: 16 }), "40 km"), /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement(Clock3, { size: 16 }), "Salida 8:00 a. m.")), /* @__PURE__ */ React.createElement("button", { className: "hero-button", onClick: () => setView("participants") }, "Gestionar participantes ", /* @__PURE__ */ React.createElement(ArrowRight, { size: 16 }))), /* @__PURE__ */ React.createElement("div", { className: "hero-art" }, /* @__PURE__ */ React.createElement("div", { className: "sun" }), /* @__PURE__ */ React.createElement("div", { className: "mountain m1" }), /* @__PURE__ */ React.createElement("div", { className: "mountain m2" }), /* @__PURE__ */ React.createElement("div", { className: "road" }), /* @__PURE__ */ React.createElement("div", { className: "hero-badge" }, /* @__PURE__ */ React.createElement(Bike, { size: 26 }), /* @__PURE__ */ React.createElement("span", null, "RETO", /* @__PURE__ */ React.createElement("br", null), "BIKE"), /* @__PURE__ */ React.createElement("b", null, "2026")), /* @__PURE__ */ React.createElement("div", { className: "distance" }, "40", /* @__PURE__ */ React.createElement("span", null, "KM"))), /* @__PURE__ */ React.createElement("div", { className: "hero-ribbon" }, "ORGANIZACI\xD3N EN MARCHA")), /* @__PURE__ */ React.createElement("div", { className: "stat-grid" }, /* @__PURE__ */ React.createElement(Stat, { title: "Total inscritos", value: stats?.total ?? "\u2014", note: "Registros recibidos", icon: Users, color: "lime" }), /* @__PURE__ */ React.createElement(Stat, { title: "Inscripciones confirmadas", value: stats?.confirmed ?? "\u2014", note: "Listos para la ruta", icon: ShieldCheck, color: "blue" }), /* @__PURE__ */ React.createElement(Stat, { title: "Por revisar", value: stats?.pending ?? "\u2014", note: "Solicitudes pendientes", icon: Clock3, color: "amber" }), /* @__PURE__ */ React.createElement(Stat, { title: "Pagos validados", value: stats?.paid ?? "\u2014", note: `${stats?.paymentsPending ?? 0} pagos por revisar`, icon: Check, color: "green" })), /* @__PURE__ */ React.createElement("div", { className: "dash-grid" }, /* @__PURE__ */ React.createElement("section", { className: "panel category-panel" }, /* @__PURE__ */ React.createElement("div", { className: "panel-head" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h2", null, "Ocupaci\xF3n por categor\xEDa"), /* @__PURE__ */ React.createElement("p", null, "Capacidad y asignaci\xF3n de dorsales")), /* @__PURE__ */ React.createElement("button", { className: "text-link", onClick: () => setView("categories") }, "Ver categor\xEDas ", /* @__PURE__ */ React.createElement(ArrowRight, { size: 15 }))), /* @__PURE__ */ React.createElement("div", { className: "category-list" }, (stats?.categories || []).map((c) => /* @__PURE__ */ React.createElement("div", { className: "cat-row", key: c.name }, /* @__PURE__ */ React.createElement("div", { className: "cat-icon" }, /* @__PURE__ */ React.createElement(Bike, { size: 18 })), /* @__PURE__ */ React.createElement("div", { className: "cat-main" }, /* @__PURE__ */ React.createElement("div", { className: "cat-name" }, c.name, /* @__PURE__ */ React.createElement("span", null, c.assigned, " dorsales")), /* @__PURE__ */ React.createElement("div", { className: "progress" }, /* @__PURE__ */ React.createElement("i", { style: { width: `${Math.min(100, c.capacity ? c.occupied / c.capacity * 100 : 0)}%` } }))), /* @__PURE__ */ React.createElement("div", { className: "cat-count" }, c.occupied, /* @__PURE__ */ React.createElement("small", null, " / ", c.capacity))))), /* @__PURE__ */ React.createElement("div", { className: "panel-foot" }, /* @__PURE__ */ React.createElement("span", null, "Los cupos son configurables"), /* @__PURE__ */ React.createElement("button", { onClick: () => setView("categories") }, "Ajustar rangos ", /* @__PURE__ */ React.createElement(ArrowRight, { size: 14 })))), /* @__PURE__ */ React.createElement("section", { className: "panel activity-panel" }, /* @__PURE__ */ React.createElement("div", { className: "panel-head" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h2", null, "Actividad reciente"), /* @__PURE__ */ React.createElement("p", null, "\xDAltimos participantes registrados")), /* @__PURE__ */ React.createElement("button", { className: "more-btn" }, /* @__PURE__ */ React.createElement(MoreHorizontal, null))), /* @__PURE__ */ React.createElement("div", { className: "activity-list" }, riders.slice(0, 5).map((r) => /* @__PURE__ */ React.createElement("div", { className: "activity-row", key: r.id }, /* @__PURE__ */ React.createElement("div", { className: "activity-avatar" }, r.name.split(" ").map((x) => x[0]).slice(0, 2).join("")), /* @__PURE__ */ React.createElement("div", { className: "activity-info" }, /* @__PURE__ */ React.createElement("b", null, r.name), /* @__PURE__ */ React.createElement("small", null, r.category, " \xB7 ", r.folio)), /* @__PURE__ */ React.createElement("div", { className: "activity-right" }, /* @__PURE__ */ React.createElement(Status, { status: r.status }), /* @__PURE__ */ React.createElement("small", null, shortDate(r.createdAt))))), !riders.length && /* @__PURE__ */ React.createElement("div", { className: "empty" }, "A\xFAn no hay registros.")), /* @__PURE__ */ React.createElement("button", { className: "activity-all", onClick: () => setView("participants") }, "Ver todos los participantes ", /* @__PURE__ */ React.createElement(ArrowRight, { size: 15 })))), /* @__PURE__ */ React.createElement("div", { className: "bottom-note" }, /* @__PURE__ */ React.createElement("div", { className: "note-mark" }, /* @__PURE__ */ React.createElement(HeartPulse, { size: 17 })), /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement("b", null, "Lista para recibir ciclistas"), /* @__PURE__ */ React.createElement("small", null, " Revisa los pagos pendientes y deja el \xE1rea de kits preparada antes de la salida.")), /* @__PURE__ */ React.createElement("button", { onClick: () => setView("kits") }, "Preparar entrega ", /* @__PURE__ */ React.createElement(ArrowRight, { size: 14 })), /* @__PURE__ */ React.createElement("div", { className: "note-lines" }, "///")));
}
function Stat({ title, value, note, icon: Icon, color }) {
  return /* @__PURE__ */ React.createElement("div", { className: "stat-card" }, /* @__PURE__ */ React.createElement("div", { className: "stat-icon " + color }, /* @__PURE__ */ React.createElement(Icon, { size: 19 })), /* @__PURE__ */ React.createElement("span", { className: "stat-title" }, title), /* @__PURE__ */ React.createElement("b", { className: "stat-value" }, value), /* @__PURE__ */ React.createElement("small", null, note), /* @__PURE__ */ React.createElement("div", { className: "stat-wave" }));
}
function Status({ status }) {
  let type = status?.includes("entregado") ? "good" : status === "Dorsal asignado" || status === "Confirmada" ? "good" : status === "Cancelada" || status === "Rechazada" ? "bad" : "wait";
  return /* @__PURE__ */ React.createElement("span", { className: "status " + type }, /* @__PURE__ */ React.createElement("i", null), status || "\u2014");
}
function RiderTable({ riders, action, notify, refresh, setModal }) {
  return /* @__PURE__ */ React.createElement("div", { className: "table-wrap" }, /* @__PURE__ */ React.createElement("table", null, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", null, "CICLISTA"), /* @__PURE__ */ React.createElement("th", null, "CATEGOR\xCDA"), /* @__PURE__ */ React.createElement("th", null, "ESTADO"), /* @__PURE__ */ React.createElement("th", null, "PAGO"), /* @__PURE__ */ React.createElement("th", null, "DORSAL"), /* @__PURE__ */ React.createElement("th", null, "FECHA"), /* @__PURE__ */ React.createElement("th", null))), /* @__PURE__ */ React.createElement("tbody", null, riders.map((r) => /* @__PURE__ */ React.createElement("tr", { key: r.id }, /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement("div", { className: "rider-cell" }, /* @__PURE__ */ React.createElement("div", { className: "mini-avatar" }, r.name?.split(" ").map((x) => x[0]).slice(0, 2).join("")), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("b", null, r.name), /* @__PURE__ */ React.createElement("small", null, r.folio, " \xB7 ", r.club || "Sin equipo")))), /* @__PURE__ */ React.createElement("td", null, r.category), /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement(Status, { status: r.status })), /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement("span", { className: "payment " + (r.payment === "Validado" ? "paid" : "") }, r.payment)), /* @__PURE__ */ React.createElement("td", null, r.bib ? /* @__PURE__ */ React.createElement("b", { className: "bib" }, r.bib) : /* @__PURE__ */ React.createElement("span", { className: "muted" }, "Sin asignar")), /* @__PURE__ */ React.createElement("td", null, shortDate(r.createdAt)), /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement("select", { className: "row-action", value: "", onChange: (e) => {
    const a = e.target.value;
    e.target.value = "";
    if (a === "confirm") action(`/riders/${r.id}`, { method: "PATCH", body: JSON.stringify({ status: "Confirmada" }) }, "Inscripci\xF3n confirmada");
    if (a === "bib") action(`/riders/${r.id}/bib`, { method: "POST" }, "Dorsal asignado");
    if (a === "payment") setModal("payment:" + r.id);
    if (a === "kit") action(`/riders/${r.id}/checkin`, { method: "POST" }, "Entrega registrada");
    if (a === "receipt") setModal("receipt:" + r.id);
    if (a === "promo") setModal("promo:" + r.id);
    if (a === "edit") setModal("edit:" + r.id);
    if (a === "delete" && window.confirm(`\xBFEliminar a ${r.name}? Esta acci\xF3n no se puede deshacer.`)) action(`/riders/${r.id}`, { method: "DELETE" }, "Participante eliminado");
  } }, /* @__PURE__ */ React.createElement("option", { value: "" }, "Acciones"), /* @__PURE__ */ React.createElement("option", { value: "edit" }, "Editar informaci\xF3n"), /* @__PURE__ */ React.createElement("option", { value: "confirm" }, "Confirmar inscripci\xF3n"), /* @__PURE__ */ React.createElement("option", { value: "payment" }, "Actualizar pago"), /* @__PURE__ */ React.createElement("option", { value: "bib" }, "Asignar dorsal"), /* @__PURE__ */ React.createElement("option", { value: "kit" }, "Entregar kit"), /* @__PURE__ */ React.createElement("option", { value: "receipt" }, "Ver comprobante"), r.bib && /* @__PURE__ */ React.createElement("option", { value: "promo" }, "Crear imagen promocional"), /* @__PURE__ */ React.createElement("option", { value: "delete" }, "Eliminar participante"))))), !riders.length && /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("td", { colSpan: "7", className: "empty" }, "No hay participantes para mostrar.")))));
}
function NewRider({ cats, close, action }) {
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false), [photo, setPhoto] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const f = Object.fromEntries(new FormData(e.currentTarget));
    f.consent = !!f.consent;
    f.photo = photo;
    try {
      await api("/riders", { method: "POST", body: JSON.stringify(f) });
      close();
      window.dispatchEvent(new Event("crrefresh"));
      location.reload();
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };
  return /* @__PURE__ */ React.createElement("div", { className: "overlay", onMouseDown: (e) => e.target === e.currentTarget && close() }, /* @__PURE__ */ React.createElement("div", { className: "modal" }, /* @__PURE__ */ React.createElement("div", { className: "modal-head" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("span", { className: "eyebrow" }, "FORMULARIO DE INSCRIPCI\xD3N"), /* @__PURE__ */ React.createElement("h2", null, "Registrar ciclista"), /* @__PURE__ */ React.createElement("p", null, "Todos los campos marcados son obligatorios.")), /* @__PURE__ */ React.createElement("button", { className: "icon-btn", onClick: close }, /* @__PURE__ */ React.createElement(X, null))), /* @__PURE__ */ React.createElement("form", { onSubmit: submit, className: "form-grid" }, /* @__PURE__ */ React.createElement(PhotoField, { value: photo, onChange: setPhoto }), /* @__PURE__ */ React.createElement("label", null, "Nombre completo *", /* @__PURE__ */ React.createElement("input", { name: "name", required: true, placeholder: "Nombre y apellidos" })), /* @__PURE__ */ React.createElement("label", null, "Fecha de nacimiento *", /* @__PURE__ */ React.createElement("input", { name: "birth", type: "date", required: true })), /* @__PURE__ */ React.createElement("label", null, "Modalidad *", /* @__PURE__ */ React.createElement("select", { name: "modality", required: true }, /* @__PURE__ */ React.createElement("option", { value: "" }, "Selecciona"), /* @__PURE__ */ React.createElement("option", null, "Varonil"), /* @__PURE__ */ React.createElement("option", null, "Femenil"))), /* @__PURE__ */ React.createElement("label", null, "Categor\xEDa solicitada *", /* @__PURE__ */ React.createElement("select", { name: "category", required: true }, /* @__PURE__ */ React.createElement("option", { value: "" }, "Selecciona categor\xEDa"), cats.map((c) => /* @__PURE__ */ React.createElement("option", { key: c.id }, c.name)))), /* @__PURE__ */ React.createElement("label", null, "Tel\xE9fono *", /* @__PURE__ */ React.createElement("input", { name: "phone", required: true, placeholder: "222 000 0000" })), /* @__PURE__ */ React.createElement("label", null, "Correo electr\xF3nico *", /* @__PURE__ */ React.createElement("input", { name: "email", type: "email", required: true, placeholder: "tu@correo.com" })), /* @__PURE__ */ React.createElement("label", null, "Club o equipo", /* @__PURE__ */ React.createElement("input", { name: "club", placeholder: "Opcional" })), /* @__PURE__ */ React.createElement("div", { className: "form-break" }, "CONTACTO DE EMERGENCIA"), /* @__PURE__ */ React.createElement("label", null, "Nombre de contacto *", /* @__PURE__ */ React.createElement("input", { name: "emergencyName", required: true })), /* @__PURE__ */ React.createElement("label", null, "Tel\xE9fono de contacto *", /* @__PURE__ */ React.createElement("input", { name: "emergencyPhone", required: true })), /* @__PURE__ */ React.createElement("label", { className: "consent" }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", name: "consent", required: true }), " Acepto el aviso de privacidad and autorizo el uso de mis datos para la operaci\xF3n del evento."), err && /* @__PURE__ */ React.createElement("div", { className: "form-error" }, err), /* @__PURE__ */ React.createElement("div", { className: "modal-actions" }, /* @__PURE__ */ React.createElement("button", { type: "button", className: "btn-outline", onClick: close }, "Cancelar"), /* @__PURE__ */ React.createElement("button", { disabled: busy, className: "btn-primary" }, busy ? "Enviando\u2026" : "Enviar solicitud", " ", /* @__PURE__ */ React.createElement(ArrowRight, { size: 15 }))))));
}
function Public({ event, cats, notify }) {
  const [tab, setTab] = useState("home"), [folio, setFolio] = useState(""), [found, setFound] = useState(null), [error2, setError] = useState(""), [busy, setBusy] = useState(false), [photo, setPhoto] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const f = Object.fromEntries(new FormData(e.currentTarget));
    f.consent = !!f.consent;
    f.photo = photo;
    try {
      const x = await api("/riders", { method: "POST", body: JSON.stringify(f) });
      setFound(x.rider);
      setTab("lookup");
      notify("Solicitud recibida. Guarda tu folio.");
    } catch (e2) {
      setError(e2.message);
    } finally {
      setBusy(false);
    }
  };
  return /* @__PURE__ */ React.createElement("div", { className: "public" }, /* @__PURE__ */ React.createElement("header", { className: "pub-nav" }, /* @__PURE__ */ React.createElement("div", { className: "brand" }, /* @__PURE__ */ React.createElement("div", { className: "brand-icon" }, /* @__PURE__ */ React.createElement(Bike, { size: 23 })), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("b", null, "CICLO", /* @__PURE__ */ React.createElement("span", null, "REGISTRO")), /* @__PURE__ */ React.createElement("small", null, "RETO BIKE IZ\xDACAR 2026"))), /* @__PURE__ */ React.createElement("nav", null, /* @__PURE__ */ React.createElement("button", { className: tab === "home" ? "on" : "", onClick: () => setTab("home") }, "Convocatoria"), /* @__PURE__ */ React.createElement("button", { className: tab === "register" ? "on" : "", onClick: () => setTab("register") }, "Inscripci\xF3n"), /* @__PURE__ */ React.createElement("button", { className: tab === "lookup" ? "on" : "", onClick: () => setTab("lookup") }, "Consultar folio")), /* @__PURE__ */ React.createElement("button", { className: "admin-link", onClick: () => setTab("admin") }, "Acceso comit\xE9 ", /* @__PURE__ */ React.createElement(ArrowRight, { size: 15 }))), tab === "home" && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "pub-hero" }, /* @__PURE__ */ React.createElement("div", { className: "pub-copy" }, /* @__PURE__ */ React.createElement("div", { className: "eyebrow light" }, "2.\xAA EDICI\xD3N ", /* @__PURE__ */ React.createElement("span", null, "\xB7"), " IZ\xDACAR DE MATAMOROS"), /* @__PURE__ */ React.createElement("h1", null, "Una ruta.", /* @__PURE__ */ React.createElement("br", null), /* @__PURE__ */ React.createElement("em", null, "Mil historias.")), /* @__PURE__ */ React.createElement("p", null, "Prep\xE1rate para vivir el 2.\xBA Reto Bike Iz\xFAcar. Re\xFAne a tu equipo, afina tu bici y rueda con nosotros."), /* @__PURE__ */ React.createElement("div", { className: "pub-buttons" }, /* @__PURE__ */ React.createElement("button", { className: "btn-lime", onClick: () => setTab("register") }, "Quiero inscribirme ", /* @__PURE__ */ React.createElement(ArrowRight, { size: 17 })), /* @__PURE__ */ React.createElement("button", { className: "btn-ghost", onClick: () => document.getElementById("event-details")?.scrollIntoView({ behavior: "smooth" }) }, "Conocer el evento")), /* @__PURE__ */ React.createElement("div", { className: "pub-proof" }, /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement(Check, { size: 14 }), " Inscripci\xF3n en l\xEDnea"), /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement(Check, { size: 14 }), " Confirmaci\xF3n por folio"))), /* @__PURE__ */ React.createElement("div", { className: "pub-visual" }, /* @__PURE__ */ React.createElement("div", { className: "visual-sun" }), /* @__PURE__ */ React.createElement("div", { className: "visual-mountain v1" }), /* @__PURE__ */ React.createElement("div", { className: "visual-mountain v2" }), /* @__PURE__ */ React.createElement("div", { className: "visual-track" }), /* @__PURE__ */ React.createElement("div", { className: "visual-stamp" }, "RIDE", /* @__PURE__ */ React.createElement("br", null), /* @__PURE__ */ React.createElement("b", null, "IZ\xDACAR"), /* @__PURE__ */ React.createElement("small", null, "2026")), /* @__PURE__ */ React.createElement("div", { className: "pub-distance" }, "40", /* @__PURE__ */ React.createElement("small", null, "KM")), /* @__PURE__ */ React.createElement("div", { className: "visual-kicker" }, "SIENTE LA RUTA"))), /* @__PURE__ */ React.createElement("section", { className: "event-details", id: "event-details" }, /* @__PURE__ */ React.createElement("div", { className: "details-heading" }, /* @__PURE__ */ React.createElement("span", { className: "eyebrow" }, "TODO COMIENZA AQU\xCD"), /* @__PURE__ */ React.createElement("h2", null, "Nos vemos en la l\xEDnea de salida.")), /* @__PURE__ */ React.createElement("div", { className: "detail-cards" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(CalendarDays, null), /* @__PURE__ */ React.createElement("small", null, "FECHA"), /* @__PURE__ */ React.createElement("b", null, "29 de noviembre, 2026")), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(MapPinIcon, null), /* @__PURE__ */ React.createElement("small", null, "PUNTO DE REUNI\xD3N"), /* @__PURE__ */ React.createElement("b", null, "Z\xF3calo de Iz\xFAcar")), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(Clock3, null), /* @__PURE__ */ React.createElement("small", null, "ENTREGA DE KITS"), /* @__PURE__ */ React.createElement("b", null, "7:00 a. m. \xB7 Salida 8:00 a. m.")), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(Flag, null), /* @__PURE__ */ React.createElement("small", null, "RECORRIDO"), /* @__PURE__ */ React.createElement("b", null, "40 kil\xF3metros anunciados"))), /* @__PURE__ */ React.createElement("div", { className: "benefit-strip" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("span", null, "01"), /* @__PURE__ */ React.createElement("b", null, "Cuota de recuperaci\xF3n"), /* @__PURE__ */ React.createElement("strong", null, "$100 ", /* @__PURE__ */ React.createElement("small", null, "MXN"))), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("span", null, "02"), /* @__PURE__ */ React.createElement("b", null, "Bolsa anunciada a repartir"), /* @__PURE__ */ React.createElement("strong", null, "$50,000 ", /* @__PURE__ */ React.createElement("small", null, "MXN"))), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("span", null, "03"), /* @__PURE__ */ React.createElement("b", null, "Una experiencia completa"), /* @__PURE__ */ React.createElement("small", null, "Medalla, hidrataci\xF3n, servicio m\xE9dico, comida y rifa."))), /* @__PURE__ */ React.createElement("p", { className: "disclaimer" }, "Informaci\xF3n de referencia sujeta a confirmaci\xF3n del comit\xE9 organizador. Categor\xEDas, cupos y reglas de edad se configuran conforme al reglamento autorizado.")), /* @__PURE__ */ React.createElement("footer", { className: "pub-footer" }, /* @__PURE__ */ React.createElement("div", { className: "brand" }, /* @__PURE__ */ React.createElement("div", { className: "brand-icon" }, /* @__PURE__ */ React.createElement(Bike, { size: 21 })), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("b", null, "CICLO", /* @__PURE__ */ React.createElement("span", null, "REGISTRO")), /* @__PURE__ */ React.createElement("small", null, "DEL REGISTRO A LA L\xCDNEA DE SALIDA"))), /* @__PURE__ */ React.createElement("span", null, "\xA9 2026 \xB7 Prototipo acad\xE9mico"), /* @__PURE__ */ React.createElement("button", { onClick: () => setTab("admin") }, "Acceso de organizaci\xF3n ", /* @__PURE__ */ React.createElement(ArrowRight, { size: 14 })))), tab === "register" && /* @__PURE__ */ React.createElement("div", { className: "public-form-page" }, /* @__PURE__ */ React.createElement("div", { className: "public-form-intro" }, /* @__PURE__ */ React.createElement("span", { className: "eyebrow" }, "EL PRIMER PASO A LA RUTA"), /* @__PURE__ */ React.createElement("h1", null, "Inscr\xEDbete al", /* @__PURE__ */ React.createElement("br", null), /* @__PURE__ */ React.createElement("em", null, "Reto Bike.")), /* @__PURE__ */ React.createElement("p", null, "Completa tus datos. Recibir\xE1s un folio para consultar el estado de tu solicitud."), /* @__PURE__ */ React.createElement("div", { className: "mini-event" }, /* @__PURE__ */ React.createElement(CalendarDays, { size: 18 }), " 29 nov 2026 ", /* @__PURE__ */ React.createElement("span", null), " ", /* @__PURE__ */ React.createElement(Flag, { size: 17 }), " 40 km"), /* @__PURE__ */ React.createElement("div", { className: "public-note" }, /* @__PURE__ */ React.createElement(ShieldCheck, null), /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement("b", null, "Tus datos est\xE1n cuidados"), /* @__PURE__ */ React.createElement("small", null, "El contacto de emergencia solo se usa para la operaci\xF3n del evento.")))), /* @__PURE__ */ React.createElement("div", { className: "public-form-card" }, /* @__PURE__ */ React.createElement("div", { className: "form-card-title" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("span", { className: "eyebrow" }, "INSCRIPCI\xD3N \xB7 01"), /* @__PURE__ */ React.createElement("h2", null, "Tus datos de ciclista")), /* @__PURE__ */ React.createElement("span", { className: "step-chip" }, "01 ", /* @__PURE__ */ React.createElement("i", null), " 02")), /* @__PURE__ */ React.createElement("form", { className: "form-grid", onSubmit: submit }, /* @__PURE__ */ React.createElement(PhotoField, { value: photo, onChange: setPhoto }), /* @__PURE__ */ React.createElement("label", null, "Nombre completo *", /* @__PURE__ */ React.createElement("input", { name: "name", required: true, placeholder: "Como aparece en tu identificaci\xF3n" })), /* @__PURE__ */ React.createElement("label", null, "Fecha de nacimiento *", /* @__PURE__ */ React.createElement("input", { name: "birth", type: "date", required: true })), /* @__PURE__ */ React.createElement("label", null, "Modalidad *", /* @__PURE__ */ React.createElement("select", { name: "modality", required: true }, /* @__PURE__ */ React.createElement("option", { value: "" }, "Elige una opci\xF3n"), /* @__PURE__ */ React.createElement("option", null, "Varonil"), /* @__PURE__ */ React.createElement("option", null, "Femenil"))), /* @__PURE__ */ React.createElement("label", null, "Categor\xEDa solicitada *", /* @__PURE__ */ React.createElement("select", { name: "category", required: true }, /* @__PURE__ */ React.createElement("option", { value: "" }, "Selecciona categor\xEDa"), cats.map((c) => /* @__PURE__ */ React.createElement("option", { key: c.id }, c.name)))), /* @__PURE__ */ React.createElement("label", null, "Tel\xE9fono *", /* @__PURE__ */ React.createElement("input", { name: "phone", required: true, placeholder: "222 000 0000" })), /* @__PURE__ */ React.createElement("label", null, "Correo electr\xF3nico *", /* @__PURE__ */ React.createElement("input", { name: "email", type: "email", required: true, placeholder: "nombre@correo.com" })), /* @__PURE__ */ React.createElement("label", null, "Club o equipo", /* @__PURE__ */ React.createElement("input", { name: "club", placeholder: "Opcional" })), /* @__PURE__ */ React.createElement("div", { className: "form-break" }, "CONTACTO DE EMERGENCIA"), /* @__PURE__ */ React.createElement("label", null, "Nombre *", /* @__PURE__ */ React.createElement("input", { name: "emergencyName", required: true })), /* @__PURE__ */ React.createElement("label", null, "Tel\xE9fono *", /* @__PURE__ */ React.createElement("input", { name: "emergencyPhone", required: true })), /* @__PURE__ */ React.createElement("label", { className: "consent" }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", name: "consent", required: true }), " He le\xEDdo el aviso de privacidad y autorizo el tratamiento de mis datos para fines de organizaci\xF3n del evento."), error2 && /* @__PURE__ */ React.createElement("div", { className: "form-error" }, error2), /* @__PURE__ */ React.createElement("button", { className: "btn-primary form-submit", disabled: busy }, busy ? "Enviando solicitud\u2026" : "Enviar mi solicitud", " ", /* @__PURE__ */ React.createElement(ArrowRight, { size: 16 })), /* @__PURE__ */ React.createElement("p", { className: "fineprint" }, "La solicitud recibida no significa que tu pago est\xE9 validado ni que se te haya asignado dorsal.")))), tab === "lookup" && /* @__PURE__ */ React.createElement("div", { className: "lookup-page" }, /* @__PURE__ */ React.createElement("div", { className: "lookup-card" }, /* @__PURE__ */ React.createElement("div", { className: "lookup-icon" }, /* @__PURE__ */ React.createElement(ClipboardList, null)), /* @__PURE__ */ React.createElement("span", { className: "eyebrow" }, "CONSULTA DE INSCRIPCI\xD3N"), /* @__PURE__ */ React.createElement("h1", null, "\xBFC\xF3mo va tu", /* @__PURE__ */ React.createElement("br", null), /* @__PURE__ */ React.createElement("em", null, "registro?")), /* @__PURE__ */ React.createElement("p", null, "Ingresa el folio que recibiste al enviar tu solicitud."), /* @__PURE__ */ React.createElement("form", { onSubmit: async (e) => {
    e.preventDefault();
    setError("");
    setFound(null);
    try {
      const x = await api("/lookup/" + encodeURIComponent(folio));
      setFound(x);
    } catch (e2) {
      setError(e2.message);
    }
  } }, /* @__PURE__ */ React.createElement("label", null, "Folio de inscripci\xF3n", /* @__PURE__ */ React.createElement("input", { value: folio, onChange: (e) => setFolio(e.target.value), required: true, placeholder: "CB-2026-001" })), /* @__PURE__ */ React.createElement("button", { className: "btn-primary" }, "Consultar estado ", /* @__PURE__ */ React.createElement(ArrowRight, { size: 16 }))), error2 && /* @__PURE__ */ React.createElement("div", { className: "form-error" }, error2), found && /* @__PURE__ */ React.createElement("div", { className: "lookup-result" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("small", null, "PARTICIPANTE"), /* @__PURE__ */ React.createElement("b", null, found.name)), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("small", null, "FOLIO"), /* @__PURE__ */ React.createElement("b", null, found.folio)), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("small", null, "CATEGOR\xCDA"), /* @__PURE__ */ React.createElement("b", null, found.category)), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("small", null, "ESTADO DE SOLICITUD"), /* @__PURE__ */ React.createElement(Status, { status: found.status })), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("small", null, "ESTADO DEL PAGO"), /* @__PURE__ */ React.createElement("b", null, found.payment)), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("small", null, "DORSAL"), /* @__PURE__ */ React.createElement("b", null, found.bib || "Pendiente de asignaci\xF3n")), /* @__PURE__ */ React.createElement("small", { className: "fineprint" }, "El dorsal solo se confirma cuando aparece en el estado de tu inscripci\xF3n.")), /* @__PURE__ */ React.createElement("button", { className: "back-link", onClick: () => setTab("home") }, "\u2190 Volver a convocatoria"))), tab === "admin" && /* @__PURE__ */ React.createElement("div", { className: "login-page" }, /* @__PURE__ */ React.createElement("form", { className: "login-card", onSubmit: async (e) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    try {
      const x = await api("/login", { method: "POST", body: JSON.stringify({ email: f.get("email"), password: f.get("password") }) });
      localStorage.setItem("cr-token", x.token);
      localStorage.setItem("cr-user", JSON.stringify(x.user));
      location.reload();
    } catch (e2) {
      setError(e2.message);
    }
  } }, /* @__PURE__ */ React.createElement("div", { className: "brand-icon" }, /* @__PURE__ */ React.createElement(Bike, null)), /* @__PURE__ */ React.createElement("span", { className: "eyebrow" }, "ESPACIO DEL COMIT\xC9"), /* @__PURE__ */ React.createElement("h1", null, "Acceso a", /* @__PURE__ */ React.createElement("br", null), /* @__PURE__ */ React.createElement("em", null, "organizaci\xF3n.")), /* @__PURE__ */ React.createElement("p", null, "Ingresa con las credenciales del panel."), /* @__PURE__ */ React.createElement("label", null, "Correo electr\xF3nico", /* @__PURE__ */ React.createElement("input", { name: "email", type: "email", defaultValue: "admin@cicloregistro.local", required: true })), /* @__PURE__ */ React.createElement("label", null, "Contrase\xF1a", /* @__PURE__ */ React.createElement("input", { name: "password", type: "password", placeholder: "\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022", required: true })), error2 && /* @__PURE__ */ React.createElement("div", { className: "form-error" }, error2), /* @__PURE__ */ React.createElement("button", { className: "btn-primary" }, "Iniciar sesi\xF3n ", /* @__PURE__ */ React.createElement(ArrowRight, { size: 16 })), /* @__PURE__ */ React.createElement("small", null, "Acceso inicial demo: admin@cicloregistro.local \xB7 admin123"), /* @__PURE__ */ React.createElement("button", { type: "button", className: "back-link", onClick: () => setTab("home") }, "\u2190 Regresar al evento"))));
}
let error = "";
function MapPinIcon() {
  return /* @__PURE__ */ React.createElement(Flag, null);
}
function Categories({ cats, all, admin, action, notify }) {
  const [rows, setRows] = useState(cats);
  useEffect(() => setRows(cats), [cats]);
  const update = (id, key, val) => setRows((r) => r.map((c) => c.id === id ? { ...c, [key]: ["start", "end", "capacity", "ageMin", "ageMax"].includes(key) ? val === "" ? null : Number(val) : val } : c));
  const save = () => action("/categories", { method: "PATCH", body: JSON.stringify({ categories: rows }) }, "Configuraci\xF3n actualizada");
  return /* @__PURE__ */ React.createElement("section", { className: "content" }, /* @__PURE__ */ React.createElement("div", { className: "page-title" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("span", { className: "eyebrow" }, "REGLAS CONFIGURABLES"), /* @__PURE__ */ React.createElement("h1", null, "Categor\xEDas y dorsales"), /* @__PURE__ */ React.createElement("p", null, "Los rangos y cupos de ejemplo se pueden cambiar seg\xFAn lo que apruebe el comit\xE9.")), admin && /* @__PURE__ */ React.createElement("button", { className: "btn-primary", onClick: save }, /* @__PURE__ */ React.createElement(Check, { size: 16 }), " Guardar configuraci\xF3n")), /* @__PURE__ */ React.createElement("div", { className: "notice" }, /* @__PURE__ */ React.createElement(ShieldCheck, { size: 18 }), /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement("b", null, "Par\xE1metros demostrativos"), /* @__PURE__ */ React.createElement("small", null, "Edades, cupos y prefijos de la convocatoria deben ser confirmados. Los valores precargados son \xFAnicamente de demostraci\xF3n acad\xE9mica."))), /* @__PURE__ */ React.createElement("div", { className: "category-admin-list" }, rows.map((c) => {
    const occupied = all.filter((r) => r.category === c.name && !["Cancelada", "Rechazada"].includes(r.status)).length, assigned = all.filter((r) => r.category === c.name && r.bib).length;
    return /* @__PURE__ */ React.createElement("div", { className: "category-admin", key: c.id }, /* @__PURE__ */ React.createElement("div", { className: "ca-title" }, /* @__PURE__ */ React.createElement("div", { className: "cat-icon" }, /* @__PURE__ */ React.createElement(Bike, null)), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("b", null, c.name), /* @__PURE__ */ React.createElement("small", null, c.modality)), /* @__PURE__ */ React.createElement("span", { className: "active-label" }, /* @__PURE__ */ React.createElement("i", null), " Activa")), /* @__PURE__ */ React.createElement("div", { className: "ca-config" }, /* @__PURE__ */ React.createElement("label", null, "Prefijo", /* @__PURE__ */ React.createElement("input", { disabled: !admin, value: c.prefix, onChange: (e) => update(c.id, "prefix", e.target.value.toUpperCase()) })), /* @__PURE__ */ React.createElement("label", null, "N\xFAmero inicial", /* @__PURE__ */ React.createElement("input", { disabled: !admin, type: "number", min: "1", value: c.start, onChange: (e) => update(c.id, "start", e.target.value) })), /* @__PURE__ */ React.createElement("label", null, "N\xFAmero final", /* @__PURE__ */ React.createElement("input", { disabled: !admin, type: "number", min: "1", value: c.end, onChange: (e) => update(c.id, "end", e.target.value) })), /* @__PURE__ */ React.createElement("label", null, "Cupo m\xE1ximo", /* @__PURE__ */ React.createElement("input", { disabled: !admin, type: "number", min: "1", value: c.capacity, onChange: (e) => update(c.id, "capacity", e.target.value) })), /* @__PURE__ */ React.createElement("label", null, "Edad m\xEDnima", /* @__PURE__ */ React.createElement("input", { disabled: !admin, type: "number", placeholder: "Sin regla", value: c.ageMin ?? "", onChange: (e) => update(c.id, "ageMin", e.target.value) })), /* @__PURE__ */ React.createElement("label", null, "Edad m\xE1xima", /* @__PURE__ */ React.createElement("input", { disabled: !admin, type: "number", placeholder: "Sin regla", value: c.ageMax ?? "", onChange: (e) => update(c.id, "ageMax", e.target.value) }))), /* @__PURE__ */ React.createElement("div", { className: "ca-foot" }, /* @__PURE__ */ React.createElement("span", null, occupied, " de ", c.capacity, " lugares ocupados"), /* @__PURE__ */ React.createElement("span", null, c.prefix, "-", String(c.start).padStart(3, "0"), " \u2014 ", c.prefix, "-", String(c.end).padStart(3, "0")), /* @__PURE__ */ React.createElement("span", null, assigned, " dorsales asignados \xB7 ", Math.max(0, c.end - c.start + 1 - assigned), " disponibles")));
  })));
}
function Payments({ riders, action, refresh, notify }) {
  const rows = riders.filter((r) => r.payment !== "Validado");
  return /* @__PURE__ */ React.createElement("section", { className: "content" }, /* @__PURE__ */ React.createElement("div", { className: "page-title" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("span", { className: "eyebrow" }, "CONTROL ADMINISTRATIVO"), /* @__PURE__ */ React.createElement("h1", null, "Revisi\xF3n de pagos"), /* @__PURE__ */ React.createElement("p", null, "Validaci\xF3n manual. La aplicaci\xF3n no se conecta a una pasarela bancaria."))), /* @__PURE__ */ React.createElement("div", { className: "notice" }, /* @__PURE__ */ React.createElement(Radio, { size: 18 }), /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement("b", null, "Pago por revisar"), /* @__PURE__ */ React.createElement("small", null, "Solo el responsable de pagos o la administraci\xF3n pueden validar el estado."))), /* @__PURE__ */ React.createElement("div", { className: "table-wrap" }, /* @__PURE__ */ React.createElement("table", null, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", null, "PARTICIPANTE"), /* @__PURE__ */ React.createElement("th", null, "FOLIO"), /* @__PURE__ */ React.createElement("th", null, "CATEGOR\xCDA"), /* @__PURE__ */ React.createElement("th", null, "IMPORTE"), /* @__PURE__ */ React.createElement("th", null, "REFERENCIA"), /* @__PURE__ */ React.createElement("th", null, "ESTADO"), /* @__PURE__ */ React.createElement("th", null))), /* @__PURE__ */ React.createElement("tbody", null, riders.map((r) => /* @__PURE__ */ React.createElement("tr", { key: r.id }, /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement("b", null, r.name)), /* @__PURE__ */ React.createElement("td", null, r.folio), /* @__PURE__ */ React.createElement("td", null, r.category), /* @__PURE__ */ React.createElement("td", null, money(100)), /* @__PURE__ */ React.createElement("td", null, r.reference || "\u2014"), /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement("span", { className: "payment " + (r.payment === "Validado" ? "paid" : "") }, r.payment)), /* @__PURE__ */ React.createElement("td", null, r.payment !== "Validado" && /* @__PURE__ */ React.createElement("button", { className: "btn-small", onClick: () => {
    const ref = prompt("Referencia de pago (opcional):", r.reference || "");
    if (ref !== null) action(`/riders/${r.id}/payment`, { method: "PATCH", body: JSON.stringify({ payment: "Validado", reference: ref }) }, "Pago validado");
  } }, /* @__PURE__ */ React.createElement(Check, { size: 14 }), " Validar pago")))), !riders.length && /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("td", { colSpan: "7", className: "empty" }, "No hay registros."))))), /* @__PURE__ */ React.createElement("div", { className: "fineprint" }, "Los estados de pago son validados por personal autorizado; no constituyen una conciliaci\xF3n bancaria autom\xE1tica."));
}
function Kits({ riders, action }) {
  const [query, setQuery] = useState("");
  const list = riders.filter((r) => (!query || `${r.name} ${r.folio} ${r.bib}`.toLowerCase().includes(query.toLowerCase())) && ["Dorsal asignado", "Kit/dorsal entregado"].includes(r.status));
  return /* @__PURE__ */ React.createElement("section", { className: "content" }, /* @__PURE__ */ React.createElement("div", { className: "page-title" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("span", { className: "eyebrow" }, "OPERACI\xD3N DEL EVENTO"), /* @__PURE__ */ React.createElement("h1", null, "Entrega de kits"), /* @__PURE__ */ React.createElement("p", null, "Busca al ciclista y registra una sola entrega, con hora y usuario.")), /* @__PURE__ */ React.createElement("div", { className: "kit-summary" }, /* @__PURE__ */ React.createElement("b", null, riders.filter((r) => r.kit).length), /* @__PURE__ */ React.createElement("span", null, "entregados de ", riders.length))), /* @__PURE__ */ React.createElement("div", { className: "table-tools" }, /* @__PURE__ */ React.createElement("div", { className: "search" }, /* @__PURE__ */ React.createElement(Search, { size: 17 }), /* @__PURE__ */ React.createElement("input", { value: query, onChange: (e) => setQuery(e.target.value), placeholder: "Buscar nombre, folio o dorsal" }))), /* @__PURE__ */ React.createElement("div", { className: "table-wrap" }, /* @__PURE__ */ React.createElement("table", null, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", null, "CICLISTA"), /* @__PURE__ */ React.createElement("th", null, "CATEGOR\xCDA"), /* @__PURE__ */ React.createElement("th", null, "DORSAL"), /* @__PURE__ */ React.createElement("th", null, "ESTADO"), /* @__PURE__ */ React.createElement("th", null, "ENTREGA"), /* @__PURE__ */ React.createElement("th", null))), /* @__PURE__ */ React.createElement("tbody", null, list.map((r) => /* @__PURE__ */ React.createElement("tr", { key: r.id }, /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement("b", null, r.name), /* @__PURE__ */ React.createElement("small", { className: "block muted" }, r.folio)), /* @__PURE__ */ React.createElement("td", null, r.category), /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement("b", { className: "bib" }, r.bib)), /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement(Status, { status: r.status })), /* @__PURE__ */ React.createElement("td", null, r.kit ? "Entregado" : "Pendiente"), /* @__PURE__ */ React.createElement("td", null, !r.kit && /* @__PURE__ */ React.createElement("button", { className: "btn-small", onClick: () => action(`/riders/${r.id}/checkin`, { method: "POST" }, "Entrega registrada") }, /* @__PURE__ */ React.createElement(Check, { size: 14 }), " Registrar entrega")))), !list.length && /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("td", { colSpan: "6", className: "empty" }, "No hay dorsales asignados que entregar."))))));
}
function Reports({ stats, riders, cats, download }) {
  return /* @__PURE__ */ React.createElement("section", { className: "content" }, /* @__PURE__ */ React.createElement("div", { className: "page-title" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("span", { className: "eyebrow" }, "INFORMACI\xD3N PARA EL COMIT\xC9"), /* @__PURE__ */ React.createElement("h1", null, "Reportes y resumen"), /* @__PURE__ */ React.createElement("p", null, "Consulta la fotograf\xEDa actual de inscripciones y descarga la lista general.")), /* @__PURE__ */ React.createElement("button", { className: "btn-primary", onClick: download }, /* @__PURE__ */ React.createElement(Download, { size: 16 }), " Descargar CSV")), /* @__PURE__ */ React.createElement("div", { className: "report-grid" }, [["Inscripciones", stats?.total ?? 0, "registros recibidos"], ["Confirmadas", stats?.confirmed ?? 0, "listas para preparar"], ["Pagos validados", stats?.paid ?? 0, "revisados manualmente"], ["Kits entregados", stats?.kits ?? 0, "entrega confirmada"]].map(([a, b, c]) => /* @__PURE__ */ React.createElement("div", { className: "report-card" }, /* @__PURE__ */ React.createElement("span", null, a), /* @__PURE__ */ React.createElement("b", null, b), /* @__PURE__ */ React.createElement("small", null, c)))), /* @__PURE__ */ React.createElement("div", { className: "panel report-panel" }, /* @__PURE__ */ React.createElement("div", { className: "panel-head" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h2", null, "Disponibilidad de dorsales"), /* @__PURE__ */ React.createElement("p", null, "Prefijo, rango, asignados y libres."))), /* @__PURE__ */ React.createElement("div", { className: "table-wrap" }, /* @__PURE__ */ React.createElement("table", null, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", null, "CATEGOR\xCDA"), /* @__PURE__ */ React.createElement("th", null, "RANGO CONFIGURADO"), /* @__PURE__ */ React.createElement("th", null, "ASIGNADOS"), /* @__PURE__ */ React.createElement("th", null, "DISPONIBLES"), /* @__PURE__ */ React.createElement("th", null, "OCUPACI\xD3N"))), /* @__PURE__ */ React.createElement("tbody", null, (stats?.categories || []).map((c) => /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement("b", null, c.name)), /* @__PURE__ */ React.createElement("td", null, c.bibs), /* @__PURE__ */ React.createElement("td", null, c.assigned), /* @__PURE__ */ React.createElement("td", null, Math.max(0, Number(c.bibs.split("\u2013")[1]) - Number(c.bibs.split("\u2013")[0]) + 1 - c.assigned)), /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement("div", { className: "progress report-progress" }, /* @__PURE__ */ React.createElement("i", { style: { width: `${c.capacity ? Math.min(100, c.occupied / c.capacity * 100) : 0}%` } })), c.occupied, " / ", c.capacity))))))), /* @__PURE__ */ React.createElement("div", { className: "notice" }, /* @__PURE__ */ React.createElement(FileText, { size: 18 }), /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement("b", null, "Exportaci\xF3n CSV disponible"), /* @__PURE__ */ React.createElement("small", null, "El reporte incluye folio, nombre, categor\xEDa, estados, dorsal, equipo y estado de entrega. Incluye encabezado en espa\xF1ol compatible con Excel."))));
}
function SettingsPage({ event, user, notify, installPrompt, refresh }) {
  const [password, setPassword] = useState("");
  return /* @__PURE__ */ React.createElement("section", { className: "content" }, /* @__PURE__ */ React.createElement("div", { className: "page-title" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("span", { className: "eyebrow" }, "PREFERENCIAS Y CUENTA"), /* @__PURE__ */ React.createElement("h1", null, "Configuraci\xF3n"), /* @__PURE__ */ React.createElement("p", null, "Detalles de referencia del evento y acceso del administrador."))), /* @__PURE__ */ React.createElement("div", { className: "settings-grid" }, /* @__PURE__ */ React.createElement("div", { className: "panel setting-panel" }, /* @__PURE__ */ React.createElement("h2", null, "Evento de referencia"), /* @__PURE__ */ React.createElement("p", null, "Los datos del evento vienen del caso de estudio y deben confirmarse con la organizaci\xF3n."), Object.entries({ Evento: event?.name, Fecha: event?.date, Distancia: `${event?.distance} km`, Sede: event?.venue, "Entrega de kits": event?.kitTime, "Hora de salida": event?.startTime, "Cuota anunciada": money(event?.fee || 100), "Bolsa anunciada": money(event?.prize || 5e4) }).map(([k, v]) => /* @__PURE__ */ React.createElement("div", { className: "setting-row" }, /* @__PURE__ */ React.createElement("span", null, k), /* @__PURE__ */ React.createElement("b", null, v || "\u2014"))), /* @__PURE__ */ React.createElement("div", { className: "notice small-notice" }, /* @__PURE__ */ React.createElement(ShieldCheck, { size: 17 }), /* @__PURE__ */ React.createElement("span", null, "Los importes y datos son referencias promocionales; valida la convocatoria vigente."))), /* @__PURE__ */ React.createElement("div", { className: "panel setting-panel" }, /* @__PURE__ */ React.createElement("h2", null, "Cuenta y dispositivo"), /* @__PURE__ */ React.createElement("p", null, "Sesi\xF3n iniciada como ", user?.email), /* @__PURE__ */ React.createElement("div", { className: "setting-row" }, /* @__PURE__ */ React.createElement("span", null, "Perfil"), /* @__PURE__ */ React.createElement("b", null, user?.role)), /* @__PURE__ */ React.createElement("div", { className: "setting-row" }, /* @__PURE__ */ React.createElement("span", null, "Conexi\xF3n"), /* @__PURE__ */ React.createElement("b", null, navigator.onLine ? "En l\xEDnea" : "Sin conexi\xF3n")), /* @__PURE__ */ React.createElement("div", { className: "setting-row" }, /* @__PURE__ */ React.createElement("span", null, "Aplicaci\xF3n"), /* @__PURE__ */ React.createElement("b", null, "PWA instalable")), installPrompt && /* @__PURE__ */ React.createElement("button", { className: "btn-primary full-btn", onClick: async () => {
    await installPrompt.prompt();
    notify("Solicitud de instalaci\xF3n mostrada");
  } }, "Instalar aplicaci\xF3n"), /* @__PURE__ */ React.createElement("label", { className: "password-label" }, "Nueva contrase\xF1a demo", /* @__PURE__ */ React.createElement("input", { type: "password", minLength: "8", value: password, onChange: (e) => setPassword(e.target.value), placeholder: "Al menos 8 caracteres" })), /* @__PURE__ */ React.createElement("button", { className: "btn-outline", onClick: async () => {
    try {
      await api("/config/demo-password", { method: "POST", body: JSON.stringify({ password }) });
      setPassword("");
      notify("Contrase\xF1a actualizada");
    } catch (e) {
      notify(e.message);
    }
  } }, "Cambiar contrase\xF1a"), /* @__PURE__ */ React.createElement("p", { className: "fineprint" }, "El administrador inicial del prototipo usa credenciales de demostraci\xF3n. C\xE1mbialas antes de exponer esta app a una red."))));
}
function PaymentModal({ rider, close, action }) {
  const [reference, setReference] = useState(rider?.reference || "");
  return /* @__PURE__ */ React.createElement("div", { className: "overlay", onMouseDown: (e) => e.target === e.currentTarget && close() }, /* @__PURE__ */ React.createElement("div", { className: "modal compact-modal" }, /* @__PURE__ */ React.createElement("div", { className: "modal-head" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("span", { className: "eyebrow" }, "REVISI\xD3N MANUAL"), /* @__PURE__ */ React.createElement("h2", null, "Actualizar pago"), /* @__PURE__ */ React.createElement("p", null, rider?.name, " \xB7 ", rider?.folio)), /* @__PURE__ */ React.createElement("button", { className: "icon-btn", onClick: close }, /* @__PURE__ */ React.createElement(X, null))), /* @__PURE__ */ React.createElement("label", null, "Referencia (opcional)", /* @__PURE__ */ React.createElement("input", { value: reference, onChange: (e) => setReference(e.target.value) })), /* @__PURE__ */ React.createElement("div", { className: "modal-actions" }, /* @__PURE__ */ React.createElement("button", { className: "btn-outline", onClick: close }, "Cancelar"), /* @__PURE__ */ React.createElement("button", { className: "btn-primary", onClick: () => action(`/riders/${rider.id}/payment`, { method: "PATCH", body: JSON.stringify({ payment: "Validado", reference }) }, "Pago validado manualmente") }, /* @__PURE__ */ React.createElement(Check, { size: 15 }), " Validar pago"))));
}
function ReceiptModal({ rider, event, close }) {
  if (!rider) return null;
  return /* @__PURE__ */ React.createElement("div", { className: "overlay", onMouseDown: (e) => e.target === e.currentTarget && close() }, /* @__PURE__ */ React.createElement("div", { className: "modal receipt-modal" }, /* @__PURE__ */ React.createElement("div", { className: "modal-head no-print" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("span", { className: "eyebrow" }, "COMPROBANTE DE INSCRIPCI\xD3N"), /* @__PURE__ */ React.createElement("h2", null, rider.folio)), /* @__PURE__ */ React.createElement("button", { className: "icon-btn", onClick: close }, /* @__PURE__ */ React.createElement(X, null))), /* @__PURE__ */ React.createElement("div", { className: "receipt-sheet" }, /* @__PURE__ */ React.createElement("div", { className: "receipt-brand" }, /* @__PURE__ */ React.createElement("span", { className: "receipt-emblem" }, /* @__PURE__ */ React.createElement(Bike, null)), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("b", null, "CICLO", /* @__PURE__ */ React.createElement("span", null, "REGISTRO")), /* @__PURE__ */ React.createElement("small", null, event?.name)), /* @__PURE__ */ React.createElement("b", { className: "receipt-tag" }, "COMPROBANTE")), /* @__PURE__ */ React.createElement("div", { className: "receipt-rule" }), /* @__PURE__ */ React.createElement("div", { className: "receipt-title" }, /* @__PURE__ */ React.createElement("small", null, "PARTICIPANTE REGISTRADO"), /* @__PURE__ */ React.createElement("h2", null, rider.name)), /* @__PURE__ */ React.createElement("div", { className: "receipt-data" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("small", null, "FOLIO"), /* @__PURE__ */ React.createElement("b", null, rider.folio)), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("small", null, "CATEGOR\xCDA"), /* @__PURE__ */ React.createElement("b", null, rider.category)), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("small", null, "ESTADO DE INSCRIPCI\xD3N"), /* @__PURE__ */ React.createElement(Status, { status: rider.status })), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("small", null, "ESTADO DE PAGO"), /* @__PURE__ */ React.createElement("b", null, rider.payment)), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("small", null, "DORSAL"), /* @__PURE__ */ React.createElement("b", null, rider.bib || "Pendiente de asignaci\xF3n")), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("small", null, "FECHA DE GENERACI\xD3N"), /* @__PURE__ */ React.createElement("b", null, (/* @__PURE__ */ new Date()).toLocaleDateString("es-MX")))), /* @__PURE__ */ React.createElement("div", { className: "receipt-event" }, /* @__PURE__ */ React.createElement(CalendarDays, { size: 16 }), "29 de noviembre de 2026 ", /* @__PURE__ */ React.createElement("span", null), " ", /* @__PURE__ */ React.createElement(Flag, { size: 16 }), "40 km \xB7 Z\xF3calo de Iz\xFAcar"), /* @__PURE__ */ React.createElement("p", { className: "receipt-disclaimer" }, "Este comprobante refleja el estado actual del registro en el prototipo. La solicitud recibida no confirma por s\xED sola el pago ni la participaci\xF3n oficial. Consulta los requisitos vigentes con el comit\xE9 organizador.")), /* @__PURE__ */ React.createElement("div", { className: "modal-actions no-print" }, /* @__PURE__ */ React.createElement("button", { className: "btn-outline", onClick: close }, "Cerrar"), /* @__PURE__ */ React.createElement("button", { className: "btn-primary", onClick: () => window.print() }, /* @__PURE__ */ React.createElement(FileText, { size: 15 }), " Imprimir / guardar PDF"))));
}
function PromoModal({ rider, event, close }) {
  const ref = React.useRef(null);
  useEffect(() => {
    if (!rider?.bib || !ref.current) return;
    const c = ref.current, ctx = c.getContext("2d");
    ctx.fillStyle = "#171411";
    ctx.fillRect(0, 0, 420, 600);
    ctx.fillStyle = "#d84a32";
    ctx.fillRect(0, 0, 420, 145);
    ctx.fillStyle = "#f4dfb2";
    ctx.beginPath();
    ctx.arc(350, 55, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#171411";
    ctx.font = "800 16px sans-serif";
    ctx.fillText("RETO BIKE IZ\xDACAR", 22, 34);
    ctx.font = "700 13px sans-serif";
    ctx.fillText("2026  \xB7  29 NOV  \xB7  40 KM", 22, 58);
    ctx.fillStyle = "#fffaf2";
    ctx.fillRect(22, 82, 376, 218);
    const photo = rider.photo;
    if (photo) {
      const img = new Image();
      img.onload = () => {
        const sx = (img.width - Math.min(img.width, img.height)) / 2;
        ctx.drawImage(img, sx, 0, Math.min(img.width, img.height), Math.min(img.width, img.height), 22, 82, 376, 218);
      };
      img.src = photo;
    } else {
      ctx.fillStyle = "#cfc2b2";
      ctx.fillRect(22, 82, 376, 218);
      ctx.fillStyle = "#171411";
      ctx.font = "800 82px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(rider.name?.split(" ").map((x) => x[0]).slice(0, 2).join("") || "CB", 210, 225);
      ctx.textAlign = "left";
    }
    ctx.fillStyle = "#d84a32";
    ctx.fillRect(0, 300, 420, 300);
    ctx.fillStyle = "#171411";
    ctx.beginPath();
    ctx.moveTo(0, 405);
    ctx.lineTo(420, 350);
    ctx.lineTo(420, 600);
    ctx.lineTo(0, 600);
    ctx.fill();
    ctx.fillStyle = "#f5efe5";
    ctx.font = "800 34px sans-serif";
    wrapText(ctx, rider.name?.toUpperCase() || "PARTICIPANTE", 24, 360, 372, 38);
    ctx.fillStyle = "#d84a32";
    ctx.fillRect(24, 445, 372, 96);
    ctx.fillStyle = "#fffaf2";
    ctx.font = "700 16px sans-serif";
    ctx.fillText(rider.category?.toUpperCase() || "CATEGOR\xCDA", 42, 474);
    ctx.fillStyle = "#171411";
    ctx.font = "900 52px sans-serif";
    ctx.fillText(rider.bib || "", 42, 526);
    ctx.fillStyle = "#f5efe5";
    ctx.font = "700 12px sans-serif";
    ctx.fillText(`${event?.venue || "Z\xD3CALO DE IZ\xDACAR"} \xB7 ${event?.distance || 40} KM`, 24, 580);
  }, [rider, event]);
  const download = () => {
    const a = document.createElement("a");
    a.download = `reto-bike-${rider.bib || rider.folio}.png`;
    a.href = ref.current.toDataURL("image/png");
    a.click();
  };
  return /* @__PURE__ */ React.createElement("div", { className: "overlay", onMouseDown: (e) => e.target === e.currentTarget && close() }, /* @__PURE__ */ React.createElement("div", { className: "modal promo-modal" }, /* @__PURE__ */ React.createElement("div", { className: "modal-head" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("span", { className: "eyebrow" }, "IMAGEN PERSONALIZADA"), /* @__PURE__ */ React.createElement("h2", null, "Bienvenida ciclista"), /* @__PURE__ */ React.createElement("p", null, "Fotograf\xEDa, nombre, categor\xEDa y dorsal definitivo.")), /* @__PURE__ */ React.createElement("button", { className: "icon-btn", onClick: close }, /* @__PURE__ */ React.createElement(X, null))), rider?.bib ? /* @__PURE__ */ React.createElement("canvas", { ref, width: "420", height: "600", className: "promo-canvas" }) : /* @__PURE__ */ React.createElement("div", { className: "notice" }, "La imagen solo se habilita despu\xE9s de asignar un dorsal definitivo."), /* @__PURE__ */ React.createElement("div", { className: "modal-actions" }, /* @__PURE__ */ React.createElement("button", { className: "btn-outline", onClick: close }, "Cerrar"), rider?.bib && /* @__PURE__ */ React.createElement("button", { className: "btn-primary", onClick: download }, /* @__PURE__ */ React.createElement(Download, { size: 15 }), " Descargar PNG"))));
}
function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(" ");
  let line = "";
  for (const word of words) {
    const next = line ? line + " " + word : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      ctx.fillText(line, x, y);
      y += lineHeight;
      line = word;
    } else line = next;
  }
  ctx.fillText(line, x, y);
}
function main() {
  createRoot(document.getElementById("root")).render(/* @__PURE__ */ React.createElement(App, null));
}
main();
function AuditView() {
  const [rows, setRows] = useState([]), [error2, setError] = useState("");
  useEffect(() => {
    api("/audit").then((x) => setRows(x.audit || [])).catch((e) => setError(e.message));
  }, []);
  return /* @__PURE__ */ React.createElement("section", { className: "content" }, /* @__PURE__ */ React.createElement("div", { className: "page-title" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("span", { className: "eyebrow" }, "TRAZABILIDAD ADMINISTRATIVA"), /* @__PURE__ */ React.createElement("h1", null, "Bit\xE1cora"), /* @__PURE__ */ React.createElement("p", null, "Usuario, acci\xF3n, registro y fecha de operaciones sensibles."))), error2 && /* @__PURE__ */ React.createElement("div", { className: "form-error" }, error2), /* @__PURE__ */ React.createElement("div", { className: "table-wrap" }, /* @__PURE__ */ React.createElement("table", null, /* @__PURE__ */ React.createElement("thead", null, /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("th", null, "FECHA"), /* @__PURE__ */ React.createElement("th", null, "USUARIO"), /* @__PURE__ */ React.createElement("th", null, "ACCI\xD3N"), /* @__PURE__ */ React.createElement("th", null, "REGISTRO"), /* @__PURE__ */ React.createElement("th", null, "CAMBIOS"))), /* @__PURE__ */ React.createElement("tbody", null, rows.map((r) => /* @__PURE__ */ React.createElement("tr", { key: r.id }, /* @__PURE__ */ React.createElement("td", null, new Date(r.at).toLocaleString("es-MX")), /* @__PURE__ */ React.createElement("td", null, r.actor), /* @__PURE__ */ React.createElement("td", null, r.action), /* @__PURE__ */ React.createElement("td", null, r.entity), /* @__PURE__ */ React.createElement("td", null, /* @__PURE__ */ React.createElement("small", null, JSON.stringify(r.after || r.before || {}))))), !rows.length && !error2 && /* @__PURE__ */ React.createElement("tr", null, /* @__PURE__ */ React.createElement("td", { colSpan: "5", className: "empty" }, "No hay operaciones registradas."))))));
}
function EditRider({ rider, cats, close, action }) {
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false), [photo, setPhoto] = useState(rider.photo || "");
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const f = Object.fromEntries(new FormData(e.currentTarget));
    f.photo = photo;
    try {
      await action(`/riders/${rider.id}`, { method: "PATCH", body: JSON.stringify(f) }, "Informaci\xF3n del participante actualizada");
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };
  return /* @__PURE__ */ React.createElement("div", { className: "overlay", onMouseDown: (e) => e.target === e.currentTarget && close() }, /* @__PURE__ */ React.createElement("div", { className: "modal" }, /* @__PURE__ */ React.createElement("div", { className: "modal-head" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("span", { className: "eyebrow" }, "GESTI\xD3N DEL PARTICIPANTE"), /* @__PURE__ */ React.createElement("h2", null, "Editar informaci\xF3n"), /* @__PURE__ */ React.createElement("p", null, rider.folio)), /* @__PURE__ */ React.createElement("button", { className: "icon-btn", onClick: close }, /* @__PURE__ */ React.createElement(X, null))), /* @__PURE__ */ React.createElement("form", { onSubmit: submit, className: "form-grid" }, /* @__PURE__ */ React.createElement(PhotoField, { value: photo, onChange: setPhoto }), /* @__PURE__ */ React.createElement("label", null, "Nombre completo *", /* @__PURE__ */ React.createElement("input", { name: "name", defaultValue: rider.name || "", required: true })), /* @__PURE__ */ React.createElement("label", null, "Fecha de nacimiento", /* @__PURE__ */ React.createElement("input", { name: "birth", type: "date", defaultValue: rider.birth || "" })), /* @__PURE__ */ React.createElement("label", null, "Modalidad", /* @__PURE__ */ React.createElement("select", { name: "modality", defaultValue: rider.modality || "" }, /* @__PURE__ */ React.createElement("option", null, "Varonil"), /* @__PURE__ */ React.createElement("option", null, "Femenil"))), /* @__PURE__ */ React.createElement("label", null, "Categor\xEDa", /* @__PURE__ */ React.createElement("select", { name: "category", defaultValue: rider.category || "" }, cats.map((c) => /* @__PURE__ */ React.createElement("option", { key: c.id }, c.name)))), /* @__PURE__ */ React.createElement("label", null, "Tel\xE9fono *", /* @__PURE__ */ React.createElement("input", { name: "phone", defaultValue: rider.phone || "", required: true })), /* @__PURE__ */ React.createElement("label", null, "Correo electr\xF3nico *", /* @__PURE__ */ React.createElement("input", { name: "email", type: "email", defaultValue: rider.email || "", required: true })), /* @__PURE__ */ React.createElement("label", null, "Club o equipo", /* @__PURE__ */ React.createElement("input", { name: "club", defaultValue: rider.club || "" })), /* @__PURE__ */ React.createElement("div", { className: "form-break" }, "CONTACTO DE EMERGENCIA"), /* @__PURE__ */ React.createElement("label", null, "Nombre de contacto", /* @__PURE__ */ React.createElement("input", { name: "emergencyName", defaultValue: rider.emergencyName || "" })), /* @__PURE__ */ React.createElement("label", null, "Tel\xE9fono de contacto", /* @__PURE__ */ React.createElement("input", { name: "emergencyPhone", defaultValue: rider.emergencyPhone || "" })), err && /* @__PURE__ */ React.createElement("div", { className: "form-error" }, err), /* @__PURE__ */ React.createElement("div", { className: "form-actions" }, /* @__PURE__ */ React.createElement("button", { type: "button", className: "btn-outline", onClick: close }, "Cancelar"), /* @__PURE__ */ React.createElement("button", { className: "btn-primary", disabled: busy }, /* @__PURE__ */ React.createElement(Check, { size: 15 }), " ", busy ? "Guardando\u2026" : "Guardar cambios")))));
}
function resizePhoto(file, maxSize = 900) {
  return new Promise((resolve, reject) => {
    if (!file) return resolve("");
    if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) return reject(Error("Selecciona una imagen JPG, PNG o WebP"));
    if (file.size > 8 * 1024 * 1024) return reject(Error("La fotograf\xEDa no puede superar 8 MB"));
    const reader = new FileReader();
    reader.onerror = () => reject(Error("No se pudo leer la fotograf\xEDa"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(Error("La imagen no es v\xE1lida"));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
function PhotoField({ value, onChange, label = "Fotograf\xEDa del participante", required = false }) {
  const [preview, setPreview] = useState(value || "");
  const choose = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const data = await resizePhoto(file);
      setPreview(data);
      onChange(data);
    } catch (err) {
      onChange("");
      alert(err.message);
    }
  };
  return /* @__PURE__ */ React.createElement("label", { className: "photo-field" }, label, preview && /* @__PURE__ */ React.createElement("div", { className: "photo-preview" }, /* @__PURE__ */ React.createElement("img", { src: preview, alt: "Vista previa" })), /* @__PURE__ */ React.createElement("input", { type: "file", accept: "image/jpeg,image/png,image/webp", required: required && !preview, onChange: choose }), /* @__PURE__ */ React.createElement("small", null, "JPG, PNG o WebP \xB7 m\xE1ximo 8 MB. Se mostrar\xE1 solo en piezas autorizadas."));
}
