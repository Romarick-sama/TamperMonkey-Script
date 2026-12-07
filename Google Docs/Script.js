// ==UserScript==
// @name         Google Docs Dark Mode
// @namespace    local.gdocs.darkmode
// @version      1.0
// @description  Mode sombre visuel pour Google Docs. Ne modifie PAS le document : le texte noir reste noir dans le fichier, il est juste affiché en clair chez l'utilisateur.
// @author       Romarick
// @match        https://docs.google.com/document/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  const STORAGE_KEY = 'gdocs-dark-mode-enabled';
  const ON_CLASS = 'gdocs-dark';
  const BTN_ID = 'gdocs-dark-toggle';
  const UNDO = 'invert(1) hue-rotate(180deg)';

  // Une seule feuille de style, posée une fois : basculer le mode ne fait que changer
  // une classe sur <html>, sans ajouter ni retirer d'élément dans la page.
  const CSS = `
    html.${ON_CLASS} {
      filter: invert(0.9) hue-rotate(180deg) !important;
      background: #fff !important;
    }
    html.${ON_CLASS} img,
    html.${ON_CLASS} video,
    html.${ON_CLASS} picture,
    html.${ON_CLASS} iframe,
    html.${ON_CLASS} [style*="background-image"]:not([class*="icon"]):not([class*="docs-"]) {
      filter: ${UNDO} contrast(1.05) !important;
    }
    html.${ON_CLASS} .kix-cursor-caret { border-color: #000 !important; }
    html.${ON_CLASS} #${BTN_ID} { filter: ${UNDO} !important; }

    #${BTN_ID} {
      position: fixed; bottom: 16px; left: 16px; z-index: 99999;
      width: 34px; height: 34px; border-radius: 50%;
      border: 1px solid #444; background: #2b2b2b; color: #eee;
      font-size: 16px; cursor: pointer; opacity: .6; transition: opacity .15s;
    }
    #${BTN_ID}:hover, #${BTN_ID}:focus-visible { opacity: 1; }
    @media (prefers-reduced-motion: reduce) { #${BTN_ID} { transition: none; } }
  `;

  /** Lit la préférence enregistrée (mode sombre actif par défaut). */
  function isEnabled() {
    try { return localStorage.getItem(STORAGE_KEY) !== '0'; } catch (e) { return true; }
  }

  /** Applique le mode demandé et met à jour l'icône et l'infobulle du bouton. */
  function apply(on) {
    document.documentElement.classList.toggle(ON_CLASS, on);
    const btn = document.getElementById(BTN_ID);
    if (btn) {
      btn.textContent = on ? '☀' : '☾';
      btn.title = on ? 'Mode clair (F8)' : 'Mode sombre (F8)';
      btn.setAttribute('aria-pressed', String(on));
    }
  }

  /** Inverse le mode et retient le choix pour les prochaines visites. */
  function toggle() {
    const on = !isEnabled();
    try { localStorage.setItem(STORAGE_KEY, on ? '1' : '0'); } catch (e) { /* stockage bloqué : le choix vaut pour cette page */ }
    apply(on);
    window.dispatchEvent(new Event('resize')); // pousse Docs à redessiner les images avec le bon filtre
  }

  /** Ajoute le bouton de bascule en bas à gauche. */
  function addToggleButton() {
    if (document.getElementById(BTN_ID)) return;
    const btn = document.createElement('button');
    btn.id = BTN_ID;
    btn.setAttribute('aria-label', 'Mode sombre');
    btn.addEventListener('click', toggle);
    document.body.appendChild(btn);
    apply(isEnabled());
  }

  /**
   * Docs dessine le document (images comprises) dans des <canvas> : le CSS ne peut pas
   * y viser une image. On pré-inverse donc chaque image au moment où Docs la dessine,
   * pour que l'inversion de la page la remette dans ses vraies couleurs.
   * Seules les vraies images (img, ImageBitmap) sont touchées, pas le texte ni les copies de canvas.
   */
  function keepCanvasImagesInColor() {
    const proto = CanvasRenderingContext2D.prototype;
    const drawImage = proto.drawImage;
    proto.drawImage = function (source, ...rest) {
      const isPicture = source instanceof HTMLImageElement
        || (typeof ImageBitmap !== 'undefined' && source instanceof ImageBitmap);
      if (!isPicture || !document.documentElement.classList.contains(ON_CLASS)) {
        return drawImage.call(this, source, ...rest);
      }
      const previous = this.filter;
      this.filter = (previous && previous !== 'none' ? previous + ' ' : '') + UNDO;
      try { return drawImage.call(this, source, ...rest); } finally { this.filter = previous; }
    };
  }

  const style = document.createElement('style');
  style.textContent = CSS;
  (document.head || document.documentElement).appendChild(style);
  keepCanvasImagesInColor();
  apply(isEnabled());

  window.addEventListener('keydown', (e) => {
    if (e.key === 'F8' && !e.altKey && !e.ctrlKey && !e.shiftKey) {
      e.preventDefault();
      toggle();
    }
  }, true);

  if (document.body) addToggleButton();
  else document.addEventListener('DOMContentLoaded', addToggleButton);
})();
