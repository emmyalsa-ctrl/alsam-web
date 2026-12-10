/**
 * ALSAM · Consentimiento de cookies y Google Analytics
 * --------------------------------------------------------------------------
 * - Google Analytics NO se carga hasta que la persona pulsa "Aceptar".
 * - "Rechazar" tiene el mismo peso visual que "Aceptar".
 * - La decisión se guarda en localStorage ("alsam-consent") y se puede
 *   cambiar desde el enlace "Preferencias de cookies" del pie.
 * - Si se retira la aceptación, se borran las cookies _ga de este sitio.
 * - Si config.js no tiene gaMeasurementId, no se usan cookies de análisis:
 *   el banner no aparece y el enlace del pie se oculta.
 */
(function () {
  "use strict";

  const KEY = "alsam-consent";
  const VERSION = 1;
  const cfg = window.ALSAM_CONFIG || {};
  const gaId = String(cfg.gaMeasurementId || "").trim();

  // Año del pie en páginas que no cargan main.js
  document.querySelectorAll("[data-year]").forEach((el) => { el.textContent = String(new Date().getFullYear()); });

  if (!/^G-[A-Z0-9]+$/i.test(gaId)) return;

  const read = () => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "null");
      return v && v.v === VERSION ? v : null;
    } catch (e) { return null; }
  };
  const save = (analytics) => {
    try { localStorage.setItem(KEY, JSON.stringify({ v: VERSION, analytics, fecha: new Date().toISOString() })); } catch (e) { /* sin almacenamiento */ }
  };

  /* --- Google Analytics con Consent Mode (todo denegado por defecto) ----- */
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = window.gtag || gtag;
  gtag("consent", "default", {
    analytics_storage: "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied"
  });

  let loaded = false;
  const loadAnalytics = () => {
    gtag("consent", "update", { analytics_storage: "granted" });
    if (loaded) return;
    loaded = true;
    const s = document.createElement("script");
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
    document.head.appendChild(s);
    gtag("js", new Date());
    gtag("config", gaId, { allow_google_signals: false, allow_ad_personalization_signals: false });
  };

  const removeAnalytics = () => {
    gtag("consent", "update", { analytics_storage: "denied" });
    window[`ga-disable-${gaId}`] = true;
    const host = location.hostname;
    const domains = ["", host, `.${host}`, `.${host.split(".").slice(-2).join(".")}`];
    document.cookie.split(";").map((c) => c.split("=")[0].trim())
      .filter((n) => n === "_ga" || n.startsWith("_ga_") || n === "_gid")
      .forEach((n) => domains.forEach((d) => {
        document.cookie = `${n}=; Max-Age=0; path=/${d ? `; domain=${d}` : ""}`;
      }));
  };

  /* --- Banner ------------------------------------------------------------ */
  const privacyHref = "aviso-de-privacidad.html#cookies";
  const banner = document.createElement("section");
  banner.className = "consent";
  banner.setAttribute("role", "dialog");
  banner.setAttribute("aria-live", "polite");
  banner.setAttribute("aria-labelledby", "consent-title");
  banner.hidden = true;
  banner.innerHTML = `
    <div class="consent__text">
      <p class="consent__title" id="consent-title">Tu privacidad</p>
      <p>Usamos cookies de análisis (Google Analytics) para saber cómo se usa el sitio y mejorarlo. Solo se activan si las aceptas. Más información en el <a href="${privacyHref}">Aviso de privacidad</a>.</p>
    </div>
    <div class="consent__actions">
      <button type="button" class="consent__btn" data-consent="reject">Rechazar</button>
      <button type="button" class="consent__btn consent__btn--accept" data-consent="accept">Aceptar</button>
    </div>`;

  const show = () => { banner.hidden = false; requestAnimationFrame(() => banner.classList.add("is-in")); };
  const hide = () => { banner.classList.remove("is-in"); banner.hidden = true; };

  banner.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-consent]");
    if (!btn) return;
    const accepted = btn.dataset.consent === "accept";
    save(accepted);
    if (accepted) loadAnalytics(); else removeAnalytics();
    hide();
  });

  const start = () => {
    document.body.appendChild(banner);
    document.querySelectorAll("[data-consent-open]").forEach((b) => {
      b.hidden = false;
      b.addEventListener("click", () => { show(); banner.querySelector("[data-consent='reject']").focus(); });
    });
    const choice = read();
    if (!choice) show();
    else if (choice.analytics) loadAnalytics();
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
