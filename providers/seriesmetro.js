var StreamNuvioDirect=(function(){

    var module={exports:{}};

    var StreamNuvioProviders=(function(){
var module={exports:{}};
var StreamNuvioBadges=(function(){
var modules=Object.create(null);
function require(name){if(!modules[name])throw new Error("Module not found: "+name);return modules[name];}
modules['./stream_language_display.js']=(function(){
var module={exports:{}};var exports=module.exports;
function identifyLanguage(value) {

    const s = String(value || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g,"")
        .toLowerCase();

    const labels = [];

    function add(label) {
        if (!labels.includes(label)) labels.push(label);
    }

    const subtitles = /\b(subtitulado|subtitulada|subbed|subtitles|subtitulos)\b/.test(s);

    const audioText = s.replace(
        /\b(latino|latam|castellano|espanol|spanish|english|ingles|japanese|japones)[\s._-]+(?:subtitulado|subtitulada|subbed|subtitles|subtitulos)\b/g,
        " "
    );

    const latino = /\b(latino|latam|lat|es[-_.]?(?:mx|la|419))\b/.test(audioText);
    const castellano = /\b(castellano|es[-_.]?es)\b/.test(audioText);
    const brazilian = /\b(portugues brasileno|brazilian|brasileno|pt[-_.]?br)\b/.test(audioText);

    if (latino) add("Latino");

    if (castellano) add("Castellano");

    if (!latino && !castellano &&
        /\b(espanol|spanish)\b/.test(audioText)) {
        add("Spanish");
    }

    if (/\b(ingles|english|en-us|en-gb)\b/.test(audioText))
        add("Ingles");

    if (/\b(japones|japanese|ja-jp)\b/.test(audioText))
        add("Japones");

    if (brazilian) {
        add("Brazilian");
    } else if (/\b(portugues|portuguese|pt-pt)\b/.test(audioText)) {
        add("Portugues");
    }

    if (/\b(frances|french|fr-fr)\b/.test(audioText))
        add("French");

    if (/\b(italiano|italian|it-it)\b/.test(audioText))
        add("Italian");

    if (/\b(aleman|german|de-de)\b/.test(audioText))
        add("German");

    if (/\b(coreano|korean|ko-kr)\b/.test(audioText))
        add("Korean");

    if (/\b(chino|chinese|zh-cn|zh-tw)\b/.test(audioText))
        add("Chinese");

    if (/\b(ruso|russian|ru-ru)\b/.test(audioText))
        add("Russian");

    if (/\bdual\b/.test(audioText))
        add("Dual Audio");

    if (/\bmulti\b/.test(audioText))
        add("Multi Audio");

    if (subtitles)
        add("Subtitulado");

    return labels.length
        ? labels.join(" + ")
        : "Idioma desconocido";
}

module.exports = { identifyLanguage };
return module.exports;})();
modules['./stream_language_icons.js']=(function(){
var module={exports:{}};var exports=module.exports;
const { identifyLanguage } = require("./stream_language_display.js");

const icons = {
    "Latino": "\u{1F1F2}\u{1F1FD}",
    "Castellano": "\u{1F1EA}\u{1F1F8}",
    "Ingles": "\u{1F1FA}\u{1F1F8}",
    "Japones": "\u{1F1EF}\u{1F1F5}",
    "Portugues": "\u{1F1E7}\u{1F1F7}",
    "Dual Audio": "\u{1F50A}",
    "Multi Audio": "\u{1F310}",
    "Subtitulado": "\u{1F4AC}",
    "Idioma desconocido": "\u2754"
};

function formatLanguage(value) {
    return identifyLanguage(value).split(" + ")
        .map(x => (icons[x] || "\u2754") + " " + x)
        .join(" + ");
}

module.exports = { formatLanguage };
return module.exports;})();
modules['./stream_media_detector.js']=(function(){
var module={exports:{}};var exports=module.exports;
const { identifyLanguage } = require("./stream_language_display.js");

function detectMedia(value) {
    let raw = String(value || "");

    // Ignore URL query parameters and fragments.
    raw = raw.split(/[?#]/)[0];

    // Inspect only the path, not the hostname.
    raw = raw.replace(/^[a-z][a-z0-9+.-]*:\/\/[^/]+/i, "");

    try { raw = decodeURIComponent(raw); } catch(e) {}

    const s = raw.normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/_/g, " ");

    function pick(rules) {
        for (const [pattern, label] of rules) {
            if (pattern.test(s)) return label;
        }
        return null;
    }

    return {
        language: identifyLanguage(s),

        resolution: pick([
            [/\b(2160p|4k|uhd)\b/, "2160p"],
            [/\b1080p\b/, "1080p"],
            [/\b720p\b/, "720p"],
            [/\b480p\b/, "480p"],
            [/\b360p\b/, "360p"]
        ]),

        source: pick([
            [/\bweb[ .-]?dl\b/, "WEB-DL"],
            [/\bweb[ .-]?rip\b/, "WEBRip"],
            [/\bblu[ .-]?ray\b/, "BluRay"],
            [/\bbdrip\b/, "BDRip"],
            [/\bbrrip\b/, "BRRip"],
            [/\bhdrip\b/, "HDRip"],
            [/\bdvdrip\b/, "DVDRip"],
            [/\bhdcam\b/, "HDCAM"],
            [/\bcam\b/, "CAM"],
            [/\bhdts\b/, "HDTS"]
        ]),

        videoCodec: pick([
            [/\b(hevc|x265|h[ .-]?265)\b/, "HEVC"],
            [/\b(x264|h[ .-]?264|avc)\b/, "H.264"],
            [/\bav1\b/, "AV1"],
            [/\bvp9\b/, "VP9"]
        ]),

        audioCodec: pick([
            [/\b(eac3|e-ac3|ddp)\b/, "EAC3"],
            [/\b(ac3|ac-3)\b/, "AC3"],
            [/\bdts[ .-]?hd\b/, "DTS-HD"],
            [/\bdts\b/, "DTS"],
            [/\btruehd\b/, "TrueHD"],
            [/\baac\b/, "AAC"],
            [/\bopus\b/, "Opus"]
        ]),

        channels: pick([
            [/\b7[ .]1\b/, "7.1"],
            [/\b5[ .]1\b/, "5.1"],
            [/\b2[ .]0\b/, "2.0"]
        ]),

        dynamicRange: pick([
            [/\bdolby[ .-]?vision\b/, "Dolby Vision"],
            [/\bhdr10\+/, "HDR10+"],
            [/\bhdr10\b/, "HDR10"],
            [/\bhdr\b/, "HDR"],
            [/\bsdr\b/, "SDR"]
        ]),

        atmos: /\batmos\b/.test(s),

        format: pick([
            [/\.m3u8$/, "HLS"],
            [/\.mpd$/, "DASH"],
            [/\.mp4$/, "MP4"],
            [/\.mkv$/, "MKV"],
            [/\.webm$/, "WebM"],
            [/\.avi$/, "AVI"]
        ]),

        verified: false,
        evidence: "filename_or_label"
    };
}

module.exports = { detectMedia };
return module.exports;})();
modules['./stream_media_metadata.js']=(function(){
var module={exports:{}};var exports=module.exports;
const { detectMedia } = require("./stream_media_detector.js");
const { identifyLanguage } = require("./stream_language_display.js");
const { formatLanguage } = require("./stream_language_icons.js");

function describeMedia(stream) {
    const explicit = [stream.language, stream.languages, stream.audio]
        .flat()
        .filter(x => typeof x === "string" && x.trim());

    const filename = detectMedia(stream.filename || "");
    const url = detectMedia(stream.url || "");

    const unknown = "Idioma desconocido";
    const declared = identifyLanguage(explicit.join(" + "));

    let language = unknown;
    let languageSource = "unknown";

    if (declared !== unknown) {
        language = declared;
        languageSource = "declared";
    } else if (filename.language !== unknown) {
        language = filename.language;
        languageSource = "filename";
    } else if (url.language !== unknown) {
        language = url.language;
        languageSource = "url";
    }

    const quality = stream.quality ||
        filename.resolution || url.resolution || null;

    const metadata = {
        language,
        languageSource,
        resolution: quality,
        source: filename.source || url.source,
        videoCodec: filename.videoCodec || url.videoCodec,
        audioCodec: filename.audioCodec || url.audioCodec,
        channels: filename.channels || url.channels,
        dynamicRange: filename.dynamicRange || url.dynamicRange,
        atmos: filename.atmos || url.atmos,
        format: filename.format || url.format,
        verified: false
    };

    const display = [
        formatLanguage(language),
        metadata.resolution,
        metadata.source,
        metadata.videoCodec,
        metadata.audioCodec,
        metadata.channels,
        metadata.dynamicRange,
        metadata.atmos ? "Atmos" : null,
        metadata.format
    ].filter(Boolean).join(" | ");

    return { metadata, display };
}

module.exports = { describeMedia };
return module.exports;})();
modules['./streamnuvio_badge_formatter.js']=(function(){
var module={exports:{}};var exports=module.exports;
function formatBadgeTitle(data) {

    const languages = {
        "latino":"Latino",
        "latam":"Latino",
        "es-mx":"Latino",
        "es-419":"Latino",
        "castellano":"Castellano",
        "es-es":"Castellano",
        "espanol":"Spanish",
        "spanish":"Spanish",
        "ingles":"English",
        "english":"English",
        "japones":"Japanese",
        "japanese":"Japanese",
        "portugues":"Portuguese",
        "portuguese":"Portuguese",
        "portugues brasileño":"Brazilian",
        "portugues brasileno":"Brazilian",
        "brazilian":"Brazilian",
        "pt-br":"Brazilian",
        "frances":"French",
        "french":"French",
        "italiano":"Italian",
        "italian":"Italian",
        "aleman":"German",
        "german":"German",
        "coreano":"Korean",
        "korean":"Korean",
        "chino":"Chinese",
        "chinese":"Chinese",
        "ruso":"Russian",
        "russian":"Russian",
        "dual audio":"Dual Audio",
        "multi audio":"Multi",
        "multi":"Multi",
        "idioma desconocido":"",
        "unknown":"",
        "subtitulado":"Subtitulado",
        "latino subtitulado":"Subtitulado"
    };

    function normalize(value) {
        return String(value || "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g,"")
            .trim()
            .toLowerCase();
    }

    const audio = String(data.language || "")
        .split(" + ")
        .map(x => languages[normalize(x)] || "")
        .filter(Boolean);

    const tags = [
        data.resolution,
        ...audio,
        data.source,
        data.videoCodec,
        data.dynamicRange,
        data.audioCodec,
        data.channels,
        data.atmos === true ? "Atmos" : ""
    ].filter(Boolean);

    const lines = [

        [...new Set(tags)].join(" "),
        data.server
    ].filter(Boolean);

    return lines.join("\n");
}

module.exports = {formatBadgeTitle};
return module.exports;})();
modules['./streamnuvio_badge_adapter.js']=(function(){
var module={exports:{}};var exports=module.exports;
const {describeMedia}=require("./stream_media_metadata.js");
const {formatBadgeTitle}=require("./streamnuvio_badge_formatter.js");

function decorateStream(stream){
    const result=describeMedia(stream);
    const metadata=result.metadata;

    return {
        ...stream,
        title:formatBadgeTitle({
            ...metadata,
            title:stream.title||stream.name||"",
            server:stream.server||""
        })
    };
}

function decorateStreams(streams){
    return streams.map(decorateStream);
}

module.exports={decorateStream,decorateStreams};
return module.exports;})();
return modules['./streamnuvio_badge_adapter.js'];
})();
if(typeof module!=="undefined" && module.exports){module.exports=StreamNuvioBadges;}
function decorateProviderResults(streams, engine){

    if (!Array.isArray(streams)) return streams;

    if (!engine || typeof engine.decorateStream !== "function")
        return streams;

    return streams.map(stream => {

        if (!stream || typeof stream !== "object")
            return stream;

        try {

            const decorated = engine.decorateStream(stream);

            if (!decorated || typeof decorated.title !== "string")
                return stream;

            return {
                ...stream,
                title: decorated.title
            };

        } catch(error) {

            return stream;

        }

    });
}

module.exports={decorateProviderResults};
function normalizeProviderStream(stream,provider){

    if(!stream || typeof stream!=="object")
        return stream;

    const result={...stream};

    const title=String(stream.title||"");
    const parts=title.split("\u00B7").map(x=>x.trim());

    if(provider==="SeriesMetro" || provider==="HackStore"){

        if(parts.length===3){

            if(!result.quality)
                result.quality=parts[0];

            if(!result.server)
                result.server=parts[2];

            if(provider==="SeriesMetro" && !result.language)
                result.language=parts[1];

            if(provider==="HackStore" && !result.language)
                result.language="Idioma desconocido";

            result.title=stream.name||provider;
        }

    }else if(provider==="LA.Movie"){

        if(parts.length===2){

            if(!result.quality)
                result.quality=parts[0];

            if(!result.server)
                result.server=parts[1];

            result.title=stream.name||provider;
        }

        if(!result.language)
            result.language="Idioma desconocido";
    }

    return result;
}

module.exports={normalizeProviderStream};
function processResults(streams,provider){

    if(!Array.isArray(streams))
        return streams;

    return streams.map(stream=>{

        if(!stream || typeof stream!=="object")
            return stream;

        try{

            const normalized=normalizeProviderStream(stream,provider); if (/^(unknown|desconocido|n\/a|auto|undefined|null)?$/i.test(String(normalized.quality||"").trim())) { normalized.quality=""; }

            const decorated=decorateProviderResults(
                [normalized],
                StreamNuvioBadges
            )[0];

            if(!decorated || typeof decorated.title!=="string")
                return stream;

            return {
                ...stream,
                title:decorated.title
            };

        }catch(error){

            return stream;

        }

    });
}

return {processResults};
})();
if(typeof module!=="undefined" && module.exports){module.exports=StreamNuvioProviders;}

    return StreamNuvioProviders;

})();
/* __FETCH_RETRY__ */
(function () {
  var g = (typeof globalThis !== 'undefined') ? globalThis
    : (typeof self !== 'undefined') ? self
    : (typeof global !== 'undefined') ? global
    : (typeof window !== 'undefined') ? window
    : null;
  if (!g || typeof g.fetch !== 'function' || g.fetch.__RETRY_WRAPPED__) return;
  var _f = g.fetch;
  function _timeoutSignal(ms) {
    try {
      if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') return AbortSignal.timeout(ms);
    } catch (e) {}
    try {
      if (typeof AbortController === 'function' && typeof setTimeout === 'function') {
        var c = new AbortController();
        var t = setTimeout(function () { try { c.abort(); } catch (e) {} }, ms);
        return c.signal;
      }
    } catch (e) {}
    return undefined;
  }
  function _retryFetch(url, options) {
    if (options && typeof options === 'object' && !options.signal) {
      var t = (typeof options.timeout === 'number') ? options.timeout : 15000;
      if (t > 0) { options = Object.assign({}, options, { signal: _timeoutSignal(t) }); delete options.timeout; }
    }
    return new Promise(function (resolve, reject) {
      var attempt = 0, retries = 2, base = 400, max = 3200;
      function go() {
        _f(url, options).then(function (res) {
          if (res && (res.status === 429 || res.status === 408 || (res.status >= 500 && res.status < 600)) && attempt < retries) {
            attempt++;
            setTimeout(go, Math.min(max, base * Math.pow(2, attempt - 1)) + Math.floor(Math.random() * 150));
          } else { resolve(res); }
        }).catch(function (err) {
          if (err && err.name === "AbortError") { reject(err); return; }
          if (attempt < retries) { attempt++; setTimeout(go, Math.min(max, base * Math.pow(2, attempt - 1)) + Math.floor(Math.random() * 150)); }
          else { reject(err); }
        });
      }
      go();
    });
  }
  _retryFetch.__RETRY_WRAPPED__ = true;
  try { g.fetch = _retryFetch; } catch (e) {}
})();
var $ = Object.defineProperty, _ = Object.defineProperties, F = Object.getOwnPropertyDescriptor, P = Object.getOwnPropertyDescriptors, C = Object.getOwnPropertyNames, A = Object.getOwnPropertySymbols;
var R = Object.prototype.hasOwnProperty, N = Object.prototype.propertyIsEnumerable;
var U = (n, t, e) => t in n ? $(n, t, { enumerable: true, configurable: true, writable: true, value: e }) : n[t] = e, m = (n, t) => {
  for (var e in t || (t = {}))
    R.call(t, e) && U(n, e, t[e]);
  if (A)
    for (var e of A(t))
      N.call(t, e) && U(n, e, t[e]);
  return n;
}, x = (n, t) => _(n, P(t));
var W = (n, t) => {
  for (var e in t)
    $(n, e, { get: t[e], enumerable: true });
}, D = (n, t, e, r) => {
  if (t && typeof t == "object" || typeof t == "function")
    for (let o of C(t))
      !R.call(n, o) && o !== e && $(n, o, { get: () => t[o], enumerable: !(r = F(t, o)) || r.enumerable });
  return n;
};
var q = (n) => D($({}, "__esModule", { value: true }), n);
var p = (n, t, e) => new Promise((r, o) => {
  var a = (i) => {
    try {
      c(e.next(i));
    } catch (u) {
      o(u);
    }
  }, s = (i) => {
    try {
      c(e.throw(i));
    } catch (u) {
      o(u);
    }
  }, c = (i) => i.done ? r(i.value) : Promise.resolve(i.value).then(a, s);
  c((e = e.apply(n, t)).next());
});
var V = {};
W(V, { getStreams: () => J });
module.exports = q(V);
var z = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36";
function K(n, t) {
  return n >= 3840 || t >= 2160 ? "4K" : n >= 1920 || t >= 1080 ? "1080p" : n >= 1280 || t >= 720 ? "720p" : n >= 854 || t >= 480 ? "480p" : "360p";
}
function k(e) {
  return p(this, arguments, function* (n, t = {}) {
    try {
      let o = yield (yield fetch(n, { headers: m({ "User-Agent": z }, t), redirect: "follow" })).text();
      if (!o.includes("#EXT-X-STREAM-INF")) {
        let c = n.match(/[_-](\d{3,4})p/);
        return c ? `${c[1]}p` : "Unknown";
      }
      let a = 0, s = 0;
      for (let c of o.split(`
`)) {
        let i = c.match(/RESOLUTION=(\d+)x(\d+)/);
        if (i) {
          let u = parseInt(i[2]);
          u > s && (s = u, a = parseInt(i[1]));
        }
      }
      return s > 0 ? K(a, s) : "Unknown";
    } catch (r) {
      return "Unknown";
    }
  });
}
var M = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
function O(n) {
  let t = n.match(/eval\(function\(p,a,c,k,e,d\)\{.*?\}\('([\s\S]*?)',(\d+),(\d+),'([\s\S]*?)'\.split\('\|'\)\)\)/);
  if (!t)
    return null;
  let [, e, r, o, a] = t;
  for (r = parseInt(r), o = parseInt(o), a = a.split("|"); o--; )
    a[o] && (e = e.replace(new RegExp("\\b" + o.toString(r) + "\\b", "g"), a[o]));
  return e;
}
function L(n) {
  return p(this, null, function* () {
    var t;
    try {
      let r = yield (yield fetch(n, { headers: { "User-Agent": M, Referer: "https://www3.seriesmetro.net/" }, redirect: "follow" })).text(), o = O(r);
      if (!o)
        return null;
      let a = (t = o.match(/file:"(https?:\/\/[^"]+\.m3u8[^"]*)"/)) == null ? void 0 : t[1];
      if (!a)
        return null;
      let s = yield k(a, { Referer: "https://fastream.to/", "User-Agent": M });
      return { url: a, quality: s, headers: { "User-Agent": M, Referer: "https://fastream.to/" } };
    } catch (e) {
      return console.error("[Fastream] Error:", e), null;
    }
  });
}
var B = "439c478a771f35c05022f9feabcca01c", v = "https://www3.seriesmetro.net", G = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36", E = { "User-Agent": G, Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8", "Accept-Language": "es-MX,es;q=0.9", Connection: "keep-alive", "Upgrade-Insecure-Requests": "1" }, I = ["latino", "lat", "castellano", "espa\xF1ol", "esp", "vose", "sub", "subtitulado"], H = { latino: "Latino", lat: "Latino", castellano: "Espa\xF1ol", espa\u00F1ol: "Espa\xF1ol", esp: "Espa\xF1ol", vose: "Subtitulado", sub: "Subtitulado", subtitulado: "Subtitulado" };
function b(n) {
  return n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, "y").replace(/[^a-z0-9\s-]/g, " ").replace(/\s+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
}
function Q(n, t) {
  return p(this, null, function* () {
    let [e, r, o] = yield Promise.all(["es-ES", "es-MX", "en-US"].map((l) => fetch(`https://api.themoviedb.org/3/${t}/${n}?api_key=${B}&language=${l}`).then((d) => d.json()).catch(() => null))), a = e ? t === "movie" ? e.title : e.name : null, s = r && !/[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF]/.test(t === "movie" ? r.title : r.name) ? r : o;
    if (!s)
      return null;
    let c = t === "movie" ? s.title : s.name, i = t === "movie" ? s.original_title : s.original_name;
    return console.log(`[SeriesMetro] TMDB (${s === r ? "Latino" : "Ingl\xE9s"}): "${c}"`), { title: c, originalTitle: i, titleEs: a };
  });
}
function X(n, t) {
  return p(this, null, function* () {
    let { title: e, originalTitle: r, titleEs: o } = n, a = t === "movie" ? "pelicula" : "serie", s = [];
    e && s.push(b(e)), r && r !== e && s.push(b(r)), o && o !== e && s.push(b(o));
    try {
      return yield Promise.any(s.map((c) => p(this, null, function* () {
        let i = `${v}/${a}/${c}/`, u = yield fetch(i, { headers: E }).then((l) => l.text());
        if (!u.includes("trembed=") && !u.includes("data-post="))
          throw new Error("not found");
        return console.log(`[SeriesMetro] \u2713 Encontrado: /${a}/${c}/`), { url: i, html: u };
      })));
    } catch (c) {
      return console.log("[SeriesMetro] No encontrado por slug"), null;
    }
  });
}
function Y(n, t, e, r) {
  return p(this, null, function* () {
    var a;
    let o = (a = t.match(/data-post="(\d+)"/)) == null ? void 0 : a[1];
    if (!o)
      return console.log("[SeriesMetro] No se encontr\xF3 data-post"), null;
    try {
      let s = new URLSearchParams({ action: "action_select_season", post: o, season: String(e) }), l = [...(yield (yield fetch(`${v}/wp-admin/admin-ajax.php`, { method: "POST", headers: x(m({}, E), { "Content-Type": "application/x-www-form-urlencoded", Referer: n }), body: s.toString() })).text()).matchAll(/href="([^"]+\/capitulo\/[^"]+)"/g)].map((d) => d[1]).find((d) => {
        let f = d.match(/temporada-(\d+)-capitulo-(\d+)/i);
        return f && parseInt(f[1]) === e && parseInt(f[2]) === r;
      });
      return l ? (console.log(`[SeriesMetro] \u2713 Episodio S${e}E${r} encontrado: ${l}`), l) : (console.log(`[SeriesMetro] Episodio S${e}E${r} no encontrado`), null);
    } catch (s) {
      return console.log(`[SeriesMetro] Error getEpisodeUrl: ${s.message}`), null;
    }
  });
}
function j(n, t) {
  return p(this, null, function* () {
    var u;
    let e = yield fetch(n, { headers: x(m({}, E), { Referer: t }) }).then((l) => l.text()), r = [...e.matchAll(/href="#options-(\d+)"[^>]*>[\s\S]*?<span class="server">([\s\S]*?)<\/span>/g)], o = [...e.matchAll(/\?trembed=(\d+)(?:&#038;|&)trid=(\d+)(?:&#038;|&)trtype=(\d+)/g)];
    if (o.length === 0 || r.length === 0)
      return [];
    let a = o[0][2], s = o[0][3], c = r.sort(([, , l], [, , d]) => {
      let f = l.replace(/<[^>]+>/g, "").split("-").pop().trim().toLowerCase(), S = d.replace(/<[^>]+>/g, "").split("-").pop().trim().toLowerCase(), h = I.indexOf(f), g = I.indexOf(S);
      return (h === -1 ? 99 : h) - (g === -1 ? 99 : g);
    }), i = [];
    for (let [, l, d] of c) {
      let S = d.replace(/<[^>]+>/g, "").trim().split("-").pop().trim().toLowerCase(), h = H[S] || S;
      try {
        let y = (u = (yield fetch(`${v}/?trembed=${l}&trid=${a}&trtype=${s}`, { headers: x(m({}, E), { Referer: n }) }).then((T) => T.text())).match(/<iframe[^>]*src="(https?:\/\/fastream\.to\/[^"]+)"/i)) == null ? void 0 : u[1];
        if (!y)
          continue;
        let w = yield L(y);
        if (!w)
          continue;
        if (i.push({ name: "SeriesMetro", title: `${w.quality} \xB7 ${h} \xB7 Fastream`, url: w.url, quality: w.quality, headers: w.headers }), h === "Latino")
          return console.log("[SeriesMetro] Latino encontrado, retornando"), i;
      } catch (g) {
        console.log(`[SeriesMetro] Error embed ${l}: ${g.message}`);
      }
    }
    return i;
  });
}
function J(n, t, e, r) {
  return p(this, null, function* () {
    if (!n || !t)
      return [];
    let o = Date.now();
    console.log(`[SeriesMetro] Buscando: TMDB ${n} (${t})${e ? ` S${e}E${r}` : ""}`);
    try {
      let a = yield Q(n, t);
      if (!a)
        return [];
      let s = yield X(a, t);
      if (!s)
        return [];
      let c = s.url;
      if (t === "tv" && e && r) {
        let l = yield Y(s.url, s.html, e, r);
        if (!l)
          return console.log(`[SeriesMetro] Episodio S${e}E${r} no encontrado`), [];
        console.log(`[SeriesMetro] Episodio: ${l}`), c = l;
      }
      let i = yield j(c, c), u = ((Date.now() - o) / 1e3).toFixed(2);
      return console.log(`[SeriesMetro] \u2713 ${i.length} streams en ${u}s`), StreamNuvioDirect.processResults(i,"SeriesMetro");
    } catch (a) {
      return console.log(`[SeriesMetro] Error: ${a.message}`), [];
    }
  });
}
/* Nuvio cannot play embed pages or isEmbed entries — return media URLs only. */
(function () {
  if (typeof module === 'undefined' || !module.exports) return;
  var _nuvioOrig = module.exports.getStreams;
  if (typeof _nuvioOrig !== 'function' || _nuvioOrig.__DIRECT_ONLY__) return;
  var EMBED_HOST = /(voe\.sx|voe\.|streamwish|strwish|hlswish|awish|wishfast|embedwish|hanerix|filemoon|moonembed|bysesukior|bysesukop|vidhide|minochinos|dintezuvio|morencius|movearnpre|luluvdo|uqload|doodstream|dood\.|ds2play|mixdrop|streamtape|waaw|goodstream|vimeos|fastream|mp4upload|ok\.ru|okcdn|odnoklassniki|embed69|dramiyos|premilkyway|vidmoly|supervideo|streamlare|vibuxer|hglink|dhcplay|filelions|vidnest|dropcdn|barmonrey|rpmvid|vidsrc|playmogo|embedseek|tplayer|vidsonic|vidsuper|primeload|fkplayer|embedshortener|paulinito|zilla-networks|acek-cdn|cloudwindow-route|mega\.nz|mega\.co\.nz)/i;
  var DIRECT_EXT = /\.(m3u8|mp4|ts|mkv|webm|m4v|mov)(\?|#|$)/i;
  var MEDIA_PATH = /(\/m3u8\/|\/hls\/|\/hls2\/|master\.m3u8|playlist\.m3u8|video\.m3u8|\.urlset\/|\/manifest)/i;
  var isPlayable = function (s) {
    if (!s || s.isEmbed === true) return false;
    var u = String(s.url || '');
    if (!/^https?:\/\//i.test(u)) return false;      // no magnet:, no local paths
    if (DIRECT_EXT.test(u) || MEDIA_PATH.test(u)) return true;
    return !EMBED_HOST.test(u);
  };
  // Some CDNs reject a Referer while accepting the bare URL (vimeos family);
  // mp4upload wants its own direct URL as Referer.
  var fixHeaders = function (s) {
    if (!s || !s.url) return s;
    var u = String(s.url).toLowerCase();
    if (/vimeos\.|vms\.sh/.test(u)) {
      var h = {};
      for (var k in (s.headers || {})) {
        if (!/^(referer|origin)$/i.test(k)) h[k] = s.headers[k];
      }
      s.headers = h;
    } else if (/mp4upload\.com/.test(u)) {
      s.headers = Object.assign({}, s.headers || {}, { Referer: s.url });
    }
    return s;
  };
  var wrapped = function () {
    var args = arguments, self = this;
    return Promise.resolve(_nuvioOrig.apply(self, args)).then(function (r) {
      if (!Array.isArray(r)) return r;
      return r.map(fixHeaders).filter(isPlayable);
    });
  };
  wrapped.__DIRECT_ONLY__ = true;
  module.exports.getStreams = wrapped;
})();

