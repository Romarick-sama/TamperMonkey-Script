// ==UserScript==
// @name         UCA ENT - Personnalisation
// @namespace    https://ent.uca.fr/
// @version      1.1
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
        wallpaper: { enabled: false, url: null },
        shortcuts: [], // { id, label, url, icon, xPct, yPct }
        images: { logo: null, avatar: null }
    };

    /**
     * Lit la configuration sauvegardée et la complète avec les valeurs par défaut.
     * @returns {typeof DEFAULT_CONFIG}
     */
    function loadConfig() {
        try {
            const saved = JSON.parse(GM_getValue(STORAGE_KEY, 'null')) || {};
            return {
                wallpaper: { ...DEFAULT_CONFIG.wallpaper, ...saved.wallpaper },
                shortcuts: Array.isArray(saved.shortcuts) ? saved.shortcuts : [],
                images: { ...DEFAULT_CONFIG.images, ...saved.images }
            };
        } catch (e) {
            console.error('[UCA Customizer] Config illisible, valeurs par défaut utilisées', e);
            return structuredClone(DEFAULT_CONFIG);
        }
    }

    /** Sauvegarde la configuration courante. */
    function saveConfig() {
        GM_setValue(STORAGE_KEY, JSON.stringify(config));
    }

    const config = loadConfig();

    GM_addStyle(`
        #uca-custom-wallpaper {
            position: fixed; inset: 0; z-index: -1; pointer-events: none;
            background: center / cover no-repeat;
        }
        #uca-shortcuts-layer { position: fixed; inset: 0; z-index: 5; pointer-events: none; }

        .uca-shortcut {
            position: fixed; display: flex; flex-direction: column; align-items: center; justify-content: center;
            width: 72px; height: 80px; transform: translate(-50%, -50%);
            pointer-events: auto; cursor: pointer; user-select: none; touch-action: none;
            text-decoration: none; color: #f2f2f2; text-shadow: 0 1px 3px rgba(0,0,0,.7);
            font-size: 12px; text-align: center; border-radius: 12px;
            transition: background-color .15s ease;
        }
        .uca-shortcut:hover, .uca-shortcut:focus-visible { background-color: rgba(255,255,255,.15); outline: none; }
        .uca-shortcut-icon {
            width: 40px; height: 40px; display: flex; align-items: center; justify-content: center;
            font-size: 28px; margin-bottom: 4px; border-radius: 10px; overflow: hidden;
            background: rgba(255,255,255,.12);
        }
        .uca-shortcut-icon img { width: 100%; height: 100%; object-fit: cover; }
        .uca-shortcut-label { max-width: 72px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .uca-shortcut-delete {
            display: none; position: absolute; top: -6px; right: 0; width: 20px; height: 20px;
            border-radius: 50%; background: #c2185b; color: #fff; align-items: center; justify-content: center;
            font-size: 14px; font-weight: bold; line-height: 1;
        }
        body.uca-edit-mode .uca-shortcut {
            cursor: grab; outline: 2px dashed rgba(255,255,255,.6); background-color: rgba(0,0,0,.15);
        }
        body.uca-edit-mode .uca-shortcut.uca-dragging { cursor: grabbing; transition: none; }
        body.uca-edit-mode .uca-shortcut-delete { display: flex; }

        #uca-customizer-fab {
            position: fixed; bottom: 20px; right: 20px; width: 52px; height: 52px; border-radius: 50%;
            background: #006D82; color: #fff; border: none; font-size: 24px; cursor: pointer; z-index: 100000;
            display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 14px rgba(0,0,0,.35);
        }
        #uca-customizer-fab:hover { background: #00505f; }
        #uca-customizer-fab.uca-fab-exit { background: #198754; }
        #uca-customizer-fab.uca-fab-exit:hover { background: #146c43; }

        #uca-edit-banner {
            position: fixed; top: 0; left: 50%; transform: translateX(-50%); z-index: 100000;
            display: none; align-items: center; gap: 12px; padding: 8px 20px; border-radius: 0 0 12px 12px;
            background: #006D82; color: #fff; font: 14px Barlow, Arial, sans-serif; box-shadow: 0 4px 14px rgba(0,0,0,.35);
        }
        #uca-edit-banner button {
            background: #fff; color: #006D82; border: none; border-radius: 8px; padding: 4px 12px; cursor: pointer; font-weight: 700;
        }
        body.uca-edit-mode #uca-edit-banner { display: flex; }

        #uca-customizer-overlay {
            position: fixed; inset: 0; z-index: 100001; display: none; align-items: center; justify-content: center;
            background: rgba(0,0,0,.5); font-family: Barlow, Arial, sans-serif;
        }
        #uca-customizer-overlay.open { display: flex; }
        #uca-customizer-panel {
            background: #fff; width: min(560px, 92vw); max-height: 85vh; border-radius: 16px; overflow: hidden;
            display: flex; flex-direction: column; box-shadow: 0 10px 40px rgba(0,0,0,.4);
        }
        #uca-customizer-panel header {
            background: #006D82; color: #fff; padding: 16px 20px; display: flex; justify-content: space-between; align-items: center;
        }
        #uca-customizer-panel header h2 { margin: 0; font-size: 18px; }
        #uca-customizer-panel header button { background: none; border: none; color: #fff; font-size: 22px; cursor: pointer; }
        .uca-tabs { display: flex; border-bottom: 1px solid #DFDFDF; }
        .uca-tab {
            flex: 1; padding: 12px; background: none; border: none; border-bottom: 3px solid transparent;
            font: 700 14px Barlow, Arial, sans-serif; color: #6D6D6C; cursor: pointer;
        }
        .uca-tab.active { color: #006D82; border-bottom-color: #006D82; }
        .uca-tab-content { padding: 20px; overflow-y: auto; }
        .uca-tab-pane { display: none; }
        .uca-tab-pane.active { display: block; }
        .uca-field { margin-bottom: 16px; }
        .uca-field label { display: block; font-weight: 700; margin-bottom: 6px; font-size: 13px; color: #3D3D3C; }
        .uca-field input[type="text"], .uca-field input[type="url"] {
            width: 100%; padding: 8px 12px; border: 1px solid #CACAC9; border-radius: 8px; box-sizing: border-box; font-size: 14px;
        }
        .uca-field input[type="file"] { margin-top: 6px; }
        .uca-row { display: flex; gap: 10px; margin-top: 8px; }
        .uca-row > * { flex: 1; }
        .uca-btn {
            background: #006D82; color: #fff; border: none; border-radius: 8px; padding: 8px 16px;
            font-weight: 700; font-size: 13px; cursor: pointer;
        }
        .uca-btn.secondary { background: #EFEFEF; color: #3D3D3C; }
        .uca-btn.danger { background: #c2185b; }
        .uca-preview-img { max-width: 100%; max-height: 140px; border-radius: 8px; display: block; margin-top: 8px; }
        .uca-preview-img.small { max-height: 60px; }
        .uca-shortcut-list-item {
            display: flex; align-items: center; gap: 10px; padding: 8px; margin-bottom: 8px;
            border: 1px solid #EFEFEF; border-radius: 8px;
        }
        .uca-shortcut-list-item .name { flex: 1; font-size: 14px; overflow-wrap: anywhere; }
        .uca-shortcut-list-item .name small { display: block; color: #878786; }
        #uca-customizer-panel :focus-visible { outline: 2px solid #006D82; outline-offset: 2px; }
        @media (prefers-reduced-motion: reduce) { .uca-shortcut { transition: none; } }
    `);

    /** Vrai si la chaîne est une image utilisable (http(s) ou data:image). */
    const isImageUrl = (s) => /^(https?:\/\/|data:image\/)/i.test(s || '');

    /**
     * Convertit un fichier image en data URL, réduite à maxSide pixels de côté
     * pour garder le stockage Tampermonkey léger. Les GIF et SVG sont gardés tels quels.
     * @param {File} file
     * @param {number} maxSide
     * @returns {Promise<string>}
     */
    async function fileToDataUrl(file, maxSide) {
        if (!/^image\/(gif|svg)/.test(file.type)) {
            try {
                const bmp = await createImageBitmap(file);
                const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
                const canvas = document.createElement('canvas');
                canvas.width = Math.round(bmp.width * scale);
                canvas.height = Math.round(bmp.height * scale);
                canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
                return canvas.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.85);
            } catch (e) { /* format non décodable : on garde le fichier brut */ }
        }
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    let wallpaperEl = null;

    /** Affiche ou masque le fond d'écran selon la config. */
    function applyWallpaper() {
        if (!wallpaperEl) {
            wallpaperEl = document.createElement('div');
            wallpaperEl.id = 'uca-custom-wallpaper';
            document.body.prepend(wallpaperEl);
        }
        const on = config.wallpaper.enabled && config.wallpaper.url;
        wallpaperEl.style.backgroundImage = on ? `url("${config.wallpaper.url}")` : '';
        wallpaperEl.style.display = on ? 'block' : 'none';
    }

    let shortcutsLayer = null;
    let editMode = false;

    /** Supprime un raccourci et rafraîchit l'affichage. */
    function deleteShortcut(id) {
        config.shortcuts = config.shortcuts.filter(s => s.id !== id);
        saveConfig();
        renderShortcuts();
        renderShortcutList();
    }

    /** Redessine tous les raccourcis sur la page. */
    function renderShortcuts() {
        if (!shortcutsLayer) {
            shortcutsLayer = document.createElement('div');
            shortcutsLayer.id = 'uca-shortcuts-layer';
            document.body.appendChild(shortcutsLayer);
        }
        shortcutsLayer.replaceChildren(...config.shortcuts.map(buildShortcut));
    }

    /**
     * Crée l'élément d'un raccourci (icône, nom, bouton de suppression, glisser-déposer).
     * @param {{id:string,label:string,url:string,icon:string,xPct:number,yPct:number}} shortcut
     * @returns {HTMLAnchorElement}
     */
    function buildShortcut(shortcut) {
        const a = document.createElement('a');
        a.className = 'uca-shortcut';
        a.href = shortcut.url;
        a.title = shortcut.label;
        a.style.left = shortcut.xPct + '%';
        a.style.top = shortcut.yPct + '%';

        const icon = document.createElement('div');
        icon.className = 'uca-shortcut-icon';
        if (isImageUrl(shortcut.icon)) {
            const img = document.createElement('img');
            img.src = shortcut.icon;
            img.alt = '';
            icon.appendChild(img);
        } else {
            icon.textContent = shortcut.icon || '🔗';
        }

        const label = document.createElement('div');
        label.className = 'uca-shortcut-label';
        label.textContent = shortcut.label;

        const del = document.createElement('span');
        del.className = 'uca-shortcut-delete';
        del.textContent = '×';
        del.title = 'Supprimer';
        del.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            deleteShortcut(shortcut.id);
        });

        a.append(icon, label, del);
        attachDrag(a, shortcut);
        return a;
    }

    /**
     * Rend un raccourci déplaçable en mode édition. La position est stockée
     * en pourcentage de la fenêtre pour suivre les redimensionnements.
     */
    function attachDrag(el, shortcut) {
        let dragging = false;
        let frame = 0;
        let last = null;

        const toPct = (e) => ({
            x: Math.max(0, Math.min(100, (e.clientX / window.innerWidth) * 100)),
            y: Math.max(0, Math.min(100, (e.clientY / window.innerHeight) * 100))
        });

        el.addEventListener('pointerdown', (e) => {
            if (!editMode || e.target.closest('.uca-shortcut-delete')) return;
            e.preventDefault();
            dragging = true;
            el.classList.add('uca-dragging');
            el.setPointerCapture(e.pointerId);
        });

        el.addEventListener('pointermove', (e) => {
            if (!dragging) return;
            last = toPct(e);
            // une seule mise à jour du style par image affichée
            if (!frame) frame = requestAnimationFrame(() => {
                frame = 0;
                el.style.left = last.x + '%';
                el.style.top = last.y + '%';
            });
        });

        const stop = (e) => {
            if (!dragging) return;
            dragging = false;
            el.classList.remove('uca-dragging');
            const p = toPct(e);
            el.style.left = p.x + '%';
            el.style.top = p.y + '%';
            shortcut.xPct = p.x;
            shortcut.yPct = p.y;
            saveConfig();
        };
        el.addEventListener('pointerup', stop);
        el.addEventListener('pointercancel', stop);

        el.addEventListener('click', (e) => { if (editMode) e.preventDefault(); });
    }

    let fabEl = null;

    /** Active ou quitte le mode édition des raccourcis. */
    function setEditMode(on) {
        editMode = on;
        document.body.classList.toggle('uca-edit-mode', on);
        if (!fabEl) return;
        fabEl.textContent = on ? '✅' : '🎨';
        fabEl.title = on ? 'Quitter le mode édition (Échap)' : "Personnaliser l'ENT (Alt+P)";
        fabEl.classList.toggle('uca-fab-exit', on);
    }

    /**
     * Remplace (ou restaure) le logo UCA et la photo de profil.
     * L'image d'origine est gardée dans data-uca-orig pour pouvoir la remettre.
     */
    function applyImageReplacements() {
        const targets = [
            ['img[src*="logo_uca_mini_light"], img[data-uca-orig*="logo_uca_mini_light"]', config.images.logo],
            ['img#userImage, img[src*="/core/menu/photo/"], img[data-uca-orig*="/core/menu/photo/"]', config.images.avatar]
        ];
        for (const [selector, replacement] of targets) {
            document.querySelectorAll(selector).forEach(img => {
                if (replacement) {
                    if (!img.dataset.ucaOrig) img.dataset.ucaOrig = img.src;
                    if (img.src !== replacement) img.src = replacement;
                } else if (img.dataset.ucaOrig) {
                    img.src = img.dataset.ucaOrig;
                    delete img.dataset.ucaOrig;
                }
            });
        }
    }

    // Le logo et l'avatar arrivent après le chargement (menu Vue) : on réapplique
    // au plus une fois par image affichée, et seulement si un remplacement est réglé.
    let imagesQueued = false;
    new MutationObserver(() => {
        if (imagesQueued || !(config.images.logo || config.images.avatar)) return;
        imagesQueued = true;
        requestAnimationFrame(() => { imagesQueued = false; applyImageReplacements(); });
    }).observe(document.documentElement, { childList: true, subtree: true });

    /**
     * Relie un trio champ URL / fichier / aperçu. Le fichier choisi est réduit
     * à maxSide pixels avant d'être gardé.
     * @param {HTMLElement} root
     * @param {string} name préfixe des ids : uca-<name>-url, -file, -preview
     * @param {number} maxSide
     * @returns {{value: () => string|null, set: (v: string|null) => void}}
     */
    function bindImagePicker(root, name, maxSide) {
        const urlInput = root.querySelector(`#uca-${name}-url`);
        const fileInput = root.querySelector(`#uca-${name}-file`);
        const preview = root.querySelector(`#uca-${name}-preview`);
        let dataUrl = null;

        const show = (src) => {
            preview.style.display = isImageUrl(src) ? 'block' : 'none';
            if (isImageUrl(src)) preview.src = src;
        };

        urlInput.addEventListener('input', () => {
            dataUrl = null;
            fileInput.value = '';
            show(urlInput.value.trim());
        });

        fileInput.addEventListener('change', async () => {
            const file = fileInput.files[0];
            if (!file) return;
            dataUrl = await fileToDataUrl(file, maxSide);
            urlInput.value = '';
            show(dataUrl);
        });

        return {
            value: () => dataUrl || urlInput.value.trim() || null,
            set(v) {
                dataUrl = v && v.startsWith('data:') ? v : null;
                urlInput.value = v && !dataUrl ? v : '';
                fileInput.value = '';
                show(v);
            }
        };
    }

    /** Construit le panneau de réglages et branche tous ses boutons. */
    function buildPanel() {
        const overlay = document.createElement('div');
        overlay.id = 'uca-customizer-overlay';
        overlay.innerHTML = `
            <div id="uca-customizer-panel" role="dialog" aria-label="Personnalisation ENT">
                <header>
                    <h2>Personnalisation ENT</h2>
                    <button id="uca-close-panel" aria-label="Fermer">×</button>
                </header>
                <div class="uca-tabs">
                    <button class="uca-tab active" data-tab="wallpaper">Fond d'écran</button>
                    <button class="uca-tab" data-tab="shortcuts">Raccourcis</button>
                    <button class="uca-tab" data-tab="images">Images</button>
                </div>
                <div class="uca-tab-content">
                    <div class="uca-tab-pane active" data-pane="wallpaper">
                        <div class="uca-field">
                            <label for="uca-wallpaper-url">URL de l'image ou fichier</label>
                            <input type="url" id="uca-wallpaper-url" placeholder="https://...">
                            <input type="file" id="uca-wallpaper-file" accept="image/*">
                            <img id="uca-wallpaper-preview" class="uca-preview-img" alt="" style="display:none">
                        </div>
                        <div class="uca-row">
                            <button class="uca-btn" id="uca-wallpaper-apply">Appliquer</button>
                            <button class="uca-btn secondary" id="uca-wallpaper-remove">Retirer</button>
                        </div>
                    </div>
                    <div class="uca-tab-pane" data-pane="shortcuts">
                        <div class="uca-field">
                            <label for="uca-shortcut-label">Nom du raccourci</label>
                            <input type="text" id="uca-shortcut-label" placeholder="Ex : Moodle">
                        </div>
                        <div class="uca-field">
                            <label for="uca-shortcut-link">Lien</label>
                            <input type="url" id="uca-shortcut-link" placeholder="https://...">
                        </div>
                        <div class="uca-field">
                            <label for="uca-icon-url">Icône (emoji, URL d'image ou fichier)</label>
                            <input type="text" id="uca-icon-url" placeholder="📘 ou https://...">
                            <input type="file" id="uca-icon-file" accept="image/*">
                            <img id="uca-icon-preview" class="uca-preview-img small" alt="" style="display:none">
                        </div>
                        <button class="uca-btn" id="uca-shortcut-add">Ajouter le raccourci</button>
                        <hr style="margin:16px 0; border-color:#EFEFEF;">
                        <button class="uca-btn secondary" id="uca-toggle-edit">Déplacer les raccourcis (glisser-déposer)</button>
                        <div id="uca-shortcut-list" style="margin-top:14px;"></div>
                    </div>
                    <div class="uca-tab-pane" data-pane="images">
                        <div class="uca-field">
                            <label for="uca-logo-url">Remplacer le logo UCA</label>
                            <input type="url" id="uca-logo-url" placeholder="https://...">
                            <input type="file" id="uca-logo-file" accept="image/*">
                            <img id="uca-logo-preview" class="uca-preview-img small" alt="" style="display:none">
                            <div class="uca-row">
                                <button class="uca-btn" id="uca-logo-apply">Appliquer</button>
                                <button class="uca-btn secondary" id="uca-logo-remove">Retirer</button>
                            </div>
                        </div>
                        <div class="uca-field">
                            <label for="uca-avatar-url">Remplacer ma photo de profil</label>
                            <input type="url" id="uca-avatar-url" placeholder="https://...">
                            <input type="file" id="uca-avatar-file" accept="image/*">
                            <img id="uca-avatar-preview" class="uca-preview-img small" alt="" style="display:none">
                            <div class="uca-row">
                                <button class="uca-btn" id="uca-avatar-apply">Appliquer</button>
                                <button class="uca-btn secondary" id="uca-avatar-remove">Retirer</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(overlay);
        const $ = (sel) => overlay.querySelector(sel);
        const close = () => overlay.classList.remove('open');

        overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
        $('#uca-close-panel').addEventListener('click', close);

        overlay.querySelectorAll('.uca-tab').forEach(tab => tab.addEventListener('click', () => {
            overlay.querySelectorAll('.uca-tab, .uca-tab-pane').forEach(el => el.classList.remove('active'));
            tab.classList.add('active');
            $(`.uca-tab-pane[data-pane="${tab.dataset.tab}"]`).classList.add('active');
        }));

        const wallpaper = bindImagePicker(overlay, 'wallpaper', Math.max(screen.width, screen.height));
        wallpaper.set(config.wallpaper.url);
        $('#uca-wallpaper-apply').addEventListener('click', () => {
            const url = wallpaper.value();
            if (!url) return;
            config.wallpaper = { enabled: true, url };
            saveConfig();
            applyWallpaper();
        });
        $('#uca-wallpaper-remove').addEventListener('click', () => {
            config.wallpaper = { enabled: false, url: null };
            wallpaper.set(null);
            saveConfig();
            applyWallpaper();
        });

        const icon = bindImagePicker(overlay, 'icon', 128);
        $('#uca-shortcut-add').addEventListener('click', () => {
            const label = $('#uca-shortcut-label').value.trim();
            const url = $('#uca-shortcut-link').value.trim();
            if (!label || !/^https?:\/\//i.test(url)) {
                alert('Indique un nom et un lien commençant par http:// ou https://');
                return;
            }
            config.shortcuts.push({ id: 'sc-' + Date.now(), label, url, icon: icon.value() || '🔗', xPct: 50, yPct: 50 });
            saveConfig();
            renderShortcuts();
            renderShortcutList();
            $('#uca-shortcut-label').value = '';
            $('#uca-shortcut-link').value = '';
            icon.set(null);
        });
        $('#uca-toggle-edit').addEventListener('click', () => {
            setEditMode(!editMode);
            close();
        });

        for (const key of ['logo', 'avatar']) {
            const picker = bindImagePicker(overlay, key, 256);
            picker.set(config.images[key]);
            $(`#uca-${key}-apply`).addEventListener('click', () => {
                config.images[key] = picker.value();
                saveConfig();
                applyImageReplacements();
            });
            $(`#uca-${key}-remove`).addEventListener('click', () => {
                config.images[key] = null;
                picker.set(null);
                saveConfig();
                applyImageReplacements();
            });
        }

        return overlay;
    }

    /** Affiche la liste des raccourcis dans l'onglet Raccourcis. */
    function renderShortcutList() {
        const list = document.getElementById('uca-shortcut-list');
        if (!list) return;
        if (!config.shortcuts.length) {
            list.innerHTML = '<p style="color:#878786; font-size:13px;">Aucun raccourci pour le moment.</p>';
            return;
        }
        list.replaceChildren(...config.shortcuts.map(s => {
            const item = document.createElement('div');
            item.className = 'uca-shortcut-list-item';
            const name = document.createElement('div');
            name.className = 'name';
            const small = document.createElement('small');
            small.textContent = s.url;
            name.append(s.label, small);
            const btn = document.createElement('button');
            btn.className = 'uca-btn danger';
            btn.textContent = 'Supprimer';
            btn.addEventListener('click', () => deleteShortcut(s.id));
            item.append(name, btn);
            return item;
        }));
    }

    /** Crée le bouton flottant : ouvre le panneau, ou quitte le mode édition. */
    function buildFab(overlay) {
        fabEl = document.createElement('button');
        fabEl.id = 'uca-customizer-fab';
        fabEl.addEventListener('click', () => editMode ? setEditMode(false) : overlay.classList.add('open'));
        document.body.appendChild(fabEl);
        setEditMode(false);
    }

    /** Crée le bandeau affiché en haut pendant le mode édition. */
    function buildEditBanner() {
        const banner = document.createElement('div');
        banner.id = 'uca-edit-banner';
        banner.innerHTML = '<span>Mode édition : fais glisser tes raccourcis où tu veux</span><button>Terminer</button>';
        banner.querySelector('button').addEventListener('click', () => setEditMode(false));
        document.body.appendChild(banner);
    }

    /** Raccourcis clavier : Alt+P ouvre/ferme le panneau, Échap ferme ou quitte le mode édition. */
    function bindKeys(overlay) {
        document.addEventListener('keydown', (e) => {
            if (e.altKey && e.key.toLowerCase() === 'p') {
                e.preventDefault();
                overlay.classList.toggle('open');
            } else if (e.key === 'Escape') {
                if (overlay.classList.contains('open')) overlay.classList.remove('open');
                else if (editMode) setEditMode(false);
            }
        });
    }

    /** Point d'entrée : applique la config et construit l'interface. */
    function init() {
        applyWallpaper();
        renderShortcuts();
        applyImageReplacements();

        const overlay = buildPanel();
        buildFab(overlay);
        buildEditBanner();
        renderShortcutList();
        bindKeys(overlay);

        GM_registerMenuCommand("Personnaliser l'ENT", () => overlay.classList.add('open'));
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
