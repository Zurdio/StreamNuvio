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

            const normalized=normalizeProviderStream(stream,provider);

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
var y = Object.defineProperty;
var D = Object.getOwnPropertyDescriptor;
var P = Object.getOwnPropertyNames, N = Object.getOwnPropertySymbols;
var O = Object.prototype.hasOwnProperty, F = Object.prototype.propertyIsEnumerable;
var T = (t, e, n) => e in t ? y(t, e, { enumerable: true, configurable: true, writable: true, value: n }) : t[e] = n, $ = (t, e) => {
  for (var n in e || (e = {}))
    O.call(e, n) && T(t, n, e[n]);
  if (N)
    for (var n of N(e))
      F.call(e, n) && T(t, n, e[n]);
  return t;
};
var j = (t, e) => {
  for (var n in e)
    y(t, n, { get: e[n], enumerable: true });
}, B = (t, e, n, o) => {
  if (e && typeof e == "object" || typeof e == "function")
    for (let r of P(e))
      !O.call(t, r) && r !== n && y(t, r, { get: () => e[r], enumerable: !(o = D(e, r)) || o.enumerable });
  return t;
};
var G = (t) => B(y({}, "__esModule", { value: true }), t);
var h = (t, e, n) => new Promise((o, r) => {
  var c = (a) => {
    try {
      l(n.next(a));
    } catch (i) {
      r(i);
    }
  }, s = (a) => {
    try {
      l(n.throw(a));
    } catch (i) {
      r(i);
    }
  }, l = (a) => a.done ? o(a.value) : Promise.resolve(a.value).then(c, s);
  l((n = n.apply(t, e)).next());
});
var we = {};
j(we, { getStreams: () => me });
module.exports = G(we);
var K = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36";
function X(t, e) {
  return t >= 3840 || e >= 2160 ? "4K" : t >= 1920 || e >= 1080 ? "1080p" : t >= 1280 || e >= 720 ? "720p" : t >= 854 || e >= 480 ? "480p" : "360p";
}
function g(n) {
  return h(this, arguments, function* (t, e = {}) {
    try {
      let r = yield (yield fetch(t, { headers: $({ "User-Agent": K }, e), redirect: "follow" })).text();
      if (!r.includes("#EXT-X-STREAM-INF")) {
        let a = t.match(/[_-](\d{3,4})p/);
        return a ? `${a[1]}p` : "1080p";
      }
      let c = 0, s = 0, l = r.split(`
`);
      for (let a of l) {
        let i = a.match(/RESOLUTION=(\d+)x(\d+)/);
        if (i) {
          let u = parseInt(i[1]), f = parseInt(i[2]);
          f > s && (s = f, c = u);
        }
      }
      return s > 0 ? X(c, s) : "1080p";
    } catch (o) {
      return "1080p";
    }
  });
}
var U = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36";
function _(t) {
  return h(this, null, function* () {
    try {
      console.log(`[GoodStream] Resolviendo: ${t}`);
      let e = yield fetch(t, { headers: { "User-Agent": U, Referer: "https://goodstream.one", Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8" }, redirect: "follow" });
      if (!e.ok)
        throw new Error(`HTTP ${e.status}`);
      let o = (yield e.text()).match(/file:\s*"([^"]+)"/);
      if (!o)
        return console.log('[GoodStream] No se encontr\xF3 patr\xF3n file:"..."'), null;
      let r = o[1], c = { Referer: t, Origin: "https://goodstream.one", "User-Agent": U }, s = yield g(r, c);
      return console.log(`[GoodStream] URL encontrada (${s}): ${r.substring(0, 80)}...`), { url: r, quality: s, headers: c };
    } catch (e) {
      return console.log(`[GoodStream] Error: ${e.message}`), null;
    }
  });
}
var Q = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36";
function k(t) {
  try {
    return typeof atob != "undefined" ? atob(t) : Buffer.from(t, "base64").toString("utf8");
  } catch (e) {
    return null;
  }
}
function J(t, e) {
  try {
    let o = e.replace(/^\[|\]$/g, "").split("','").map((i) => i.replace(/^'+|'+$/g, "")).map((i) => i.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), r = "";
    for (let i of t) {
      let u = i.charCodeAt(0);
      u > 64 && u < 91 ? u = (u - 52) % 26 + 65 : u > 96 && u < 123 && (u = (u - 84) % 26 + 97), r += String.fromCharCode(u);
    }
    for (let i of o)
      r = r.replace(new RegExp(i, "g"), "_");
    r = r.split("_").join("");
    let c = k(r);
    if (!c)
      return null;
    let s = "";
    for (let i = 0; i < c.length; i++)
      s += String.fromCharCode((c.charCodeAt(i) - 3 + 256) % 256);
    let l = s.split("").reverse().join(""), a = k(l);
    return a ? JSON.parse(a) : null;
  } catch (n) {
    return console.log("[VOE] voeDecode error:", n.message), null;
  }
}
function S(n) {
  return h(this, arguments, function* (t, e = {}) {
    return yield fetch(t, { method: "GET", headers: $({ "User-Agent": Q, Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8" }, e), redirect: "follow" });
  });
}
function H(t) {
  return h(this, null, function* () {
    try {
      console.log(`[VOE] Resolviendo: ${t}`);
      let e = yield S(t, { Referer: t });
      if (!e.ok)
        throw new Error(`HTTP ${e.status}`);
      let n = yield e.text();
      if (/permanentToken/i.test(n)) {
        let a = n.match(/window\.location\.href\s*=\s*'([^']+)'/i);
        if (a) {
          console.log(`[VOE] Permanent token redirect -> ${a[1]}`);
          let i = yield S(a[1], { Referer: t });
          i.ok && (n = yield i.text());
        }
      }
      let o = n.match(/json">\s*\[\s*['"]([^'"]+)['"]\s*\]\s*<\/script>\s*<script[^>]*src=['"]([^'"]+)['"]/i);
      if (o) {
        let a = o[1], i = o[2].startsWith("http") ? o[2] : new URL(o[2], t).href;
        console.log(`[VOE] Found encoded array + loader: ${i}`);
        let u = yield S(i, { Referer: t }), f = u.ok ? yield u.text() : "", p = f.match(/(\[(?:'[^']{1,10}'[\s,]*){4,12}\])/i) || f.match(/(\[(?:"[^"]{1,10}"[,\s]*){4,12}\])/i);
        if (p) {
          let d = J(a, p[1]);
          if (d && (d.source || d.direct_access_url)) {
            let m = d.source || d.direct_access_url, w = yield g(m, { Referer: t });
            return console.log(`[VOE] URL encontrada: ${m.substring(0, 80)}...`), { url: m, quality: w, headers: { Referer: t } };
          }
        }
      }
      let r = /(?:mp4|hls)'\s*:\s*'([^']+)'/gi, c = /(?:mp4|hls)"\s*:\s*"([^"]+)"/gi, s = [], l;
      for (; (l = r.exec(n)) !== null; )
        s.push(l);
      for (; (l = c.exec(n)) !== null; )
        s.push(l);
      for (let a of s) {
        let i = a[1];
        if (!i)
          continue;
        let u = i;
        if (u.startsWith("aHR0"))
          try {
            u = atob(u);
          } catch (f) {
          }
        return console.log(`[VOE] URL encontrada (fallback): ${u.substring(0, 80)}...`), { url: u, quality: yield g(u, { Referer: t }), headers: { Referer: t } };
      }
      return console.log("[VOE] No se encontr\xF3 URL"), null;
    } catch (e) {
      return console.log(`[VOE] Error: ${e.message}`), null;
    }
  });
}
var v = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36";
function Y(t, e, n) {
  let o = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ", r = (c) => {
    let s = 0;
    for (let l = 0; l < c.length; l++) {
      let a = o.indexOf(c[l]);
      if (a === -1)
        return NaN;
      s = s * e + a;
    }
    return s;
  };
  return t.replace(/\b([0-9a-zA-Z]+)\b/g, (c) => {
    let s = r(c);
    return isNaN(s) || s >= n.length ? c : n[s] && n[s] !== "" ? n[s] : c;
  });
}
function Z(t, e) {
  let n = t.match(/\{[^{}]*"hls[234]"\s*:\s*"([^"]+)"[^{}]*\}/);
  if (n)
    try {
      let r = n[0].replace(/(\w+)\s*:/g, '"$1":'), c = JSON.parse(r), s = c.hls4 || c.hls3 || c.hls2;
      if (s)
        return s.startsWith("/") ? e + s : s;
    } catch (r) {
      let c = n[0].match(/"hls[234]"\s*:\s*"([^"]+\.m3u8[^"]*)"/);
      if (c) {
        let s = c[1];
        return s.startsWith("/") ? e + s : s;
      }
    }
  let o = t.match(/["']([^"']{30,}\.m3u8[^"']*)['"]/i);
  if (o) {
    let r = o[1];
    return r.startsWith("/") ? e + r : r;
  }
  return null;
}
var ee = { "hglink.to": "vibuxer.com" };
function x(t) {
  return h(this, null, function* () {
    var e;
    try {
      let n = t;
      for (let [i, u] of Object.entries(ee))
        if (n.includes(i)) {
          n = n.replace(i, u);
          break;
        }
      let o = ((e = n.match(/^(https?:\/\/[^/]+)/)) == null ? void 0 : e[1]) || "https://hlswish.com";
      console.log(`[HLSWish] Resolviendo: ${t}`), n !== t && console.log(`[HLSWish] \u2192 Mapped to: ${n}`);
      let r = yield fetch(n, { headers: { "User-Agent": v, Referer: "https://embed69.org/", Origin: "https://embed69.org", Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8", "Accept-Language": "es-MX,es;q=0.9" }, redirect: "follow" });
      if (!r.ok)
        throw new Error(`HTTP ${r.status}`);
      let c = yield r.text(), s = c.match(/file\s*:\s*["']([^"']+)["']/i);
      if (s) {
        let i = s[1];
        if (i.startsWith("/") && (i = o + i), i.includes("vibuxer.com/stream/")) {
          console.log(`[HLSWish] Siguiendo redirect: ${i.substring(0, 80)}...`);
          try {
            let f = (yield fetch(i, { headers: { "User-Agent": v, Referer: o + "/" }, redirect: "follow" })).url;
            f && f.includes(".m3u8") && (i = f);
          } catch (u) {
          }
        }
        return console.log(`[HLSWish] URL encontrada: ${i.substring(0, 80)}...`), { url: i, quality: "1080p", headers: { "User-Agent": v, Referer: o + "/" } };
      }
      let l = c.match(/eval\(function\(p,a,c,k,e,[a-z]\)\{[^}]+\}\s*\('([\s\S]+?)',\s*(\d+),\s*(\d+),\s*'([\s\S]+?)'\.split\('\|'\)/);
      if (l) {
        let i = Y(l[1], parseInt(l[2]), l[4].split("|")), u = Z(i, o);
        if (u)
          return console.log(`[HLSWish] URL encontrada: ${u.substring(0, 80)}...`), { url: u, quality: "1080p", headers: { "User-Agent": v, Referer: o + "/" } };
      }
      let a = c.match(/https?:\/\/[^"'\s\\]+\.m3u8[^"'\s\\]*/i);
      return a ? (console.log(`[HLSWish] URL encontrada: ${a[0].substring(0, 80)}...`), { url: a[0], quality: "1080p", headers: { "User-Agent": v, Referer: o + "/" } }) : (console.log("[HLSWish] No se encontr\xF3 URL"), null);
    } catch (n) {
      return console.log(`[HLSWish] Error: ${n.message}`), null;
    }
  });
}
var q = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36";
function I(t) {
  return h(this, null, function* () {
    try {
      console.log(`[Vimeos] Resolviendo: ${t}`);
      let e = yield fetch(t, { headers: { "User-Agent": q, Referer: "https://vimeos.net/", Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8" }, redirect: "follow" });
      if (!e.ok)
        throw new Error(`HTTP ${e.status}`);
      let o = (yield e.text()).match(/eval\(function\(p,a,c,k,e,[dr]\)\{[\s\S]+?\}\('([\s\S]+?)',(\d+),(\d+),'([\s\S]+?)'\.split\('\|'\)/);
      if (o) {
        let r = o[1], c = parseInt(o[2]), s = o[4].split("|"), l = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ", a = (f) => {
          let p = 0;
          for (let d = 0; d < f.length; d++)
            p = p * c + l.indexOf(f[d]);
          return p;
        }, u = r.replace(/\b(\w+)\b/g, (f) => {
          let p = a(f);
          return s[p] && s[p] !== "" ? s[p] : f;
        }).match(/["']([^"']+\.m3u8[^"']*)['"]/i);
        if (u) {
          let f = u[1], p = { "User-Agent": q, Referer: "https://vimeos.net/" }, d = yield g(f, p);
          return console.log(`[Vimeos] URL encontrada: ${f.substring(0, 80)}...`), { url: f, quality: d, headers: p };
        }
      }
      return console.log("[Vimeos] No se encontr\xF3 URL"), null;
    } catch (e) {
      return console.log(`[Vimeos] Error: ${e.message}`), null;
    }
  });
}
var te = "439c478a771f35c05022f9feabcca01c", R = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36", E = { "User-Agent": R, Accept: "application/json" }, M = "https://lamovie.org", ne = ["JP", "CN", "KR"], oe = 16, re = { "goodstream.one": _, "hlswish.com": x, "streamwish.com": x, "streamwish.to": x, "strwish.com": x, "voe.sx": H, "vimeos.net": I }, se = [];
function A(n) {
  return h(this, arguments, function* (t, e = {}) {
    let o = yield fetch(t, { headers: $({ "User-Agent": R }, e.headers), redirect: "follow" });
    if (!o.ok)
      throw new Error(`HTTP ${o.status}`);
    return (o.headers.get("content-type") || "").includes("json") ? o.json() : o.text();
  });
}
var ie = (t) => {
  let e = t.toString().toLowerCase(), n = e.match(/(\d+)/);
  return n ? `${n[1]}p` : e.includes("4k") || e.includes("uhd") ? "2160p" : e.includes("full") || e.includes("fhd") ? "1080p" : e.includes("hd") ? "720p" : "SD";
}, ce = (t) => t.includes("goodstream") ? "GoodStream" : t.includes("hlswish") || t.includes("streamwish") ? "StreamWish" : t.includes("voe.sx") ? "VOE" : t.includes("filemoon") ? "Filemoon" : t.includes("vimeos.net") ? "Vimeos" : "Online", ae = (t) => {
  try {
    if (se.some((e) => t.includes(e)))
      return null;
    for (let [e, n] of Object.entries(re))
      if (t.includes(e))
        return n;
  } catch (e) {
  }
  return null;
};
function C(t, e) {
  let n = t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9\s-]/g, " ").replace(/\s+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
  return e ? `${n}-${e}` : n;
}
function le(t, e, n) {
  return t === "movie" ? ["peliculas"] : (e || []).includes(oe) ? (n || []).some((c) => ne.includes(c)) ? ["animes"] : ["animes", "series"] : ["series"];
}
function ue(t, e) {
  return h(this, null, function* () {
    var o;
    let n = [{ lang: "es-MX", name: "Latino" }, { lang: "en-US", name: "Ingl\xE9s" }];
    for (let { lang: r, name: c } of n)
      try {
        let s = `https://api.themoviedb.org/3/${e}/${t}?api_key=${te}&language=${r}`, l = yield A(s, { headers: E }), a = e === "movie" ? l.title : l.name, i = e === "movie" ? l.original_title : l.original_name;
        if (r === "es-MX" && /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FFF]/.test(a))
          continue;
        return console.log(`[LaMovie] TMDB (${c}): "${a}"${a !== i ? ` | Original: "${i}"` : ""}`), { title: a, originalTitle: i, year: (l.release_date || l.first_air_date || "").substring(0, 4), genres: (l.genres || []).map((u) => u.id), originCountries: l.origin_country || ((o = l.production_countries) == null ? void 0 : o.map((u) => u.iso_3166_1)) || [] };
      } catch (s) {
        console.log(`[LaMovie] Error TMDB ${c}: ${s.message}`);
      }
    return null;
  });
}
var fe = { "User-Agent": R, Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8", "Accept-Language": "es-MX,es;q=0.9", Connection: "keep-alive", "Upgrade-Insecure-Requests": "1" };
function pe(t) {
  let e = t.match(/rel=['"]shortlink['"]\s+href=['"][^'"]*\?p=(\d+)['"]/);
  return e ? e[1] : null;
}
function V(t, e) {
  return h(this, null, function* () {
    let n = `${M}/${t}/${e}/`;
    try {
      let o = yield A(n, { headers: fe, validateStatus: (c) => c === 200 }), r = pe(o);
      return r ? (console.log(`[LaMovie] \u2713 Slug directo: /${t}/${e} \u2192 id:${r}`), { id: r }) : null;
    } catch (o) {
      return null;
    }
  });
}
function he(t, e) {
  return h(this, null, function* () {
    let { title: n, originalTitle: o, year: r, genres: c, originCountries: s } = t, l = le(e, c, s), a = [];
    n && a.push(C(n, r)), o && o !== n && a.push(C(o, r));
    for (let i of a)
      if (l.length === 1) {
        let u = yield V(l[0], i);
        if (u)
          return u;
      } else {
        let f = (yield Promise.allSettled(l.map((p) => V(p, i)))).find((p) => p.status === "fulfilled" && p.value);
        if (f)
          return f.value;
      }
    return null;
  });
}
function de(t, e, n) {
  return h(this, null, function* () {
    var r;
    let o = `${M}/wp-api/v1/single/episodes/list?_id=${t}&season=${e}&page=1&postsPerPage=50`;
    try {
      let c = yield A(o, { headers: E });
      if (!((r = c == null ? void 0 : c.data) != null && r.posts))
        return null;
      let s = c.data.posts.find((l) => l.season_number == e && l.episode_number == n);
      return (s == null ? void 0 : s._id) || null;
    } catch (c) {
      return console.log(`[LaMovie] Error episodios: ${c.message}`), null;
    }
  });
}
function ge(t) {
  return h(this, null, function* () {
    try {
      let e = ae(t.url);
      if (!e)
        return console.log(`[LaMovie] Sin resolver para: ${t.url}`), null;
      let n = yield e(t.url);
      if (!n || !n.url)
        return null;
      let o = ie(t.quality || "1080p"), r = ce(t.url);
      return { name: "LaMovie", title: `${o} \xB7 ${r}`, url: n.url, quality: o, headers: n.headers || {} };
    } catch (e) {
      return console.log(`[LaMovie] Error procesando embed: ${e.message}`), null;
    }
  });
}
function me(t, e, n, o) {
  return h(this, null, function* () {
    var c;
    if (!t || !e)
      return [];
    let r = Date.now();
    console.log(`[LaMovie] Buscando: TMDB ${t} (${e})${n ? ` S${n}E${o}` : ""}`);
    try {
      let s = yield ue(t, e);
      if (!s)
        return [];
      let l = yield he(s, e);
      if (!l)
        return console.log("[LaMovie] No encontrado por slug"), [];
      let a = l.id;
      if (e === "tv" && n && o) {
        let d = yield de(a, n, o);
        if (!d)
          return console.log(`[LaMovie] Episodio S${n}E${o} no encontrado`), [];
        a = d;
      }
      let i = yield A(`${M}/wp-api/v1/player?postId=${a}&demo=0`, { headers: E });
      if (!((c = i == null ? void 0 : i.data) != null && c.embeds))
        return console.log("[LaMovie] No hay embeds disponibles"), [];
      let u = i.data.embeds.map((d) => ge(d)), f = yield new Promise((d) => {
        let m = [], w = 0, L = u.length, b = () => d(m.filter(Boolean));
        u.forEach((z) => {
          z.then((W) => {
            W && m.push(W), w++, w === L && b();
          }).catch(() => {
            w++, w === L && b();
          });
        });
      }), p = ((Date.now() - r) / 1e3).toFixed(2);
      return console.log(`[LaMovie] \u2713 ${f.length} streams en ${p}s`), StreamNuvioDirect.processResults(f,"LA.Movie");
    } catch (s) {
      return console.log(`[LaMovie] Error: ${s.message}`), [];
    }
  });
}

