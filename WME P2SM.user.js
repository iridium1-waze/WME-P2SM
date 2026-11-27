// ==UserScript==
// @name        WME Permalink to several Maps
// @description This script creates buttons to open pages of several other maps based on the WME coordinates
// @namespace   https://github.com/iridium1-waze/WME-P2SM/blob/master/WME%20P2SM.user.js
// @version     2026.11.27.01

// @match       https://*.waze.com/editor*
// @match       https://*.waze.com/*/editor*
// @match       https://beta.waze.com/editor*
// @match       https://beta.waze.com/*/editor*
// @exclude     /^https:\/\/(?:[^\/]+\.)?waze\.com\/(?:[^\/?#]+\/)?user\/editor(?:[\/?#]|$)/
// @icon        https://raw.githubusercontent.com/iridium1-waze/WME-Core-Files/master/map_icon.png
// @syncURL     https://github.com/iridium1-waze/WME-P2SM/raw/main/WME-P2SM.user.js
// @license     MIT
// @author		Iridium1
// @grant       none
// @run-at      document-idle
// @downloadURL https://update.greasyfork.org/scripts/511905/WME%20Permalink%20to%20several%20Maps.user.js
// @updateURL https://update.greasyfork.org/scripts/511905/WME%20Permalink%20to%20several%20Maps.meta.js
// ==/UserScript==

// Mini howto:
// 1) install this script as Greasy Fork or GitHub script
// 2) Click on buttons on the sidebar to open selected map service with coordinates coming from WME

//changes by Iridium1 (contact either PM or iridium1.waze@gmail.com)
//01: Removed unneccessary buttons for DE
//02: Added Bayernatlas, fixed Mapillary due to URL changes
//03: Graphical Buttons
//04: Fixed UserTab Issues in FF
//05: Removed unused buttons for DE
//06: Added Webatlas - generic button
//07: Added Script to convert MapLatLon to UTM (needed for Webtlas)
//08: Fixed handover of coordinates to BayernAtlas
//09: Fixed Error  with Webatlas, requirers https Suffix
//10: Added TomTom + UI Inprovements
//11: Removed ito (no longer available), added Waze Reporting Tool - thanks to abusimbel!
//12: Added OpenStreetCam
//13: Added OpenStreet Browser (SL layer), BellHouse, Bug fixes
//14: Icon Fix, Maintaining script from GitHub, OSCam in wrong category
//15: Fixed URL for here
//2021.04.02.01: Fixed variable issues, new Link & Icon for KartaView (former OSCam), New Versioning
//2021.04.02.02: Fixed wrong text color for KartaView button
//2021.04.04.01: Fixed wrong URL for KartaView. Fix script initialisation with a more robust bootstrap. Add explicit reference to console.log instead of just log. Add stern warning about using these maps as source for map editing - thanks to Glodenox!
//2021.08.27.01: Fixed zoom issues with new WME version
//2021.12.04.01: Added Bayerninfo - thanks to ralseu!
//2022.03.22.01: Removed Map1, no longer working. Addes msn - thanks to hiwi234!
//2023.01.07.01: Webatlas no longer supported, added basemap.de as new supported version. Thanks to hint from Cha-oZ!
//2023.07.27.01: Changed Link for Waze Reporting Tool (now PartnerHub)
//2023.07.27.02: Fixed Command typo for new Reporting Tool Link
//2023.07.27.03: Fixed Zoom with Reporting Tool Link
//2024.01.03.01: Fixed Link in Reporting Tool (Partner Hub) again due to changes in URL
//2024.03.24.01: Added DuckDuckGo (Apple), code simplification, Design changes
//2024.03.25.01: Design and Icon changes
//2024.04.03.01: Added Blitzer.de, Open Issue: SCDB positioning not yet working, at least page loads with defaults
//2024.04.07.01: Typo in version number
//2024.05.17.01: Quick-Fix for ViaMichelin - URL no longer working. ToDo: Work on zoom settings
//2024.10.04.01: Added Lookmap
//2024.10.08.01: Added webhook for Greasy Fork - thanks to Dancingman81!
//2024.10.08.02: Sync Link Fixed
//2024.10.08.03: Check Link for Download adjusted to Greasy Fork
//2024.12.15.01: Fixed Mappy Link. (No feedback regarding zoom factor), updated Link to Geoportal Bayern, removed msn (no longer showning traffic data), same is on bing anyway.
//2025.08.02.01: Updated Link for Bayerninfo and fixed an issue with the location placement
//2026.05.27.01: Changed lookmap link to new URL - Thanks to derLipper and pox_online! Adjusted Zoom-Level
//2026.11.25.01: Migrated to the official asynchronous WME SDK and SDK sidebar; added feedback for blocked tabs and loading errors.
//2026.11.27.01: Restrict startup to WME editor routes to prevent SDK error alerts on public profiles.

(() => {
    'use strict';

    if (!/^\/(?:[A-Za-z]{2}(?:-[A-Za-z0-9]{2,8})*\/)?editor(?:\/|$)/.test(window.location.pathname)) return;

    const version = '2026.11.27.01';
    const proj4Url = 'https://cdnjs.cloudflare.com/ajax/libs/proj4js/2.4.4/proj4.js';
    const bayernProjection = '+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs';
    let proj4Load;

    function loadProj4() {
        if (!proj4Load) {
            proj4Load = new Promise((resolve, reject) => {
                const script = document.createElement('script');
                const timeout = window.setTimeout(() => finish(), 15000);

                function finish(proj4) {
                    window.clearTimeout(timeout);
                    script.onload = script.onerror = null;
                    script.remove();
                    if (typeof proj4 === 'function') {
                        resolve(proj4);
                    } else {
                        reject(new Error('Die Koordinatenumrechnung (Proj4js) konnte nicht geladen werden.'));
                    }
                }

                script.src = proj4Url;
                script.onload = () => finish(window.proj4);
                script.onerror = () => finish();
                document.head.append(script);
            }).catch((error) => {
                proj4Load = undefined;
                throw error;
            });
        }
        return proj4Load;
    }

    async function bayernAtlasUrl({lon, lat, zoom}) {
        const proj4 = await loadProj4();
        const [east, north] = proj4(bayernProjection, [lon, lat]);
        if (!Number.isFinite(east) || !Number.isFinite(north)) {
            throw new Error('Die BayernAtlas-Koordinaten konnten nicht berechnet werden.');
        }
        return `https://atlas.bayern.de/?c=${east},${north}&z=${zoom - 0.5}&r=0&l=atkis&t=ba`;
    }

    function bayerninfoUrl({lon, lat}) {
        const bounds = [lat - 0.01, lon - 0.01, lat + 0.01, lon + 0.01].join('%2C');
        const now = new Date();
        const then = new Date(now);
        then.setDate(then.getDate() + 28);
        return `https://www.bayerninfo.de/de/baustellenkalender?bounds=${bounds}` +
            `&datetimeFrom=${encodeURIComponent(now.toISOString())}&datetimeTo=${encodeURIComponent(then.toISOString())}`;
    }

    function basemapUrl({lon, lat, zoom}) {
        const config = {
            lat, lon, zoom: 0.985 * zoom - 1.05, styleID: 0, pitch: 0, bearing: 0,
            saturation: 0, brightness: 0, hiddenControls: [], hiddenLayers: [],
            changedLayers: [], hiddenSubGroups: [], changedSubGroups: [], externalStyleURL: '',
        };
        return `https://basemap.de/viewer?config=${btoa(JSON.stringify(config))}`;
    }

    const groups = [
        ['ALLGEMEINE KARTEN', 'DarkSlateGrey', [
            ['Google', '3bltdQi', ({lat, lon, zoom}) => `https://www.google.com/maps/@${lat},${lon},${zoom}z/data=!5m1!1e1`],
            ['Bing', '2ESClzU', ({lat, lon, zoom}) => `https://www.bing.com/maps/traffic?cp=${lat}~${lon}&lvl=${zoom - 1}`],
            ['OSM', '3jCiB2j', ({lat, lon, zoom}) => `http://www.openstreetmap.org/#map=${zoom}/${lat}/${lon}`],
            ['ViaM', '3hSLI0O', ({lat, lon}) =>
                `https://www.viamichelin.de/karten-stadtplan/verkehr?bounds=${lon * 1.0001}~${lat * 1.0001}~${lon * 0.9999}~${lat * 0.9999}` +
                `&center=${lon}~${lat}&detailedView=true&itinerary=&page=1&poiCategories=0`],
            ['Here', '2YZi7eS', ({lat, lon, zoom}) => `https://wego.here.com/traffic/explore?map=${lat},${lon},${zoom},traffic`],
            ['Mappy', '2EVea3B', ({lat, lon}) => `https://en.mappy.com/plan#/${lat}%2C${lon}`],
            ['TomTom', '2QJPZry', ({lat, lon, zoom}) => `https://plan.tomtom.com/de?p=${lat},${lon},${zoom - 1}z`],
            ['Apple', '497XfDw', ({lat, lon, zoom}) => `https://duckduckgo.com/?q=${lat},${lon},${zoom}&iaxm=maps`],
            ['Lookmap', '3XVRJA4', ({lat, lon, zoom}) => `https://lookmap.skzk.dev/#c=${zoom}/${lat}/${lon}`],
        ]],
        ['BLITZER', 'DarkCyan', [
            ['SpeedCam', '2QNtBha', 'https://www.scdb.info/de/karte/'],
            ['Blitzer.de', '4aF5O9X', ({lat, lon, zoom}) => `https://map.atudo.com/v4/?lat=${lat}&lng=${lon}&zoom=${zoom}`],
            ['OSM Blitzer', '2QNtBha', ({lat, lon, zoom}) => `http://frink.bplaced.de/blitzer/#map=${zoom}/${lat}/${lon}`],
        ]],
        ['GESCHWINDIGKEITEN / BILDER', 'DarkGreen', [
            ['Mapillary', '2DlCYBo', ({lat, lon, zoom}) => `https://www.mapillary.com/app/?lat=${lat}&lng=${lon}&z=${0.991 * zoom - 1.0997}`],
            ['OSBrowser', '2Gfre4s', ({lat, lon, zoom}) => `https://www.openstreetbrowser.org/#map=${zoom}/${lat}/${lon}&categories=car_maxspeed`],
            ['KartaView', '3sNABM3', ({lat, lon, zoom}) => `https://kartaview.org/map/@${lat},${lon},${zoom - 1}z`],
        ]],
        ['GEOPORTALE', 'MediumBlue', [
            ['BY Atlas', '2YXn1sK', bayernAtlasUrl],
            ['Bayerninfo', '2Y3CfyA', bayerninfoUrl],
            ['Basemap', '2QJJ8OZ', basemapUrl],
        ]],
        ['WAZE INTERN', 'LightSeaGreen', [
            ['Reporting', '3jEtjWg', ({lat, lon, zoom}) => `https://www.waze.com/partnerhub/map-tool?lat=${lat}&lon=${lon}&zoom=${zoom - 1}`],
        ]],
    ];

    async function getCenterZoom(sdk) {
        const [center, zoom] = await Promise.all([sdk.Map.getMapCenter(), sdk.Map.getZoomLevel()]);
        if (!Number.isFinite(center?.lon) || !Number.isFinite(center?.lat) || !Number.isFinite(zoom)) {
            throw new Error('Der Kartenausschnitt ist noch nicht verfügbar.');
        }
        return {lon: center.lon, lat: center.lat, zoom};
    }

    async function openService(sdk, label, destination, status) {
        status.textContent = '';
        let tab;
        try {
            // Reserve the tab within the click gesture, before awaiting the SDK.
            tab = window.open('about:blank', '_blank');
            if (!tab) {
                status.textContent = `${label}: Der Browser hat den neuen Tab blockiert. Bitte Pop-ups für Waze erlauben.`;
                return;
            }
            tab.opener = null;
            const url = typeof destination === 'string' ? destination : await destination(await getCenterZoom(sdk));
            if (tab.closed) {
                status.textContent = `${label}: Der neue Tab wurde vor dem Laden geschlossen.`;
                return;
            }
            tab.location.replace(url);
        } catch (error) {
            status.textContent = `${label}: ${error instanceof Error ? error.message : 'Die Karte konnte nicht geöffnet werden.'}`;
            if (tab && !tab.closed) tab.close();
            console.error(`[P2SM] ${label}`, error);
        }
    }

    function makePanel(sdk) {
        const panel = document.createElement('section');
        panel.id = 'sidepanel-p2sm';
        const style = document.createElement('style');
        style.textContent = `
            #sidepanel-p2sm > :is(div, section, p) { margin-bottom: 1em; }
            #sidepanel-p2sm .p2sm-heading {
                margin: 0 0 0.35em; padding: 4px; border: 1px solid silver; border-radius: 7px;
                background: ghostwhite; text-align: center; font-size: 0.9em; font-weight: bold;
            }
            #sidepanel-p2sm .p2sm-buttons { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px; }
            #sidepanel-p2sm button {
                color: inherit; text-align: left; padding: 3px 2px 3px 23px; min-height: 27px;
                font-size: 83%; font-weight: 500; border: 1px solid lightgrey; border-radius: 7px;
                background-repeat: no-repeat; background-position: 2px center; overflow-wrap: anywhere;
            }
            #sidepanel-p2sm .p2sm-error:not(:empty) { margin-top: 0.4em; font-weight: bold; }
        `;
        const info = document.createElement('div');
        const update = document.createElement('a');
        update.href = 'https://update.greasyfork.org/scripts/511905/WME%20Permalink%20to%20Several%20Maps.user.js';
        update.target = '_blank';
        update.rel = 'noopener noreferrer';
        update.textContent = `P2SM V${version} - Check for Updates`;
        info.append(update);
        panel.append(style, info);

        for (const [title, color, services] of groups) {
            const section = document.createElement('section');
            const heading = document.createElement('h3');
            heading.className = 'p2sm-heading';
            heading.textContent = title;
            heading.style.color = color;
            const buttons = document.createElement('div');
            buttons.className = 'p2sm-buttons';
            const status = document.createElement('div');
            status.className = 'p2sm-error';
            status.setAttribute('role', 'alert');
            for (const [label, icon, destination] of services) {
                const button = document.createElement('button');
                button.type = 'button';
                button.textContent = label;
                button.style.backgroundImage = `url(https://bit.ly/${icon})`;
                button.addEventListener('click', () => openService(sdk, label, destination, status));
                buttons.append(button);
            }
            section.append(heading, buttons, status);
            panel.append(section);
        }

        const warning = document.createElement('p');
        const warningIcon = document.createElement('span');
        warningIcon.setAttribute('aria-hidden', 'true');
        warningIcon.textContent = '⚠ ';
        warning.append(warningIcon, 'Hinweis: Einige der externen Karten sind als Informationsquelle zur Kartenbearbeitung nicht zulässig!');
        panel.append(warning);
        return panel;
    }

    async function init() {
        if (!window.SDK_INITIALIZED) throw new Error('WME SDK nicht verfügbar.');
        await window.SDK_INITIALIZED;
        const sdk = window.getWmeSdk({scriptId: 'WME-P2SM', scriptName: 'WME Permalink to several Maps', mode: 'async'});
        // Listen before checking state so that late injection and a readiness transition both work.
        const ready = sdk.Events.once({eventName: 'wme-ready'});
        await Promise.race([ready, sdk.State.isReady().then((isReady) => isReady ? undefined : ready)]);
        const panel = makePanel(sdk);
        const {tabLabel, tabPane} = await sdk.Sidebar.registerScriptTab();
        tabLabel.append('P2SM');
        tabPane.append(panel);
    }

    function start() {
        init().catch((error) => {
            console.error('[P2SM] Initialisierung fehlgeschlagen.', error);
            window.alert('P2SM konnte nicht geladen werden. Details stehen in der Browser-Konsole.');
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start, {once: true});
    } else {
        start();
    }
})();
