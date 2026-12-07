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
  const STYLE_ID = 'gdocs-dark-mode-style';

  const FILTER = 'invert(0.9) hue-rotate(180deg)';
  const UNDO = 'invert(1) hue-rotate(180deg)';

  const CSS = `
    html {
      filter: ${FILTER} !important;
      background: #fff !important;
    }

    /* Images, avatars, videos : on les remet a l'endroit */
    img,
    video,
    picture,
    iframe,
    [style*="background-image"]:not([class*="icon"]):not([class*="docs-"]) {
      filter: ${UNDO} contrast(1.05) !important;
    }

    /* Curseur de texte bien visible */
    .kix-cursor-caret {
      border-color: #000 !important;
    }

    /* Bouton du script : pas inverse */
    #gdocs-dark-toggle {
      filter: ${UNDO} !important;
    }
  `;

  function isEnabled() {
    try { return localStorage.getItem(STORAGE_KEY) !== '0'; } catch (e) { return true; }
  }

  function setEnabled(on) {
    try { localStorage.setItem(STORAGE_KEY, on ? '1' : '0'); } catch (e) { /* ignore */ }
    apply(on);
  }

  function apply(on) {
    let style = document.getElementById(STYLE_ID);
    if (on) {
      if (!style) {
        style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = CSS;
        (document.head || document.documentElement).appendChild(style);
      }
    } else if (style) {
      style.remove();
    }
    const btn = document.getElementById('gdocs-dark-toggle');
    if (btn) {
      btn.textContent = on ? '☀' : '☾';
      btn.title = on ? 'Mode clair (Alt+D)' : 'Mode sombre (Alt+D)';
    }
  }

  function addToggleButton() {
    if (document.getElementById('gdocs-dark-toggle')) return;
    const btn = document.createElement('button');
    btn.id = 'gdocs-dark-toggle';
    Object.assign(btn.style, {
      position: 'fixed', bottom: '16px', left: '16px', zIndex: 99999,
      width: '34px', height: '34px', borderRadius: '50%',
      border: '1px solid #444', background: '#2b2b2b', color: '#eee',
      fontSize: '16px', cursor: 'pointer', opacity: '0.6',
      transition: 'opacity .15s'
    });
    btn.addEventListener('mouseenter', () => { btn.style.opacity = '1'; });
    btn.addEventListener('mouseleave', () => { btn.style.opacity = '0.6'; });
    btn.addEventListener('click', () => setEnabled(!isEnabled()));
    document.body.appendChild(btn);
    apply(isEnabled());
  }

  window.addEventListener('keydown', (e) => {
    if (e.altKey && !e.ctrlKey && !e.shiftKey && e.code === 'KeyD') {
      e.preventDefault();
      setEnabled(!isEnabled());
    }
  }, true);

  apply(isEnabled());
  if (document.body) addToggleButton();
  else document.addEventListener('DOMContentLoaded', addToggleButton);
})();
