
/* Kanal-Radio Amels – zentrale Seitenauswahl und HTML-Includes */
(async function () {
  "use strict";

  const root = new URL("../", document.currentScript?.src || document.baseURI);
  const status = document.getElementById("app-status");
  const DAILY_ID = "PLMZg6wklIG4I";

  const params = new URLSearchParams(window.location.search);
  const hasList = params.has("list");
  const requestedId = hasList ? (params.get("list") || "").trim() : DAILY_ID;
  const playlistIdPattern = /^[A-Za-z0-9_-]{5,100}$/;

  /* =========================================
     Share-Links für WhatsApp
     ========================================= */

  const SHARE_BASE =
    "https://kanalamels.github.io/KanalRadioAmelsDaily/share/";

  const SHARE_PAGES = {
    "1960th_radio": "1960th_radio.html",
    "1970th_radio": "1970th_radio.html",
    "1970th_rock": "1970th_rock.html",
    "1975th_radio": "1975th_radio.html",
    "1990th_radio": "1990th_radio.html",
    "1990th_dance": "1990th_dance.html",
    "2000th_radio": "2000th_radio.html",
    "2000th_dance": "2000th_dance.html",
    "2010th_radio": "2010th_radio.html",
    "2010th_dance": "2010th_dance.html"
  };

  async function copyToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }

    /* Ersatz für Browser ohne Clipboard-API */
    const input = document.createElement("textarea");

    input.value = text;
    input.setAttribute("readonly", "");
    input.style.position = "fixed";
    input.style.left = "-9999px";

    document.body.appendChild(input);

    input.select();

    const copied = document.execCommand("copy");

    document.body.removeChild(input);

    if (!copied) {
      throw new Error("Zwischenablage nicht verfügbar.");
    }
  }

  function initializeShareButton(isDaily, playlistName) {
    const button = document.getElementById("radio-share-button");

    if (!button) {
      console.warn("Teilen-Button nicht gefunden.");
      return;
    }

    const shareFile = isDaily
      ? "daily.html"
      : SHARE_PAGES[playlistName];

    if (!shareFile) {
      console.warn("Keine Share-Seite vorhanden:", playlistName);

      button.disabled = true;
      button.title = "Kein Share-Link verfügbar";
      button.setAttribute(
        "aria-label",
        "Kein Share-Link verfügbar"
      );

      return;
    }

    const shareUrl = SHARE_BASE + shareFile;

    let feedbackTimeout = null;

    button.title = "Link kopieren";
    button.setAttribute("aria-label", "Link kopieren");

    button.addEventListener("click", async function () {
      try {
        await copyToClipboard(shareUrl);

        button.title = "Link kopiert!";
        button.setAttribute(
          "aria-label",
          "Link kopiert!"
        );

        /* Kleine sichtbare Bestätigung */
        let feedback = document.getElementById(
          "radio-share-feedback"
        );

        if (!feedback) {
          feedback = document.createElement("span");
          feedback.id = "radio-share-feedback";

          feedback.setAttribute("role", "status");
          feedback.setAttribute("aria-live", "polite");

          feedback.style.position = "fixed";
          feedback.style.left = "50%";
          feedback.style.bottom = "24px";
          feedback.style.transform = "translateX(-50%)";
          feedback.style.zIndex = "9999";
          feedback.style.padding = "10px 16px";
          feedback.style.borderRadius = "10px";
          feedback.style.background = "#facc15";
          feedback.style.color = "#111827";
          feedback.style.fontWeight = "bold";
          feedback.style.boxShadow =
            "0 4px 15px rgba(0, 0, 0, 0.3)";

          document.body.appendChild(feedback);
        }

        feedback.textContent = "✓ Link kopiert!";
        feedback.hidden = false;

        if (feedbackTimeout) {
          clearTimeout(feedbackTimeout);
        }

        feedbackTimeout = setTimeout(function () {
          feedback.hidden = true;

          button.title = "Link kopieren";
          button.setAttribute(
            "aria-label",
            "Link kopieren"
          );
        }, 2000);

      } catch (error) {
        console.error(
          "Share-Link konnte nicht kopiert werden:",
          error
        );

        button.title = "Kopieren fehlgeschlagen";
        button.setAttribute(
          "aria-label",
          "Kopieren fehlgeschlagen"
        );

        alert(
          "Der Link konnte nicht automatisch kopiert werden.\n\n" +
          shareUrl
        );
      }
    });
  }

  /* =========================================
     Bestehender Seitenaufbau
     ========================================= */

  async function readText(filename) {
    const response = await fetch(
      new URL(filename, root),
      { cache: "no-store" }
    );

    if (!response.ok) {
      throw new Error(filename + ": HTTP " + response.status);
    }

    return response.text();
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      const script = document.createElement("script");

      script.src = new URL(src, root).href;

      script.onload = resolve;

      script.onerror = () => reject(
        new Error(
          "JavaScript konnte nicht geladen werden: " + src
        )
      );

      document.body.appendChild(script);
    });
  }

  try {
    if (!playlistIdPattern.test(requestedId)) {
      throw new Error("Ungültiger Playlist-Link.");
    }

    const [metadataText, header, menu, footer] =
      await Promise.all([
        readText("json/playlist-metadata.json"),
        readText("index-header.html"),
        readText("index-menu.html"),
        readText("index-footer.html")
      ]);

    const catalog = JSON.parse(metadataText).playlists;

    if (!catalog || !catalog[requestedId]) {
      throw new Error(
        "Playlist nicht in playlist-metadata.json gefunden: " +
        requestedId
      );
    }

    const entry = catalog[requestedId];
    const isDaily = !hasList;

    window.radioIsDaily = isDaily;
    window.radioCatalog = catalog;

    window.radioConfig = {
      kanal: isDaily ? "Daily" : entry.name,
      playlist: requestedId
    };

    document.getElementById("index-header").innerHTML = header;
    document.getElementById("index-footer").innerHTML = footer;

    /* Menü wird von menu.js in denselben Container geladen.
       'menu' ist vorab geladen, damit fehlende Includes früh auffallen. */

    if (!menu.includes("menu-dropdown")) {
      throw new Error("Menüvorlage ungültig.");
    }

    const coverName = isDaily
      ? "radiocover_daily.png"
      : "radiocover_" + entry.name + ".png";

    const cover = document.getElementById("radio-cover");

    cover.src = new URL("img/" + coverName, root).href;

    cover.alt =
      "Kanal-Radio Amels " +
      (isDaily ? "Daily" : entry.name) +
      " Titelbild";

    cover.onerror = function () {
      console.warn("Coverbild fehlt:", coverName);
    };

    /* YouTube-Button mit aktueller Playlist verknüpfen */
    document.getElementById("youtube-playlist-link").href =
      "https://www.youtube.com/playlist?list=" +
      encodeURIComponent(requestedId);

    /* Teilen-Button mit passender Share-Seite verknüpfen */
    initializeShareButton(isDaily, entry.name);

    document.title =
      "Kanal-Radio Amels " +
      (isDaily ? "Daily" : entry.name);

    document.getElementById("radio-main").hidden = false;
    status.hidden = true;

    /* Das Menüscript wird nach dem DOM-Aufbau geladen.
       Es benötigt DOMContentLoaded; dieser ist wegen
       defer bereits eingetreten. */

    await loadScript("javascript/menu.js");
    await loadScript("javascript/radio.js");
    await loadScript("https://www.youtube.com/iframe_api");

  } catch (error) {
    console.error(
      "Kanal-Radio: Seitenaufbau fehlgeschlagen:",
      error
    );

    status.textContent = "⚠️ " + error.message;
    status.hidden = false;
  }
})();
