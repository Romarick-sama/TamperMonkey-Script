// ==UserScript==
// @name         UCA ENT - Personnalisation
// @namespace    https://ent.uca.fr/
// @version      1.0
// @description  Personnalise l'affichage de l'ENT UCA : fond d'écran, raccourcis glisser-déposer, remplacement d'images, 100% côté client et aucune modification possible côté serveur.
// @author       Romarick
// @match        https://ent.uca.fr/*
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_addStyle
// @grant        GM_registerMenuCommand
// @run-at       document-end
// ==/UserScript==

(function () {
    'use strict';

    const STORAGE_KEY = 'uca-ent-customizer-config';

    const DEFAULT_CONFIG = {
        wallpaper: {
            enabled: false,
            url: null
        },
        shortcuts: [
            // { id, label, url, icon, xPct, yPct }
        ],
        images: {
            logo: null,
            avatar: null
        }
    };

    function loadConfig() {
        try {
            const raw = GM_getValue(STORAGE_KEY, null);
            if (!raw) return structuredClone(DEFAULT_CONFIG);
            const parsed = JSON.parse(raw);
            // fusion défensive avec les valeurs par défaut (au cas où le schéma évolue)
            return {
                wallpaper: { ...DEFAULT_CONFIG.wallpaper, ...(parsed.wallpaper || {}) },
                shortcuts: Array.isArray(parsed.shortcuts) ? parsed.shortcuts : [],
                images: { ...DEFAULT_CONFIG.images, ...(parsed.images || {}) }
            };
        } catch (e) {
            console.error('[UCA Customizer] Erreur de lecture config', e);
            return structuredClone(DEFAULT_CONFIG);
        }
    }

    function saveConfig(config) {
        GM_setValue(STORAGE_KEY, JSON.stringify(config));
    }

    let config = loadConfig();

    GM_addStyle(`
        #uca-custom-wallpaper {
            position: fixed;
            inset: 0;
            z-index: -1;
            background-size: cover;
            background-position: center;
            background-repeat: no-repeat;
            pointer-events: none;
        }

        #uca-shortcuts-layer {
            position: fixed;
            inset: 0;
            z-index: 5;
            pointer-events: none;
        }

        .uca-shortcut {
            position: fixed;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            width: 72px;
            height: 80px;
            transform: translate(-50%, -50%);
            pointer-events: auto;
            cursor: pointer;
            user-select: none;
            text-decoration: none;
            color: #fff;
            text-shadow: 0 1px 3px rgba(0,0,0,.7);
            font-size: 12px;
            text-align: center;
            border-radius: 12px;
            transition: background-color .15s ease;
        }
        .uca-shortcut:hover {
            background-color: rgba(255,255,255,0.15);
        }
        .uca-shortcut .uca-shortcut-icon {
            width: 40px;
            height: 40px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 28px;
            margin-bottom: 4px;
            border-radius: 10px;
            background: rgba(255,255,255,0.12);
            backdrop-filter: blur(2px);
            overflow: hidden;
        }
        .uca-shortcut .uca-shortcut-icon img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            border-radius: 10px;
        }
        .uca-shortcut-label {
            max-width: 72px;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
        body.uca-edit-mode .uca-shortcut {
            cursor: grab;
            outline: 2px dashed rgba(255,255,255,0.6);
            background-color: rgba(0,0,0,0.15);
        }
        body.uca-edit-mode .uca-shortcut:active {
            cursor: grabbing;
        }
        body.uca-edit-mode .uca-shortcut .uca-shortcut-delete {
            display: flex;
        }
        .uca-shortcut-delete {
            display: none;
            position: absolute;
            top: -6px;
            right: 0px;
            width: 20px;
            height: 20px;
            border-radius: 50%;
            background: #d60550;
            color: #fff;
            align-items: center;
            justify-content: center;
            font-size: 14px;
            font-weight: bold;
            line-height: 1;
            pointer-events: auto;
        }

        /* Bouton flottant d'ouverture des réglages */
        #uca-customizer-fab {
            position: fixed;
            bottom: 20px;
            right: 20px;
            width: 52px;
            height: 52px;
            border-radius: 50%;
            background: #006D82;
            color: #fff;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 24px;
            box-shadow: 0 4px 14px rgba(0,0,0,0.35);
            cursor: pointer;
            z-index: 100000;
            border: none;
        }
        #uca-customizer-fab:hover { background: #00505f; }
        #uca-customizer-fab.uca-fab-exit {
            background: #198754;
        }
        #uca-customizer-fab.uca-fab-exit:hover {
            background: #146c43;
        }

        /* Bandeau mode édition */
        #uca-edit-banner {
            position: fixed;
            top: 0;
            left: 50%;
            transform: translateX(-50%);
            background: #006D82;
            color: #fff;
            padding: 8px 20px;
            border-radius: 0 0 12px 12px;
            z-index: 100000;
            display: none;
            align-items: center;
            gap: 12px;
            font-family: Barlow, Arial, sans-serif;
            font-size: 14px;
            box-shadow: 0 4px 14px rgba(0,0,0,0.35);
        }
        #uca-edit-banner button {
            background: #fff;
            color: #006D82;
            border: none;
            border-radius: 8px;
            padding: 4px 12px;
            cursor: pointer;
            font-weight: 700;
        }
        body.uca-edit-mode #uca-edit-banner { display: flex; }

        /* Panneau de réglages */
        #uca-customizer-overlay {
            position: fixed;
            inset: 0;
            background: rgba(0,0,0,0.5);
            z-index: 100001;
            display: none;
            align-items: center;
            justify-content: center;
            font-family: Barlow, Arial, sans-serif;
        }
        #uca-customizer-overlay.open { display: flex; }
        #uca-customizer-panel {
            background: #fff;
            width: min(560px, 92vw);
            max-height: 85vh;
            border-radius: 16px;
            overflow: hidden;
            display: flex;
            flex-direction: column;
            box-shadow: 0 10px 40px rgba(0,0,0,0.4);
        }
        #uca-customizer-panel header {
            background: #006D82;
            color: #fff;
            padding: 16px 20px;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        #uca-customizer-panel header h2 {
            margin: 0;
            font-size: 18px;
        }
        #uca-customizer-panel header button {
            background: transparent;
            border: none;
            color: #fff;
            font-size: 22px;
            cursor: pointer;
        }
        .uca-tabs {
            display: flex;
            border-bottom: 1px solid #DFDFDF;
        }
        .uca-tab {
            flex: 1;
            padding: 12px;
            text-align: center;
            cursor: pointer;
            font-weight: 700;
            color: #6D6D6C;
            border-bottom: 3px solid transparent;
        }
        .uca-tab.active {
            color: #006D82;
            border-bottom-color: #006D82;
        }
        .uca-tab-content {
            padding: 20px;
            overflow-y: auto;
        }
        .uca-tab-pane { display: none; }
        .uca-tab-pane.active { display: block; }
        .uca-field { margin-bottom: 16px; }
        .uca-field label {
            display: block;
            font-weight: 700;
            margin-bottom: 6px;
            font-size: 13px;
            color: #3D3D3C;
        }
        .uca-field input[type="text"],
        .uca-field input[type="url"] {
            width: 100%;
            padding: 8px 12px;
            border: 1px solid #CACAC9;
            border-radius: 8px;
            box-sizing: border-box;
            font-size: 14px;
        }
        .uca-row { display: flex; gap: 10px; }
        .uca-row > * { flex: 1; }
        .uca-btn {
            background: #006D82;
            color: #fff;
            border: none;
            border-radius: 8px;
            padding: 8px 16px;
            font-weight: 700;
            cursor: pointer;
            font-size: 13px;
        }
        .uca-btn.secondary {
            background: #EFEFEF;
            color: #3D3D3C;
        }
        .uca-btn.danger {
            background: #d60550;
        }
        .uca-preview-img {
            max-width: 100%;
            max-height: 140px;
            border-radius: 8px;
            display: block;
            margin-top: 8px;
        }
        .uca-shortcut-list-item {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 8px;
            border: 1px solid #EFEFEF;
            border-radius: 8px;
            margin-bottom: 8px;
        }
        .uca-shortcut-list-item .name { flex: 1; font-size: 14px; }
        .uca-shortcut-list-item .name small { display:block; color:#878786; }
    `);

    let wallpaperEl = null;

    function applyWallpaper() {
        if (!wallpaperEl) {
            wallpaperEl = document.createElement('div');
            wallpaperEl.id = 'uca-custom-wallpaper';
            document.body.prepend(wallpaperEl);
        }
        if (config.wallpaper.enabled && config.wallpaper.url) {
            wallpaperEl.style.backgroundImage = `url("${config.wallpaper.url}")`;
            wallpaperEl.style.display = 'block';
        } else {
            wallpaperEl.style.display = 'none';
        }
    }

    let shortcutsLayer = null;
    let editMode = false;

    function renderShortcuts() {
        if (!shortcutsLayer) {
            shortcutsLayer = document.createElement('div');
            shortcutsLayer.id = 'uca-shortcuts-layer';
            document.body.appendChild(shortcutsLayer);
        }
        shortcutsLayer.innerHTML = '';

        config.shortcuts.forEach(shortcut => {
            const a = document.createElement('a');
            a.className = 'uca-shortcut';
            a.dataset.id = shortcut.id;
            a.style.left = shortcut.xPct + '%';
            a.style.top = shortcut.yPct + '%';
            a.href = shortcut.url;
            a.target = '_self';

            const iconWrap = document.createElement('div');
            iconWrap.className = 'uca-shortcut-icon';
            if (shortcut.icon && /^(https?:\/\/|data:image\/)/i.test(shortcut.icon)) {
                const img = document.createElement('img');
                img.src = shortcut.icon;
                iconWrap.appendChild(img);
            } else {
                iconWrap.textContent = shortcut.icon || '🔗';
            }
            a.appendChild(iconWrap);

            const label = document.createElement('div');
            label.className = 'uca-shortcut-label';
            label.textContent = shortcut.label;
            a.appendChild(label);

            const del = document.createElement('span');
            del.className = 'uca-shortcut-delete';
            del.textContent = '×';
            del.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                config.shortcuts = config.shortcuts.filter(s => s.id !== shortcut.id);
                saveConfig(config);
                renderShortcuts();
                renderShortcutList();
            });
            a.appendChild(del);

            attachDrag(a, shortcut);

            shortcutsLayer.appendChild(a);
        });
    }

    function attachDrag(el, shortcut) {
        let dragging = false;

        el.addEventListener('pointerdown', (e) => {
            if (!editMode) return;
            e.preventDefault();
            dragging = true;
            el.setPointerCapture(e.pointerId);
        });

        el.addEventListener('pointermove', (e) => {
            if (!dragging) return;
            const xPct = (e.clientX / window.innerWidth) * 100;
            const yPct = (e.clientY / window.innerHeight) * 100;
            el.style.left = xPct + '%';
            el.style.top = yPct + '%';
        });

        el.addEventListener('pointerup', (e) => {
            if (!dragging) return;
            dragging = false;
            const xPct = (e.clientX / window.innerWidth) * 100;
            const yPct = (e.clientY / window.innerHeight) * 100;
            shortcut.xPct = Math.max(0, Math.min(100, xPct));
            shortcut.yPct = Math.max(0, Math.min(100, yPct));
            saveConfig(config);
        });

        el.addEventListener('click', (e) => {
            if (editMode) e.preventDefault();
        });
    }

    let fabEl = null;

    function setEditMode(on) {
        editMode = on;
        document.body.classList.toggle('uca-edit-mode', on);
        updateFabAppearance();
    }

    function updateFabAppearance() {
        if (!fabEl) return;
        if (editMode) {
            fabEl.innerHTML = '✅';
            fabEl.title = 'Quitter le mode édition';
            fabEl.classList.add('uca-fab-exit');
        } else {
            fabEl.innerHTML = '🎨';
            fabEl.title = 'Personnaliser l\'ENT';
            fabEl.classList.remove('uca-fab-exit');
        }
    }

    function applyImageReplacements() {
        if (config.images.logo) {
            document.querySelectorAll('img[src*="logo_uca_mini_light"]').forEach(img => {
                img.src = config.images.logo;
            });
        }
        if (config.images.avatar) {
            document.querySelectorAll('img#userImage, img[src*="/core/menu/photo/"]').forEach(img => {
                img.src = config.images.avatar;
            });
        }
    }

    const observer = new MutationObserver(() => applyImageReplacements());
    observer.observe(document.documentElement, { childList: true, subtree: true });

    function buildPanel() {
        const overlay = document.createElement('div');
        overlay.id = 'uca-customizer-overlay';
        overlay.innerHTML = `
            <div id="uca-customizer-panel">
                <header>
                    <h2>Personnalisation ENT</h2>
                    <button id="uca-close-panel" aria-label="Fermer">×</button>
                </header>
                <div class="uca-tabs">
                    <div class="uca-tab active" data-tab="wallpaper">Fond d'écran</div>
                    <div class="uca-tab" data-tab="shortcuts">Raccourcis</div>
                    <div class="uca-tab" data-tab="images">Images</div>
                </div>
                <div class="uca-tab-content">
                    <div class="uca-tab-pane active" data-pane="wallpaper">
                        <div class="uca-field">
                            <label>URL de l'image</label>
                            <input type="url" id="uca-wallpaper-url" placeholder="https://...">
                        </div>
                        <div class="uca-field">
                            <label>Ou choisir un fichier</label>
                            <input type="file" id="uca-wallpaper-file" accept="image/*">
                        </div>
                        <img id="uca-wallpaper-preview" class="uca-preview-img" style="display:none;">
                        <div class="uca-row" style="margin-top:12px;">
                            <button class="uca-btn" id="uca-wallpaper-apply">Appliquer</button>
                            <button class="uca-btn secondary" id="uca-wallpaper-remove">Retirer</button>
                        </div>
                    </div>
                    <div class="uca-tab-pane" data-pane="shortcuts">
                        <div class="uca-field">
                            <label>Nom du raccourci</label>
                            <input type="text" id="uca-shortcut-label" placeholder="Ex : Moodle">
                        </div>
                        <div class="uca-field">
                            <label>Lien</label>
                            <input type="url" id="uca-shortcut-url" placeholder="https://...">
                        </div>
                        <div class="uca-field">
                            <label>Icône (emoji, URL d'image, ou fichier)</label>
                            <input type="text" id="uca-shortcut-icon" placeholder="📘 ou https://...">
                            <input type="file" id="uca-shortcut-icon-file" accept="image/*" style="margin-top:6px;">
                            <img id="uca-shortcut-icon-preview" class="uca-preview-img" style="display:none; max-height:60px;">
                        </div>
                        <button class="uca-btn" id="uca-shortcut-add">Ajouter le raccourci</button>
                        <hr style="margin:16px 0; border-color:#EFEFEF;">
                        <button class="uca-btn secondary" id="uca-toggle-edit">Activer le mode édition (glisser-déposer)</button>
                        <div id="uca-shortcut-list" style="margin-top:14px;"></div>
                    </div>
                    <div class="uca-tab-pane" data-pane="images">
                        <div class="uca-field">
                            <label>Remplacer le logo UCA</label>
                            <input type="url" id="uca-logo-url" placeholder="https://...">
                            <input type="file" id="uca-logo-file" accept="image/*" style="margin-top:6px;">
                            <img id="uca-logo-preview" class="uca-preview-img" style="display:none; max-height:60px;">
                            <div class="uca-row" style="margin-top:8px;">
                                <button class="uca-btn" id="uca-logo-apply">Appliquer</button>
                                <button class="uca-btn secondary" id="uca-logo-remove">Retirer</button>
                            </div>
                        </div>
                        <div class="uca-field">
                            <label>Remplacer ma photo de profil</label>
                            <input type="url" id="uca-avatar-url" placeholder="https://...">
                            <input type="file" id="uca-avatar-file" accept="image/*" style="margin-top:6px;">
                            <img id="uca-avatar-preview" class="uca-preview-img" style="display:none; max-height:60px;">
                            <div class="uca-row" style="margin-top:8px;">
                                <button class="uca-btn" id="uca-avatar-apply">Appliquer</button>
                                <button class="uca-btn secondary" id="uca-avatar-remove">Retirer</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(overlay);

        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) overlay.classList.remove('open');
        });
        overlay.querySelector('#uca-close-panel').addEventListener('click', () => {
            overlay.classList.remove('open');
        });

        overlay.querySelectorAll('.uca-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                overlay.querySelectorAll('.uca-tab').forEach(t => t.classList.remove('active'));
                overlay.querySelectorAll('.uca-tab-pane').forEach(p => p.classList.remove('active'));
                tab.classList.add('active');
                overlay.querySelector(`.uca-tab-pane[data-pane="${tab.dataset.tab}"]`).classList.add('active');
            });
        });

        const wallpaperUrlInput = overlay.querySelector('#uca-wallpaper-url');
        const wallpaperFileInput = overlay.querySelector('#uca-wallpaper-file');
        const wallpaperPreview = overlay.querySelector('#uca-wallpaper-preview');

        let pendingWallpaperDataUrl = null;

        function showWallpaperPreview(src) {
            wallpaperPreview.src = src;
            wallpaperPreview.style.display = 'block';
        }

        if (config.wallpaper.url) {
            wallpaperUrlInput.value = config.wallpaper.url.startsWith('data:') ? '' : config.wallpaper.url;
            showWallpaperPreview(config.wallpaper.url);
        }

        wallpaperUrlInput.addEventListener('input', () => {
            pendingWallpaperDataUrl = null;
            if (wallpaperUrlInput.value) showWallpaperPreview(wallpaperUrlInput.value);
        });

        wallpaperFileInput.addEventListener('change', () => {
            const file = wallpaperFileInput.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
                pendingWallpaperDataUrl = reader.result;
                showWallpaperPreview(pendingWallpaperDataUrl);
            };
            reader.readAsDataURL(file);
        });

        overlay.querySelector('#uca-wallpaper-apply').addEventListener('click', () => {
            const url = pendingWallpaperDataUrl || wallpaperUrlInput.value.trim();
            if (!url) return;
            config.wallpaper.enabled = true;
            config.wallpaper.url = url;
            saveConfig(config);
            applyWallpaper();
        });

        overlay.querySelector('#uca-wallpaper-remove').addEventListener('click', () => {
            config.wallpaper.enabled = false;
            config.wallpaper.url = null;
            pendingWallpaperDataUrl = null;
            wallpaperUrlInput.value = '';
            wallpaperPreview.style.display = 'none';
            saveConfig(config);
            applyWallpaper();
        });

        let pendingShortcutIconDataUrl = null;
        const shortcutIconInput = overlay.querySelector('#uca-shortcut-icon');
        const shortcutIconFile = overlay.querySelector('#uca-shortcut-icon-file');
        const shortcutIconPreview = overlay.querySelector('#uca-shortcut-icon-preview');

        shortcutIconInput.addEventListener('input', () => {
            pendingShortcutIconDataUrl = null;
            shortcutIconFile.value = '';
            shortcutIconPreview.style.display = 'none';
        });

        shortcutIconFile.addEventListener('change', () => {
            const file = shortcutIconFile.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
                pendingShortcutIconDataUrl = reader.result;
                shortcutIconInput.value = '';
                shortcutIconPreview.src = pendingShortcutIconDataUrl;
                shortcutIconPreview.style.display = 'block';
            };
            reader.readAsDataURL(file);
        });

        overlay.querySelector('#uca-shortcut-add').addEventListener('click', () => {
            const label = overlay.querySelector('#uca-shortcut-label').value.trim();
            const url = overlay.querySelector('#uca-shortcut-url').value.trim();
            const icon = pendingShortcutIconDataUrl || shortcutIconInput.value.trim();
            if (!label || !url) return;

            config.shortcuts.push({
                id: 'sc-' + Date.now(),
                label,
                url,
                icon: icon || '🔗',
                xPct: 50,
                yPct: 50
            });
            saveConfig(config);
            renderShortcuts();
            renderShortcutList();

            overlay.querySelector('#uca-shortcut-label').value = '';
            overlay.querySelector('#uca-shortcut-url').value = '';
            shortcutIconInput.value = '';
            shortcutIconFile.value = '';
            shortcutIconPreview.style.display = 'none';
            pendingShortcutIconDataUrl = null;
        });

        overlay.querySelector('#uca-toggle-edit').addEventListener('click', () => {
            setEditMode(!editMode);
            overlay.classList.remove('open');
        });

        const logoInput = overlay.querySelector('#uca-logo-url');
        const logoFile = overlay.querySelector('#uca-logo-file');
        const logoPreview = overlay.querySelector('#uca-logo-preview');
        const avatarInput = overlay.querySelector('#uca-avatar-url');
        const avatarFile = overlay.querySelector('#uca-avatar-file');
        const avatarPreview = overlay.querySelector('#uca-avatar-preview');

        let pendingLogoDataUrl = null;
        let pendingAvatarDataUrl = null;

        if (config.images.logo) {
            if (config.images.logo.startsWith('data:')) {
                logoPreview.src = config.images.logo;
                logoPreview.style.display = 'block';
            } else {
                logoInput.value = config.images.logo;
            }
        }
        if (config.images.avatar) {
            if (config.images.avatar.startsWith('data:')) {
                avatarPreview.src = config.images.avatar;
                avatarPreview.style.display = 'block';
            } else {
                avatarInput.value = config.images.avatar;
            }
        }

        logoInput.addEventListener('input', () => {
            pendingLogoDataUrl = null;
            logoFile.value = '';
            logoPreview.style.display = 'none';
        });
        logoFile.addEventListener('change', () => {
            const file = logoFile.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
                pendingLogoDataUrl = reader.result;
                logoInput.value = '';
                logoPreview.src = pendingLogoDataUrl;
                logoPreview.style.display = 'block';
            };
            reader.readAsDataURL(file);
        });

        avatarInput.addEventListener('input', () => {
            pendingAvatarDataUrl = null;
            avatarFile.value = '';
            avatarPreview.style.display = 'none';
        });
        avatarFile.addEventListener('change', () => {
            const file = avatarFile.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
                pendingAvatarDataUrl = reader.result;
                avatarInput.value = '';
                avatarPreview.src = pendingAvatarDataUrl;
                avatarPreview.style.display = 'block';
            };
            reader.readAsDataURL(file);
        });

        overlay.querySelector('#uca-logo-apply').addEventListener('click', () => {
            config.images.logo = pendingLogoDataUrl || logoInput.value.trim() || null;
            saveConfig(config);
            applyImageReplacements();
        });
        overlay.querySelector('#uca-logo-remove').addEventListener('click', () => {
            config.images.logo = null;
            logoInput.value = '';
            logoFile.value = '';
            logoPreview.style.display = 'none';
            pendingLogoDataUrl = null;
            saveConfig(config);
        });
        overlay.querySelector('#uca-avatar-apply').addEventListener('click', () => {
            config.images.avatar = pendingAvatarDataUrl || avatarInput.value.trim() || null;
            saveConfig(config);
            applyImageReplacements();
        });
        overlay.querySelector('#uca-avatar-remove').addEventListener('click', () => {
            config.images.avatar = null;
            avatarInput.value = '';
            avatarFile.value = '';
            avatarPreview.style.display = 'none';
            pendingAvatarDataUrl = null;
            saveConfig(config);
        });

        return overlay;
    }

    function renderShortcutList() {
        const list = document.getElementById('uca-shortcut-list');
        if (!list) return;
        list.innerHTML = '';
        if (config.shortcuts.length === 0) {
            list.innerHTML = '<p style="color:#878786; font-size:13px;">Aucun raccourci pour le moment.</p>';
            return;
        }
        config.shortcuts.forEach(s => {
            const item = document.createElement('div');
            item.className = 'uca-shortcut-list-item';
            item.innerHTML = `
                <div class="name">${s.label}<small>${s.url}</small></div>
                <button class="uca-btn danger" data-id="${s.id}">Supprimer</button>
            `;
            item.querySelector('button').addEventListener('click', () => {
                config.shortcuts = config.shortcuts.filter(x => x.id !== s.id);
                saveConfig(config);
                renderShortcuts();
                renderShortcutList();
            });
            list.appendChild(item);
        });
    }

    function buildFab(overlay) {
        const fab = document.createElement('button');
        fab.id = 'uca-customizer-fab';
        fab.innerHTML = '🎨';
        fab.title = 'Personnaliser l\'ENT';
        fab.addEventListener('click', () => {
            if (editMode) {
                setEditMode(false);
            } else {
                overlay.classList.add('open');
            }
        });
        document.body.appendChild(fab);
        fabEl = fab;
        updateFabAppearance();
    }

    function buildEditBanner() {
        const banner = document.createElement('div');
        banner.id = 'uca-edit-banner';
        banner.innerHTML = `
            <span>Mode édition : fais glisser tes raccourcis où tu veux</span>
            <button id="uca-edit-done">Terminer</button>
        `;
        document.body.appendChild(banner);
        banner.querySelector('#uca-edit-done').addEventListener('click', () => {
            setEditMode(false);
        });
    }

    function init() {
        applyWallpaper();
        renderShortcuts();
        applyImageReplacements();

        const overlay = buildPanel();
        buildFab(overlay);
        buildEditBanner();
        renderShortcutList();

        GM_registerMenuCommand('Personnaliser l\'ENT', () => {
            overlay.classList.add('open');
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();