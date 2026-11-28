// ==UserScript==
// @name        WME Permalink to several Maps
// @description This script creates buttons to open pages of several other maps based on the WME coordinates
// @namespace   https://github.com/iridium1-waze/WME-P2SM/blob/master/WME%20P2SM.user.js
// @version     2026.11.28.02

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
//2024.10.04.01: Added Lookmap
//2024.10.08.01: Added webhook for Greasy Fork - thanks to Dancingman81!
//2024.10.08.02: Sync Link Fixed
//2024.10.08.03: Check Link for Download adjusted to Greasy Fork
//2024.12.15.01: Fixed Mappy Link. (No feedback regarding zoom factor), updated Link to Geoportal Bayern, removed msn (no longer showning traffic data), same is on bing anyway.
//2025.08.02.01: Updated Link for Bayerninfo and fixed an issue with the location placement
//2026.05.27.01: Changed lookmap link to new URL - Thanks to derLipper and pox_online! Adjusted Zoom-Level
//2026.11.25.01: Migrated to the official asynchronous WME SDK and SDK sidebar; added feedback for blocked tabs and loading errors
//2026.11.27.01: Restrict startup to WME editor routes to prevent SDK error alerts on public profiles
//2026.11.27.02: Wait for WME SDK startup and support both synchronous and asynchronous readiness checks
//2026.11.27.03: Removed an obsolete map integration
//2026.11.27.04: Open Apple Maps directly with the current WME map center and visible extent
//2026.11.27.05: Added persistent sidebar layout controls for visibility, category and button order, compact mode, and icons only
//2026.11.27.06: Redesigned the SDK tab, isolated its styles, and made layout settings and version visible
//2026.11.27.07: Added in-tab drag sorting for categories and map buttons, with keyboard-accessible arrows
//2026.11.27.08: Integrated German portals from WME L2DEGEO into the configurable Geoportale category
//2026.11.27.09: Renamed the Reporting button to Waze Partner Hu
//2026.11.27.10: Added persistent per-button visibility to layout settings, independent of category visibility and sorting
//2026.11.28.01: SpeedCam shows WME street and locality for manual entry in the public SCDB search; no automatic submission
//2026.11.28.02: SpeedCam opens the public SCDB speed camera map instead of the search page; WME street and locality remain available to copy locally

(() => {
    'use strict';

    if (!/^\/(?:[A-Za-z]{2}(?:-[A-Za-z0-9]{2,8})*\/)?editor(?:\/|$)/.test(window.location.pathname)) return;

    const version = '2026.11.28.02';
    const panelId = 'wme-p2sm-sidebar-root';
    const startupKey = Symbol.for('wme-p2sm:sidebar-startup');
    if (window[startupKey]) return;
    window[startupKey] = true;

    const proj4Url = 'https://cdnjs.cloudflare.com/ajax/libs/proj4js/2.4.4/proj4.js';
    const utm32Projection = '+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs';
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
                try {
                    document.head.append(script);
                } catch {
                    finish();
                }
            }).catch((error) => {
                proj4Load = undefined;
                throw error;
            });
        }
        return proj4Load;
    }

    async function projectUtm32(lon, lat, message = 'Die UTM-Koordinaten konnten nicht berechnet werden.') {
        const proj4 = await loadProj4();
        const center = proj4(utm32Projection, [lon, lat]);
        if (!Array.isArray(center) || center.length !== 2 || !center.every(Number.isFinite)) {
            throw new Error(message);
        }
        return center;
    }

    async function bayernAtlasUrl({lon, lat, zoom}) {
        const [east, north] = await projectUtm32(lon, lat, 'Die BayernAtlas-Koordinaten konnten nicht berechnet werden.');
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

    async function appleMapsUrl(sdk) {
        const [center, extent] = await Promise.all([sdk.Map.getMapCenter(), sdk.Map.getMapExtent()]);
        const unavailable = 'Der Kartenausschnitt ist noch nicht verfügbar.';
        if (!Array.isArray(extent) || extent.length !== 4) throw new Error(unavailable);

        const [west, south, east, north] = extent;
        const {lat, lon} = center ?? {};
        const rawWidth = east - west;
        if (![west, south, east, north, lat, lon, rawWidth].every(Number.isFinite) ||
            south < -90 || north > 90 || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
            throw new Error(unavailable);
        }

        // Preserve a full-world extent before wrapping date-line crossings.
        const width = Math.abs(rawWidth) >= 360 ? 360 : rawWidth < 0 ? rawWidth + 360 : rawWidth;
        const decimal = (value) => value.toFixed(12).replace(/\.?0+$/, '');
        const latSpan = decimal(north - south);
        const lonSpan = decimal(width);
        if (Number(latSpan) <= 0 || Number(lonSpan) <= 0) throw new Error(unavailable);

        const query = new URLSearchParams({
            center: `${decimal(lat)},${decimal(lon)}`,
            span: `${latSpan},${lonSpan}`,
        });
        return `https://maps.apple.com/frame?${query}`;
    }

    const cadastralScales = [3000000, 1250000, 500000, 250000, 100000, 75000, 50000, 15000, 7500, 5000, 2000];

    function positionedPortal(buildUrl, {utm = false, withZoom = false} = {}) {
        return {fromSdk: async ({Map: map}) => {
            const [center, zoom] = await withTimeout(Promise.all([
                map.getMapCenter(), withZoom ? map.getZoomLevel() : undefined,
            ]), 10000, 'Zeitüberschreitung beim Abrufen der WME-Kartendaten.');
            const {lon, lat} = center ?? {};
            if (!Number.isFinite(lon) || Math.abs(lon) > 180 || !Number.isFinite(lat) || Math.abs(lat) > 90 ||
                (withZoom && !Number.isFinite(zoom))) {
                throw new Error('Die WME-Kartendaten sind noch nicht verfügbar.');
            }
            return buildUrl({lon, lat, zoom, center: utm ? await projectUtm32(lon, lat) : undefined});
        }};
    }

    const hamburgUrl = positionedPortal(({center, zoom}) => {
        // The Hamburg viewer uses its own approximate zoom offset.
        const level = Math.max(0, Math.round(zoom - 10));
        return 'https://geoportal-hamburg.de/?Map/layerIds=12883,12884,16101,19969' +
            `&visibility=true,true,true,true&transparency=0,0,0,0&Map/center=%5B${center}%5D&Map/zoomLevel=${level}`;
    }, {utm: true, withZoom: true});

    const geobasisNIUrl = positionedPortal(({lon, lat, zoom}) =>
        `https://www.geobasis.niedersachsen.de/?x=${lon}&y=${lat}&z=${Math.min(zoom, 19) - 1}`, {withZoom: true});

    const katasterNIUrl = positionedPortal(({lon, lat, zoom}) => {
        const scale = cadastralScales[Math.max(9, Math.min(19, Math.round(zoom))) - 9];
        // Mapbender's hash uses latitude/longitude in degrees; the suffix sets the display SRS.
        return 'https://maps.lgln.niedersachsen.de/katasterkarten-online/mapbender/application/katasterkarten-online?' +
            `#${scale}@${lat}/${lon}r0@EPSG:25832`;
    }, {withZoom: true});

    const timOnlineUrl = positionedPortal(({center}) =>
        `https://www.tim-online.nrw.de/tim-online2/?bg=webatlas&center=${center}`, {utm: true});

    const atlasNordUrl = positionedPortal(({center: [east, north]}) =>
        `https://danord.gdi-sh.de/viewer/resources/apps/Anonym/index.html?lang=de&vm=2D&s=2000&c=${east}%2C${north}#/`, {utm: true});

    const thueringenUrl = positionedPortal(({center, zoom}) => {
        const maps = new URLSearchParams({MAPS: JSON.stringify({center, mode: '2D', zoom: Math.max(0, Math.round(zoom - 9))})});
        return `https://thueringenviewer.thueringen.de/thviewer3/index.html?${maps}`;
    }, {utm: true, withZoom: true});

    const flagsUrl = 'https://raw.githubusercontent.com/iridium1-waze/WME-L2DEGEO/main/';
    const flagIcon = (flag, initials, shared = false) => ({url: `${flagsUrl}${flag}.png`, initials, shared});

    const scdbMapUrl = 'https://www.scdb.info/de/karte/';

    const groups = [
        ['general', 'ALLGEMEINE KARTEN', [
            ['google', 'Google', '3bltdQi', ({lat, lon, zoom}) => `https://www.google.com/maps/@${lat},${lon},${zoom}z/data=!5m1!1e1`],
            ['bing', 'Bing', '2ESClzU', ({lat, lon, zoom}) => `https://www.bing.com/maps/traffic?cp=${lat}~${lon}&lvl=${zoom - 1}`],
            ['osm', 'OSM', '3jCiB2j', ({lat, lon, zoom}) => `http://www.openstreetmap.org/#map=${zoom}/${lat}/${lon}`],
            ['here', 'Here', '2YZi7eS', ({lat, lon, zoom}) => `https://wego.here.com/traffic/explore?map=${lat},${lon},${zoom},traffic`],
            ['mappy', 'Mappy', '2EVea3B', ({lat, lon}) => `https://en.mappy.com/plan#/${lat}%2C${lon}`],
            ['tomtom', 'TomTom', '2QJPZry', ({lat, lon, zoom}) => `https://plan.tomtom.com/de?p=${lat},${lon},${zoom - 1}z`],
            ['apple', 'Apple', '497XfDw', {fromSdk: appleMapsUrl}],
            ['lookmap', 'Lookmap', '3XVRJA4', ({lat, lon, zoom}) => `https://lookmap.skzk.dev/#c=${zoom}/${lat}/${lon}`],
        ]],
        ['speedcams', 'BLITZER', [
            ['scdb', 'SpeedCam', '2QNtBha', scdbMapUrl],
            ['blitzer-de', 'Blitzer.de', '4aF5O9X', ({lat, lon, zoom}) => `https://map.atudo.com/v4/?lat=${lat}&lng=${lon}&zoom=${zoom}`],
            ['osm-speedcams', 'OSM Blitzer', '2QNtBha', ({lat, lon, zoom}) => `http://frink.bplaced.de/blitzer/#map=${zoom}/${lat}/${lon}`],
        ]],
        ['street-data', 'GESCHWINDIGKEITEN / BILDER', [
            ['mapillary', 'Mapillary', '2DlCYBo', ({lat, lon, zoom}) => `https://www.mapillary.com/app/?lat=${lat}&lng=${lon}&z=${0.991 * zoom - 1.0997}`],
            ['osbrowser', 'OSBrowser', '2Gfre4s', ({lat, lon, zoom}) => `https://www.openstreetbrowser.org/#map=${zoom}/${lat}/${lon}&categories=car_maxspeed`],
            ['kartaview', 'KartaView', '3sNABM3', ({lat, lon, zoom}) => `https://kartaview.org/map/@${lat},${lon},${zoom - 1}z`],
        ]],
        ['geoportals', 'GEOPORTALE', [
            ['bayern-atlas', 'BY Atlas', '2YXn1sK', bayernAtlasUrl],
            ['bayerninfo', 'Bayerninfo', '2Y3CfyA', bayerninfoUrl],
            ['basemap', 'Basemap', '2QJJ8OZ', basemapUrl],
            ['geo-bw', 'Geoportal Baden-Württemberg', flagIcon('baden-wuerttemberg', 'BW'), 'https://www.geoportal-bw.de'],
            ['geo-be', 'Karten für Berlin', flagIcon('berlin', 'BE'), 'https://fbinter.stadt-berlin.de/fb/index.jsp'],
            ['geo-bb', 'Geoportal Brandenburg', flagIcon('brandenburg', 'BB'), 'https://geoportal.brandenburg.de/de/cms/portal/start'],
            ['geo-hb', 'Geoportal Bremen', flagIcon('bremen', 'HB'), 'https://geoportal.bremen.de/geoportal'],
            ['geo-hh', 'Geoportal Hamburg', flagIcon('hamburg', 'HH'), hamburgUrl],
            ['geo-he', 'Geoportal Hessen', flagIcon('hessen', 'HE'), 'https://www.geoportal.hessen.de/map?WMC=2139'],
            ['geo-he-frame', 'Geoportal Hessen Karten Frame (experimentell)', flagIcon('hessen', 'HF', true), 'https://www.geoportal.hessen.de/mapbender/frames/index.php'],
            ['geo-mv', 'Geoportal Mecklenburg-Vorpommern', flagIcon('mecklenburg-vorpommern', 'MV'), 'https://www.geoportal-mv.de/portal/Geodatenviewer/GAIA-MVlight'],
            ['geo-ni', 'Geobasis Niedersachsen', flagIcon('niedersachsen', 'NI'), geobasisNIUrl],
            ['geo-ni-kataster', 'Katasterkarte Niedersachsen', flagIcon('niedersachsen', 'NK', true), katasterNIUrl],
            ['geo-nw', 'Geoportal Nordrhein-Westfalen', flagIcon('nordrhein-westfalen', 'NW'), 'https://www.geoportal.nrw'],
            ['geo-nw-tim', 'TIM Online', flagIcon('nordrhein-westfalen', 'TI', true), timOnlineUrl],
            ['geo-nw-rhein-kreis-neuss', 'Rhein-Kreis-Neuss Geoportal', flagIcon('nordrhein-westfalen', 'RN', true), 'https://maps.rhein-kreis-neuss.de/rknportale/geoportal'],
            ['geo-rp', 'Geoportal Rheinland-Pfalz', flagIcon('rheinland-pfalz', 'RP'), 'https://www.geoportal.rlp.de'],
            ['geo-sl', 'Geoportal Saarland', flagIcon('saarland', 'SL'), 'https://geoportal.saarland.de/map?WMC=4331'],
            ['geo-sn', 'Geoportal Sachsen', flagIcon('sachsen', 'SN'), 'https://geoportal.sachsen.de/mapviewer/resources/apps/sachsenatlas/index.html'],
            ['geo-st', 'Sachsen-Anhalt-Viewer', flagIcon('sachsen-anhalt', 'ST'), 'https://www.geodatenportal.sachsen-anhalt.de/mapapps/resources/apps/viewer_v40/index.html?lang=de'],
            ['geo-sh', 'Digitaler Atlas Nord', flagIcon('schleswig-holstein', 'SH'), atlasNordUrl],
            ['geo-th', 'Geoportal Thüringen', flagIcon('thueringen', 'TH'), thueringenUrl],
        ]],
        ['waze', 'WAZE INTERN', [
            ['waze-reporting', 'Waze Partner Hub', '3jEtjWg', ({lat, lon, zoom}) => `https://www.waze.com/partnerhub/map-tool?lat=${lat}&lon=${lon}&zoom=${zoom - 1}`],
        ]],
    ];

    const scdbSearchRadius = 250;
    const scdbAmbiguityMargin = 12;
    const scdbAddressLimit = 32;
    // Official SDK ROAD_TYPE IDs; exclude private roads, parking lots and non-road features.
    const scdbRoadTypes = new Set([1, 2, 3, 4, 6, 7, 22]);

    function isScdbRoad(segment) {
        return Number.isSafeInteger(segment?.id) && scdbRoadTypes.has(segment.roadType);
    }

    function readScdbAddress(address) {
        const name = (item) => item?.isEmpty !== true && typeof item?.name === 'string'
            ? item.name.trim().replace(/\s+/g, ' ') : '';
        return {street: name(address?.street), place: name(address?.city)};
    }

    function roadDistance(geometry, {lon, lat}) {
        if (geometry?.type !== 'LineString' || !Array.isArray(geometry.coordinates)) return Infinity;
        // Project locally to metres and measure to each edge, not to vertices or the centroid.
        const mPerDegree = Math.PI * 6371008.8 / 180;
        const lonScale = mPerDegree * Math.cos(lat * Math.PI / 180);
        const wrap = (degrees) => (degrees + 540) % 360 - 180;
        let previous;
        let best = Infinity;
        for (const point of geometry.coordinates) {
            if (!Array.isArray(point) || !Number.isFinite(point[0]) || Math.abs(point[0]) > 180 ||
                !Number.isFinite(point[1]) || Math.abs(point[1]) > 90) {
                previous = undefined;
                continue;
            }
            if (previous) {
                const delta = wrap(point[0] - previous[0]);
                const x = (wrap(previous[0] - lon + delta / 2) - delta / 2) * lonScale;
                const y = (previous[1] - lat) * mPerDegree;
                const dx = delta * lonScale;
                const dy = (point[1] - previous[1]) * mPerDegree;
                const lengthSquared = dx * dx + dy * dy;
                const t = lengthSquared ? Math.max(0, Math.min(1, -(x * dx + y * dy) / lengthSquared)) : 0;
                best = Math.min(best, Math.hypot(x + t * dx, y + t * dy));
            }
            previous = point;
        }
        return best;
    }

    async function getScdbLocation(sdk, signal) {
        const segments = sdk.DataModel.Segments;
        const selection = await sdk.Editing.getSelection();
        signal.throwIfAborted();
        const ids = selection?.objectType === 'segment' ? selection.ids : [];
        if (ids.length > 1) return {message: 'Mehrere Segmente ausgewählt. Bitte nur ein Straßensegment auswählen.'};

        const getAddress = async (segmentId) => {
            signal.throwIfAborted();
            return readScdbAddress(await segments.getAddress({segmentId}));
        };
        let selectionNote = '';
        if (ids.length === 1) {
            const segment = await segments.getById({segmentId: ids[0]});
            if (isScdbRoad(segment)) {
                const address = await getAddress(segment.id);
                if (address.street) return {...address, message: 'Quelle: ausgewähltes WME-Straßensegment.'};
            }
            selectionNote = 'Die Auswahl ist keine benannte, geeignete Straße. ';
        }

        signal.throwIfAborted();
        const [center, loaded] = await Promise.all([sdk.Map.getMapCenter(), segments.getAll()]);
        signal.throwIfAborted();
        if (!Number.isFinite(center?.lon) || Math.abs(center.lon) > 180 ||
            !Number.isFinite(center?.lat) || Math.abs(center.lat) > 90) {
            return {message: 'Die WME-Kartenmitte ist noch nicht verfügbar.'};
        }
        const candidates = loaded.filter((segment) => isScdbRoad(segment) && Number.isSafeInteger(segment.primaryStreetId))
            .map((segment) => ({id: segment.id, distance: roadDistance(segment.geometry, center)}))
            .filter(({distance}) => distance <= scdbSearchRadius)
            .sort((a, b) => a.distance - b.distance);
        const addressKey = ({street, place}) => JSON.stringify([street, place].map((value) => value.normalize('NFC').toLowerCase()));
        let best;
        let checked = 0;
        for (const {id, distance} of candidates) {
            if (best && distance - best.distance > scdbAmbiguityMargin) break;
            if (checked++ >= scdbAddressLimit) {
                return {message: selectionNote + 'Zu viele nahe Straßensegmente. Bitte ein Straßensegment auswählen.'};
            }
            const address = await getAddress(id);
            if (!address.street) continue;
            if (!best) best = {...address, distance};
            else if (addressKey(address) !== addressKey(best)) {
                return {message: selectionNote + 'Mehrere Straßen oder Orte liegen ähnlich nah. Bitte das gewünschte Straßensegment auswählen.'};
            }
        }
        if (!best) {
            return {message: selectionNote + `Keine benannte, geeignete Straße im geladenen WME-Ausschnitt bis ${scdbSearchRadius} m. Bitte näher heranzoomen oder ein Straßensegment auswählen.`};
        }
        return {...best, message: selectionNote + `Quelle: nächste benannte WME-Straße, ca. ${Math.round(best.distance)} m von der Kartenmitte.`};
    }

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
            let url;
            if (typeof destination === 'string') {
                url = destination;
            } else if (typeof destination === 'function') {
                url = await destination(await getCenterZoom(sdk));
            } else {
                url = await destination.fromSdk(sdk);
            }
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

    const layoutStorageKey = 'wme-p2sm:sidebar-layout:v1';
    const groupIds = groups.map(([id]) => id);
    const serviceIds = Object.fromEntries(groups.map(([id, , services]) => [id, services.map(([serviceId]) => serviceId)]));
    const allServiceIds = Object.values(serviceIds).flat();

    function normalizeLayout(saved) {
        function knownIds(candidate, defaults) {
            return Array.isArray(candidate) ? [...new Set(candidate.filter((id) => defaults.includes(id)))] : [];
        }

        function completeOrder(candidate, defaults) {
            const known = knownIds(candidate, defaults);
            return [...known, ...defaults.filter((id) => !known.includes(id))];
        }

        return {
            moveGroups: saved?.moveGroups === true,
            moveButtons: saved?.moveButtons === true,
            compact: saved?.compact === true,
            iconsOnly: saved?.iconsOnly === true,
            hiddenGroups: knownIds(saved?.hiddenGroups, groupIds),
            hiddenButtons: knownIds(saved?.hiddenButtons, allServiceIds),
            groupOrder: completeOrder(saved?.groupOrder, groupIds),
            buttonOrder: Object.fromEntries(groupIds.map((id) => [id, completeOrder(saved?.buttonOrder?.[id], serviceIds[id])])),
        };
    }

    function readLayout() {
        try {
            return normalizeLayout(JSON.parse(window.localStorage.getItem(layoutStorageKey)));
        } catch {
            return normalizeLayout();
        }
    }

    function saveLayout(layout) {
        try {
            window.localStorage.setItem(layoutStorageKey, JSON.stringify(layout));
        } catch {
            // Keep the current layout usable when persistence is unavailable.
        }
    }

    function makePanel(sdk) {
        let layout = readLayout();
        let activeDrag;
        let dropRow;
        const element = (tag, className, text) => {
            const node = document.createElement(tag);
            if (className) node.className = className;
            if (text) node.textContent = text;
            return node;
        };
        const host = element('div');
        host.id = panelId;
        // Keep the UI and its CSS together regardless of where WME renders the tab.
        const shadow = host.attachShadow({mode: 'open'});
        const panel = element('section', 'p2sm-layout');
        panel.setAttribute('aria-label', 'P2SM Karten');
        const style = element('style');
        style.textContent = `
            :host(#wme-p2sm-sidebar-root) {
                all: initial;
                display: block; min-width: 0; max-width: 100%;
                color-scheme: light dark;
            }
            *, *::before, *::after { box-sizing: border-box; }
            .p2sm-layout {
                color-scheme: light dark; --p2sm-bg: #eaf2fa; --p2sm-tile: #f4f8fd; --p2sm-card: #fff; --p2sm-ink: #182638;
                --p2sm-muted: #475972; --p2sm-line: #aab9cc; --p2sm-accent: #075eb1;
                --p2sm-hover: #e8f2fd; --p2sm-warning: #fff2cc; --p2sm-warning-ink: #573800;
                --p2sm-error: #9b233b; --p2sm-gap: 10px; --p2sm-pad: 10px; --p2sm-target: 56px; --p2sm-tile-width: 80px;
                padding: var(--p2sm-pad); border-radius: .75rem; background: var(--p2sm-bg);
                color: var(--p2sm-ink); font: 400 14px/1.4 system-ui, sans-serif;
                min-width: 0; text-align: start; overflow-wrap: anywhere;
            }
            @media (prefers-color-scheme: dark) {
                .p2sm-layout {
                    --p2sm-bg: #111e2e; --p2sm-tile: #192b41; --p2sm-card: #202f43; --p2sm-ink: #edf4ff;
                    --p2sm-muted: #c4d2e5; --p2sm-line: #71839c; --p2sm-accent: #9accff;
                    --p2sm-hover: #304760; --p2sm-warning: #473817; --p2sm-warning-ink: #ffebae;
                    --p2sm-error: #ffb2bd;
                }
            }
            .p2sm-layout.p2sm-compact { --p2sm-gap: 5px; --p2sm-pad: 6px; --p2sm-target: 34px; --p2sm-tile-width: 68px; }
            .p2sm-layout [hidden] { display: none !important; }
            .p2sm-layout :is(.p2sm-controls, .p2sm-card, .p2sm-warning, .p2sm-empty) {
                box-sizing: border-box; border: 1px solid var(--p2sm-line); border-radius: .6rem;
                padding: var(--p2sm-pad); margin: 0; min-width: 0; background: var(--p2sm-card);
            }
            .p2sm-layout :is(.p2sm-header, .p2sm-map-list, .p2sm-controls, .p2sm-body) {
                display: grid; gap: var(--p2sm-gap); min-width: 0;
            }
            .p2sm-layout .p2sm-header { margin-bottom: var(--p2sm-gap); }
            .p2sm-hero {
                display: grid; gap: 3px; border-radius: 9px; padding: var(--p2sm-pad);
                background: #123456 linear-gradient(125deg, #123456, #124d77); color: #fff;
            }
            .p2sm-brand { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 10px; }
            .p2sm-brand h2 { font-size: 21px; line-height: 1.2; margin: 0; }
            .p2sm-version { padding: 2px 7px; border: 1px solid #bedcfa; border-radius: 999px; font-size: 12px; font-weight: 650; }
            .p2sm-hero a { justify-self: start; color: #d1ebff; font-size: 12px; text-decoration: underline; }
            .p2sm-layout .p2sm-hero a:focus-visible { outline-color: #fff; }
            .p2sm-layout :is(.p2sm-check, button, select) { cursor: pointer; }
            .p2sm-layout .p2sm-controls { border-color: var(--p2sm-accent); }
            .p2sm-layout .p2sm-settings-toggle {
                display: flex; align-items: center; justify-content: space-between; gap: 6px;
                inline-size: 100%; min-block-size: 42px; padding: 6px 10px; text-align: start;
                border: 1px solid var(--p2sm-accent); border-radius: 8px; background: var(--p2sm-hover);
                color: var(--p2sm-accent); font-weight: 750;
            }
            .p2sm-layout .p2sm-settings-toggle:enabled:hover { background: var(--p2sm-card); }
            .p2sm-disclosure { flex: none; }
            .p2sm-settings-toggle[aria-expanded="true"] .p2sm-disclosure { transform: rotate(180deg); }
            .p2sm-layout .p2sm-card { border-inline-start: 5px solid var(--p2sm-category, #3985c9); }
            .p2sm-card[data-category="speedcams"] { --p2sm-category: #da633c; }
            .p2sm-card[data-category="street-data"] { --p2sm-category: #925ebd; }
            .p2sm-card[data-category="geoportals"] { --p2sm-category: #238c77; }
            .p2sm-card[data-category="waze"] { --p2sm-category: #2888a7; }
            .p2sm-heading { margin: 0 0 var(--p2sm-gap); font-size: 12px; font-weight: 750; letter-spacing: .035em; }
            .p2sm-layout .p2sm-buttons {
                display: grid; gap: var(--p2sm-gap); min-width: 0;
                grid-template-columns: repeat(auto-fill, minmax(min(100%, var(--p2sm-tile-width)), 1fr));
            }
            .p2sm-layout.p2sm-icons-only .p2sm-buttons {
                grid-template-columns: repeat(auto-fill, minmax(min(100%, var(--p2sm-target)), 1fr));
            }
            .p2sm-layout :is(button, select) {
                border: 1px solid var(--p2sm-line); border-radius: .45rem; background: var(--p2sm-card);
                color: var(--p2sm-ink); font: inherit; box-sizing: border-box;
            }
            .p2sm-layout button:enabled:hover { border-color: var(--p2sm-accent); background: var(--p2sm-hover); }
            .p2sm-layout button:disabled { opacity: .42; cursor: default; }
            .p2sm-layout :is(button, select, input, a):focus-visible { outline: 2px solid var(--p2sm-accent); outline-offset: 2px; }
            .p2sm-layout .p2sm-map-button {
                min-width: 0; min-height: var(--p2sm-target); display: flex; flex-direction: column;
                justify-content: center; align-items: center; gap: 3px; padding: 4px 2px;
                text-align: center; background: var(--p2sm-tile); font-size: 11px; font-weight: 650;
            }
            .p2sm-layout.p2sm-compact .p2sm-map-button { flex-direction: row; font-size: 11px; }
            .p2sm-map-label { min-width: 0; max-width: 100%; }
            .p2sm-layout.p2sm-icons-only .p2sm-map-label { display: none; }
            .p2sm-layout .p2sm-map-icon {
                flex: none; width: 24px; height: 24px; display: grid; place-items: center;
                background: var(--p2sm-hover); border-radius: .25rem; color: var(--p2sm-accent);
                font-size: 11px; font-weight: 730;
            }
            .p2sm-layout.p2sm-compact .p2sm-map-icon { width: 18px; height: 18px; font-size: 9px; }
            .p2sm-layout .p2sm-map-icon img { width: 100%; height: 100%; object-fit: contain; }
            .p2sm-layout.p2sm-icons-only .p2sm-icon-shared img { display: none; }
            .p2sm-layout.p2sm-icons-only .p2sm-icon-shared .p2sm-icon-fallback { display: inline !important; }
            .p2sm-layout .p2sm-row {
                display: flex; align-items: center; flex-wrap: wrap; gap: 4px;
                border-block: 2px solid transparent; padding: 1px 2px;
            }
            .p2sm-layout .p2sm-row[data-p2sm-drop="before"] { border-block-start-color: var(--p2sm-accent); }
            .p2sm-layout .p2sm-row[data-p2sm-drop="after"] { border-block-end-color: var(--p2sm-accent); }
            .p2sm-layout .p2sm-row.p2sm-drag-source { opacity: .6; }
            .p2sm-layout .p2sm-drag-handle {
                display: grid; place-items: center; flex: none; width: 26px; height: 34px; border-radius: 5px;
                background: var(--p2sm-hover); color: var(--p2sm-accent); cursor: grab; user-select: none;
            }
            .p2sm-layout .p2sm-drag-handle:active { cursor: grabbing; }
            .p2sm-layout .p2sm-check { display: inline-flex; align-items: center; gap: 6px; min-height: 28px; overflow-wrap: anywhere; }
            .p2sm-layout .p2sm-row > :first-child { flex: 1 1 5.5rem; min-width: 0; }
            .p2sm-layout .p2sm-check input { flex: none; margin: 0; accent-color: var(--p2sm-accent); }
            .p2sm-layout .p2sm-arrows { display: inline-flex; gap: .2rem; }
            .p2sm-layout :is(.p2sm-arrows button, .p2sm-reset, select) { min-height: 34px; padding: 4px 7px; }
            .p2sm-layout .p2sm-arrows button { min-width: 34px; }
            .p2sm-layout fieldset { margin: 0; padding: .25rem .4rem; min-width: 0; border: 1px solid var(--p2sm-line); border-radius: .45rem; }
            .p2sm-layout legend { padding: 0 .3rem; font-weight: 650; }
            .p2sm-layout select { width: 100%; }
            .p2sm-layout .p2sm-help { margin: .15rem 0; font-size: 12px; color: var(--p2sm-muted); }
            .p2sm-layout .p2sm-error:not(:empty) { margin-top: var(--p2sm-gap); color: var(--p2sm-error); font-weight: 600; }
            .p2sm-layout .p2sm-scdb { display: grid; gap: .3rem; margin-top: var(--p2sm-gap); }
            .p2sm-scdb label { display: grid; gap: .15rem; }
            .p2sm-scdb input {
                width: 100%; min-width: 0; padding: .3rem; border: 1px solid var(--p2sm-line);
                border-radius: .35rem; background: var(--p2sm-tile); color: var(--p2sm-ink); font: inherit;
            }
            .p2sm-scdb a { justify-self: start; color: var(--p2sm-accent); text-decoration: underline; }
            .p2sm-layout .p2sm-warning { background: var(--p2sm-warning); color: var(--p2sm-warning-ink); font-size: 12px; }
            .p2sm-layout .p2sm-sr-only { margin-block-end: -1px; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
        `;
        const header = element('div', 'p2sm-header');
        const hero = element('div', 'p2sm-hero');
        const brand = element('div', 'p2sm-brand');
        const update = element('a', '', 'Nach Updates suchen');
        update.href = 'https://update.greasyfork.org/scripts/511905/WME%20Permalink%20to%20Several%20Maps.user.js';
        update.target = '_blank';
        update.rel = 'noopener noreferrer';
        brand.append(element('h2', '', 'P2SM · Karten'), element('span', 'p2sm-version', `v${version}`));
        hero.append(brand, update);

        const toggle = element('button', 'p2sm-settings-toggle');
        toggle.type = 'button';
        toggle.setAttribute('aria-expanded', 'false');
        const gear = element('span', '', '⚙');
        const disclosure = element('span', 'p2sm-disclosure', '▾');
        gear.setAttribute('aria-hidden', 'true');
        disclosure.setAttribute('aria-hidden', 'true');
        const toggleLabel = element('span', '', 'Layout-Einstellungen');
        toggleLabel.prepend(gear, ' ');
        toggle.append(toggleLabel, disclosure);
        const controls = element('div', 'p2sm-controls');
        controls.id = 'wme-p2sm-layout-controls';
        controls.hidden = true;
        toggle.setAttribute('aria-controls', controls.id);
        toggle.addEventListener('click', () => {
            clearDrag();
            controls.hidden = !controls.hidden;
            toggle.setAttribute('aria-expanded', String(!controls.hidden));
        });
        const live = element('div', 'p2sm-sr-only');
        live.setAttribute('role', 'status');
        header.append(hero, toggle, controls);
        const categories = element('fieldset');
        const categoryList = element('div');
        categories.append(element('legend', '', 'Sichtbare Kategorien'), categoryList);
        const buttonEditor = element('fieldset');
        const chooserLabel = element('label');
        const chooser = element('select');
        const buttonList = element('div');
        chooserLabel.append(element('span', '', 'Kategorie für die Kartenbuttons'), chooser);
        buttonEditor.append(element('legend', '', 'Sichtbare Kartenbuttons'),
            element('p', 'p2sm-help', 'Ein Häkchen zeigt den Kartenbutton samt Link in der Übersicht an, sofern seine Kategorie eingeblendet ist. Die Auswahl bleibt auch bei ausgeblendeten Kategorien erhalten.'),
            chooserLabel, buttonList);

        function checkbox(text, checked, onChange) {
            const label = element('label', 'p2sm-check');
            const input = element('input');
            input.type = 'checkbox';
            input.checked = checked;
            input.addEventListener('change', () => onChange(input.checked));
            label.append(input, element('span', '', text));
            return {label, input};
        }

        const toggles = [
            ['moveGroups', 'Kategorien umsortieren', renderCategories],
            ['moveButtons', 'Buttons umsortieren', renderButtonSettings],
            ['compact', 'Kompakt-Modus', applyModes],
            ['iconsOnly', 'Nur Icons', applyModes],
        ].map(([key, text, refresh]) => {
            const {label, input} = checkbox(text, layout[key], (checked) => {
                layout[key] = checked;
                refresh();
                saveLayout(layout);
            });
            controls.append(label);
            return [key, input];
        });
        const reset = element('button', 'p2sm-reset', 'Layout zurücksetzen');
        reset.type = 'button';
        reset.addEventListener('click', () => {
            layout = normalizeLayout();
            toggles.forEach(([key, input]) => { input.checked = layout[key]; });
            renderSettings();
            applyModes();
            renderMaps();
            saveLayout(layout);
            live.textContent = 'Standardlayout wiederhergestellt.';
        });
        controls.prepend(element('p', 'p2sm-help', 'Änderungen erscheinen sofort in der Kartenübersicht und werden gespeichert. Zum Umsortieren den Griff ⋮⋮ ziehen oder die ↑-/↓-Schaltflächen verwenden.'));
        controls.append(categories, buttonEditor, reset);

        const body = element('div', 'p2sm-body');
        const mapList = element('div', 'p2sm-map-list');
        const empty = element('p', 'p2sm-empty', 'Keine Kartenbuttons sichtbar. Unter „Layout-Einstellungen“ können Sie Kategorien und Kartenbuttons wieder einblenden.');
        const warning = element('p', 'p2sm-warning');
        const warningIcon = element('span', '', '⚠ ');
        warningIcon.setAttribute('aria-hidden', 'true');
        warning.append(warningIcon, 'Hinweis: Einige der externen Karten sind als Informationsquelle zur Kartenbearbeitung nicht zulässig!');
        body.append(mapList, empty, warning);
        panel.append(header, body, live);
        shadow.append(style, panel);

        const scdbHost = element('div');
        const scdbHelper = element('fieldset', 'p2sm-scdb');
        scdbHelper.hidden = true;
        const scdbStatus = element('p', 'p2sm-help');
        scdbStatus.setAttribute('role', 'status');
        function scdbField(title) {
            const label = element('label');
            const input = element('input');
            input.type = 'text';
            input.readOnly = true;
            input.addEventListener('click', () => input.select());
            label.append(element('span', '', title), input);
            label.hidden = true;
            scdbHelper.append(label);
            return (value) => {
                input.value = value ?? '';
                label.hidden = !value;
            };
        }
        const showStreet = scdbField('Straße');
        const showPlace = scdbField('Ort');
        const scdbLink = element('a', '', 'SCDB-Blitzerkarte öffnen');
        scdbLink.href = scdbMapUrl;
        scdbLink.target = '_blank';
        scdbLink.rel = 'noopener noreferrer';
        scdbHelper.prepend(element('legend', '', 'SpeedCam · SCDB-Blitzerkarte'));
        scdbHelper.append(scdbStatus, element('p', 'p2sm-help',
            'Straße und Ort aus WME können hier kopiert werden. Die Blitzerkarte öffnet sich separat, ohne WME-Daten zu übernehmen.'), scdbLink);
        scdbHost.append(scdbHelper);

        async function prepareScdb(button) {
            scdbHelper.hidden = false;
            showStreet();
            showPlace();
            scdbStatus.textContent = 'Straße und Ort werden aus WME ermittelt …';
            button.disabled = true;
            const controller = new AbortController();
            try {
                const {street, place, message} = await withTimeout(getScdbLocation(sdk, controller.signal), 3000,
                    'Zeitüberschreitung beim Lesen der WME-Straßendaten.');
                showStreet(street);
                showPlace(place);
                scdbStatus.textContent = message + (street && !place ? ' Für dieses Segment ist in WME kein Ort eingetragen.' : '');
            } catch {
                scdbStatus.textContent = 'WME-Straßendaten sind momentan nicht verfügbar. Bitte erneut versuchen.';
            } finally {
                controller.abort();
                button.disabled = false;
            }
        }

        const categoryViews = new Map(groups.map(([id, title, services]) => {
            const section = element('section', 'p2sm-card');
            section.dataset.category = id;
            const buttons = element('div', 'p2sm-buttons');
            const status = element('div', 'p2sm-error');
            status.setAttribute('role', 'alert');
            const views = new Map(services.map(([serviceId, label, icon, destination]) => {
                const button = element('button', 'p2sm-map-button');
                button.type = 'button';
                button.title = label;
                button.setAttribute('aria-label', label);
                const badge = element('span', 'p2sm-map-icon');
                badge.classList.toggle('p2sm-icon-shared', icon.shared === true || serviceId === 'osm-speedcams');
                badge.setAttribute('aria-hidden', 'true');
                const initials = icon.initials ?? {'bayern-atlas': 'BY', bayerninfo: 'BI', basemap: 'BM'}[serviceId] ??
                    (label.includes(' ') ? label.split(' ').map((word) => word[0]).join('') : label.slice(0, 2));
                const fallback = element('span', 'p2sm-icon-fallback', initials.toUpperCase());
                const image = element('img');
                image.alt = '';
                image.hidden = true;
                image.addEventListener('load', () => { image.hidden = false; fallback.hidden = true; });
                image.addEventListener('error', () => { image.hidden = true; fallback.hidden = false; });
                badge.append(fallback, image);
                image.src = icon.url ?? `https://bit.ly/${icon}`;
                button.append(badge, element('span', 'p2sm-map-label', label));
                button.addEventListener('click', () => serviceId === 'scdb'
                    ? prepareScdb(button) : openService(sdk, label, destination, status));
                return [serviceId, {label, button}];
            }));
            section.append(element('h3', 'p2sm-heading', title), buttons, status);
            if (id === 'speedcams') section.append(scdbHost);
            return [id, {title, section, buttons, views}];
        }));

        function applyModes() {
            panel.classList.toggle('p2sm-compact', layout.compact);
            panel.classList.toggle('p2sm-icons-only', layout.iconsOnly);
        }

        function renderMaps() {
            scdbHost.hidden = layout.hiddenButtons.includes('scdb');
            const sections = [];
            for (const id of layout.groupOrder) {
                if (layout.hiddenGroups.includes(id)) continue;
                const {section, buttons, views} = categoryViews.get(id);
                const visibleButtons = layout.buttonOrder[id].filter((serviceId) => !layout.hiddenButtons.includes(serviceId));
                if (!visibleButtons.length) continue;
                buttons.replaceChildren(...visibleButtons.map((serviceId) => views.get(serviceId).button));
                sections.push(section);
            }
            mapList.replaceChildren(...sections);
            empty.hidden = sections.length > 0;
        }

        function clearDropMarker() {
            if (dropRow) delete dropRow.dataset.p2smDrop;
            dropRow = undefined;
        }

        function clearDrag() {
            clearDropMarker();
            if (activeDrag) activeDrag.row.classList.remove('p2sm-drag-source');
            activeDrag = undefined;
        }

        function addReorderControls(row, order, index, label, refresh, focusAfter, kind) {
            function move(from, to, movedLabel, arrowDelta) {
                if (to === from || to < 0 || to >= order.length) return;
                const [id] = order.splice(from, 1);
                order.splice(to, 0, id);
                refresh();
                renderMaps();
                saveLayout(layout);
                if (arrowDelta) focusAfter(to, arrowDelta);
                live.textContent = `${kind} ${movedLabel}: Position ${to + 1} von ${order.length}.`;
            }

            const handle = element('span', 'p2sm-drag-handle', '⋮⋮');
            handle.draggable = true;
            handle.setAttribute('aria-hidden', 'true');
            handle.title = `${label} ziehen`;
            handle.addEventListener('dragstart', (event) => {
                if (!event.dataTransfer) return;
                clearDrag();
                activeDrag = {order, index, row, label};
                event.dataTransfer.effectAllowed = 'move';
                event.dataTransfer.setData('text/plain', label);
                row.classList.add('p2sm-drag-source');
            });
            handle.addEventListener('dragend', () => {
                if (activeDrag?.row === row) clearDrag();
            });
            const canDrop = () => activeDrag?.order === order && activeDrag.index !== index;
            function dropSide(event) {
                const {top, height} = row.getBoundingClientRect();
                return event.clientY < top + height / 2 ? 'before' : 'after';
            }
            row.addEventListener('dragover', (event) => {
                if (!canDrop()) return;
                event.preventDefault();
                if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
                if (dropRow !== row) clearDropMarker();
                dropRow = row;
                row.dataset.p2smDrop = dropSide(event);
            });
            row.addEventListener('dragleave', (event) => {
                if (dropRow === row && !row.contains(event.relatedTarget)) clearDropMarker();
            });
            row.addEventListener('drop', (event) => {
                if (!canDrop()) return;
                event.preventDefault();
                const {index: from, label: movedLabel} = activeDrag;
                const boundary = index + (dropSide(event) === 'after' ? 1 : 0);
                clearDrag();
                move(from, boundary - (from < boundary ? 1 : 0), movedLabel);
            });

            const actions = element('span', 'p2sm-arrows');
            for (const [delta, symbol, direction] of [[-1, '↑', 'nach oben'], [1, '↓', 'nach unten']]) {
                const action = element('button', '', symbol);
                action.type = 'button';
                action.setAttribute('aria-label', `${label} ${direction} verschieben`);
                action.title = `${label} ${direction} verschieben`;
                const next = index + delta;
                action.disabled = next < 0 || next >= order.length;
                action.addEventListener('click', () => move(index, next, label, delta));
                actions.append(action);
            }
            row.append(handle, actions);
        }

        function focusMove(list, index, delta) {
            const actions = list.children[index].lastElementChild.children;
            const preferred = delta < 0 ? 0 : 1;
            (actions[preferred].disabled ? actions[1 - preferred] : actions[preferred]).focus();
        }

        function renderCategories() {
            clearDrag();
            categoryList.replaceChildren(...layout.groupOrder.map((id, index) => {
                const {title} = categoryViews.get(id);
                const row = element('div', 'p2sm-row');
                row.append(checkbox(title, !layout.hiddenGroups.includes(id), (checked) => {
                    layout.hiddenGroups = checked ? layout.hiddenGroups.filter((hidden) => hidden !== id) : [...layout.hiddenGroups, id];
                    renderMaps();
                    saveLayout(layout);
                }).label);
                if (layout.moveGroups) addReorderControls(row, layout.groupOrder, index, title, () => {
                    renderCategories();
                    renderChooser();
                }, (next, delta) => focusMove(categoryList, next, delta), 'Kategorie');
                return row;
            }));
        }

        function renderChooser() {
            const selected = chooser.value;
            chooser.replaceChildren(...layout.groupOrder.map((id) => {
                const option = element('option', '', categoryViews.get(id).title);
                option.value = id;
                return option;
            }));
            chooser.value = groupIds.includes(selected) ? selected : layout.groupOrder[0];
            renderButtonSettings();
        }

        function renderButtonSettings() {
            clearDrag();
            const id = chooser.value;
            const order = layout.buttonOrder[id];
            const {views} = categoryViews.get(id);
            buttonList.replaceChildren(...order.map((serviceId, index) => {
                const label = views.get(serviceId).label;
                const row = element('div', 'p2sm-row');
                row.append(checkbox(label, !layout.hiddenButtons.includes(serviceId), (checked) => {
                    layout.hiddenButtons = checked ? layout.hiddenButtons.filter((hidden) => hidden !== serviceId) : [...layout.hiddenButtons, serviceId];
                    renderMaps();
                    saveLayout(layout);
                }).label);
                if (layout.moveButtons) addReorderControls(row, order, index, label, renderButtonSettings,
                    (next, delta) => focusMove(buttonList, next, delta), 'Button');
                return row;
            }));
        }

        function renderSettings() {
            renderCategories();
            renderChooser();
        }

        chooser.addEventListener('change', renderButtonSettings);
        applyModes();
        renderSettings();
        renderMaps();
        return host;
    }

    const sdkTimeout = 30000;
    const readyTimeout = 45000;
    const sidebarTimeout = 15000;

    class StartupError extends Error {}

    function withStartupTimeout(promise, delay, message) {
        return withTimeout(promise, delay, message, StartupError);
    }

    async function withTimeout(promise, delay, message, ErrorType = Error) {
        let timeout;
        try {
            return await Promise.race([promise, new Promise((_, reject) => {
                timeout = window.setTimeout(() => reject(new ErrorType(message)), delay);
            })]);
        } finally {
            window.clearTimeout(timeout);
        }
    }

    async function waitForGlobal(read, deadline, name) {
        while (true) {
            const value = read();
            // Do not let the async return adopt SDK_INITIALIZED before we can time it out.
            if (value) return {value};
            const remaining = deadline - performance.now();
            if (remaining <= 0) throw new StartupError(`Zeitüberschreitung: ${name} wurde vom WME nicht bereitgestellt.`);
            await new Promise((resolve) => window.setTimeout(resolve, Math.min(100, remaining)));
        }
    }

    async function waitForSdk() {
        const deadline = performance.now() + sdkTimeout;
        const {value: initialized} = await waitForGlobal(() => window.SDK_INITIALIZED, deadline, 'SDK_INITIALIZED');
        const initialization = Promise.resolve(initialized).catch(() => {
            throw new StartupError('WME hat die SDK-Initialisierung (SDK_INITIALIZED) abgelehnt.');
        });
        await withStartupTimeout(initialization, Math.max(0, deadline - performance.now()),
            'Zeitüberschreitung: SDK_INITIALIZED wurde nicht abgeschlossen.');
        const {value: getSdk} = await waitForGlobal(() => {
            const read = window.getWmeSdk;
            return typeof read === 'function' && read;
        }, deadline, 'getWmeSdk');
        return getSdk;
    }

    async function waitForDocument() {
        if (document.readyState !== 'loading') return;
        let onReady;
        const ready = new Promise((resolve) => {
            onReady = resolve;
            document.addEventListener('DOMContentLoaded', onReady, {once: true});
        });
        try {
            await withStartupTimeout(ready, sdkTimeout, 'Zeitüberschreitung beim Laden des WME-Dokuments (DOMContentLoaded).');
        } finally {
            document.removeEventListener('DOMContentLoaded', onReady);
        }
    }

    async function waitForEditor(sdk) {
        let unsubscribe;
        let subscriptionFailed = false;
        let stateFailed = false;
        const ready = new Promise((resolve, reject) => {
            // Unlike once(), on() lets us detach if the state check or the timeout wins.
            try {
                unsubscribe = sdk.Events.on({eventName: 'wme-ready', eventHandler: resolve});
            } catch {
                subscriptionFailed = true;
            }

            Promise.resolve().then(() => sdk.State.isReady()).then((isReady) => {
                if (isReady === true) resolve();
                else if (subscriptionFailed) reject(new StartupError('WME ist noch nicht bereit; das Ereignis wme-ready konnte nicht abonniert werden.'));
            }, () => {
                stateFailed = true;
                if (subscriptionFailed) reject(new StartupError('WME-Bereitschaft konnte weder über wme-ready noch über State.isReady geprüft werden.'));
            });
        });

        let timeout;
        try {
            await Promise.race([ready, new Promise((_, reject) => {
                timeout = window.setTimeout(() => {
                    const detail = subscriptionFailed ? 'wme-ready konnte nicht abonniert werden.'
                        : stateFailed ? 'Kein wme-ready; State.isReady ist fehlgeschlagen.' : 'WME hat keine Bereitschaft gemeldet (wme-ready / State.isReady).';
                    reject(new StartupError(`Zeitüberschreitung: ${detail}`));
                }, readyTimeout);
            })]);
        } finally {
            window.clearTimeout(timeout);
            if (unsubscribe) {
                Promise.resolve().then(() => unsubscribe()).catch(() => {
                    console.warn('[P2SM] Die Registrierung für wme-ready konnte nicht entfernt werden.');
                });
            }
        }
    }

    async function mountPanel(sdk, panel) {
        const registration = Promise.resolve(sdk.Sidebar.registerScriptTab());
        try {
            const {tabLabel, tabPane} = await withStartupTimeout(registration, sidebarTimeout,
                'Zeitüberschreitung beim Registrieren des P2SM-Tabs in der WME-Seitenleiste.');
            if (tabPane.querySelector(`#${panelId}`)) return;
            tabLabel.append('P2SM');
            tabPane.append(panel);
        } catch (error) {
            // Only remove our tab if registration succeeds, even if it finishes after the timeout.
            registration.then(() => sdk.Sidebar.removeScriptTab(), () => {}).catch(() => {
                console.warn('[P2SM] Der unvollständige P2SM-Tab konnte nicht entfernt werden.');
            });
            throw error;
        }
    }

    async function start() {
        let phase = 'WME-SDK laden';
        try {
            const getSdk = await waitForSdk();
            phase = 'WME-Dokument laden';
            await waitForDocument();
            phase = 'WME-SDK-Instanz erstellen (getWmeSdk)';
            const sdk = getSdk.call(window, {scriptId: 'WME-P2SM', scriptName: 'WME Permalink to several Maps', mode: 'async'});
            phase = 'Auf WME-Bereitschaft warten';
            await waitForEditor(sdk);
            phase = 'P2SM-Tab erstellen';
            const panel = makePanel(sdk);
            phase = 'P2SM-Tab in der WME-Seitenleiste registrieren';
            await mountPanel(sdk, panel);
        } catch (error) {
            const detail = error instanceof StartupError ? ` ${error.message}` : '';
            const message = `P2SM-Start fehlgeschlagen (${phase}).${detail}`;
            delete window[startupKey];
            console.error(`[P2SM] ${message}`);
            window.alert(message);
        }
    }

    start();
})();
