"use strict";


function timeoutSignal(ms) {
    if (typeof AbortSignal !== "undefined" &&
        typeof AbortSignal.timeout === "function") {
        return AbortSignal.timeout(ms);
    }
    return undefined;
}


function decodeHtml(value) {
    return String(value || "").replace(/&(#x[0-9a-f]+|#\d+|amp|quot|apos|lt|gt|nbsp);/gi, (all, entity) => {
        const e = entity.toLowerCase();
        const named = {amp:"&",quot:'"',apos:"'",lt:"<",gt:">",nbsp:" "};
        if (e[0] !== "#") return named[e] ?? all;
        const n = e.startsWith("#x") ? parseInt(e.slice(2),16) : parseInt(e.slice(1),10);
        return Number.isInteger(n) && n >= 0 && n <= 0x10FFFF && !(n >= 0xD800 && n <= 0xDFFF) ? String.fromCodePoint(n) : all;
    });
}

function normalize(value) {
    return decodeHtml(value).normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
}

function evaluateCandidate(result, titles, year) {
    const title = decodeHtml(result.title);
    const normalized = " " + normalize(title) + " ";
    const years = [...new Set([...title.matchAll(/(?<!\d)(?:18|19|20)\d{2}(?!\d)/g)].map(m => m[0]))];
    const matchedTitle = titles.find(t => normalize(t) && normalized.includes(" " + normalize(t) + " "));
    let reason = "COINCIDENCIA TITULO Y ANIO";
    if (!matchedTitle) reason = "TITULO DIFERENTE";
    else if (!years.length) reason = "ANIO NO DETECTADO";
    else if (!years.includes(String(year))) reason = "ANIO DIFERENTE";
    else if (years.length !== 1) reason = "ANIO AMBIGUO";
    return {...result,title,years,accepted:reason === "COINCIDENCIA TITULO Y ANIO",reason};
}

function parseSearchResponse(html){
    const pattern=/<a\b(?=[^>]*data-tsid="video-name")(?=[^>]*href="\/video\/(\d+)[^"]*")[^>]*>([\s\S]*?)<\/a>/gi;
    const results=new Map();

    for(const match of html.matchAll(pattern)){
        const id=match[1];
        const title=match[2].replace(/<[^>]+>/g,"").replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;/g,"'").trim();

        if(title&&!results.has(id)){
            results.set(id,{id,title,pageUrl:"https://ok.ru/video/"+id});
        }
    }

    const markers=(html.match(/data-tsid="video-name"/gi)||[]).length;

    let status="RESPUESTA NO CONCLUYENTE";

    if(results.size>0)status="OK";
    else if(html.length<5000)status="RESPUESTA REDUCIDA";
    else if(markers>0)status="ERROR DE EXTRACCION";

    return {status,characters:html.length,markers,results:[...results.values()]};
}

async function searchPublicVideos(query){
    const url="https://ok.ru/video/search/"+encodeURIComponent(query).replace(/%20/g,"+");
    const response=await fetch(url,{signal:AbortSignal.timeout(30000)});

    if(response.status===429||response.status===403){
        throw new Error("ACCESO LIMITADO HTTP "+response.status+" - RETRY AFTER: "+(response.headers.get("retry-after")||"NO ESPECIFICADO"));
    }

    if(!response.ok)throw new Error("HTTP "+response.status);

    const html=await response.text();
    const parsed=parseSearchResponse(html);

    console.log("HTML:",parsed.characters,"| MARCADORES:",parsed.markers,"| ESTADO:",parsed.status);

    if(parsed.status!=="OK"){
        throw new Error(parsed.status+" - CONSULTA PENDIENTE DE REVISION");
    }

    return parsed.results;
}

function parseMeta(html){
    const meta=new Map();
    for(const tag of html.matchAll(/<meta\b[^>]*>/gi)){
        const attrs={};
        for(const a of tag[0].matchAll(/([\w:-]+)\s*=\s*(["'])([\s\S]*?)\2/g)){
            attrs[a[1].toLowerCase()]=decodeHtml(a[3]);
        }
        const key=attrs.property||attrs.name||attrs.itemprop;
        if(key&&attrs.content!==undefined){
            if(!meta.has(key))meta.set(key,[]);
            meta.get(key).push(attrs.content);
        }
    }
    return meta;
}

async function getVideoMetadata(id){
    if(!/^\d+$/.test(String(id)))throw new Error("ID invalido");
    const response=await fetch("https://ok.ru/video/"+id,{signal:AbortSignal.timeout(30000)});
    if(!response.ok)throw new Error("HTTP "+response.status);
    const html=await response.text();
    const meta=parseMeta(html);
    const get=k=>meta.get(k)?.[0]||null;
    const title=get("og:title");
    if(!title){
        const markers=(html.match(/<meta\b/gi)||[]).length;
        const pageTitle=html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]||"NO DISPONIBLE";
        const status=html.length<5000?"RESPUESTA REDUCIDA":"METADATOS NO DISPONIBLES";
        throw new Error(status+" | ID: "+id+" | HTTP: "+response.status+" | HTML: "+html.length+" | META: "+markers+" | TITULO: "+pageTitle.slice(0,150));
    }
    console.log("METADATOS HTML:",html.length,"| ID:",id,"| ESTADO: OK");
    const description=get("og:description")||"";
    const tags=meta.get("video:tag")||[];
    const text=[title,description,...tags].join(" ");
    const quality=title.match(/\b(?:2160p|1080p|720p|480p|360p|4K|FHD|HD)\b/i)?.[0]||"DESCONOCIDA";
    const language=/\b(?:latino|latinoamericano|es-419|es-mx)\b/i.test(text)?"LATINO DECLARADO":/\b(?:VOSE|subtitulado)\b/i.test(text)?"SUBTITULADO DECLARADO":"DESCONOCIDO";
    const duration=Number(get("video:duration"));
    return {
        id:String(id),
        title,
        description,
        durationSeconds:duration>0?duration:null,
        declaredQuality:quality,
        declaredLanguage:language,
        audioVerified:false,
        tags,
        status:get("ya:ovs:status")||"DESCONOCIDO",
        embedPermission:get("ya:ovs:allow_embed")||"NO ESPECIFICADO",
        officialPlayer:(meta.get("og:video:secure_url")||[]).find(u=>u==="https://ok.ru/videoembed/"+id)||null
    };
}

function evaluateDuration(actual,expected){
    if(!Number.isFinite(actual)||!Number.isFinite(expected)||actual<=0||expected<=0){
        return {status:"NO VERIFICABLE",differenceSeconds:null,differencePercent:null};
    }
    const differenceSeconds=Math.abs(actual-expected);
    const percent=differenceSeconds/expected*100;
    let status;
    if(percent<=5)status="COINCIDENCIA ALTA";
    else if(percent<=15)status="COINCIDENCIA ACEPTABLE";
    else if(percent<=25)status="REVISION NECESARIA";
    else status="DESCARTAR POR DURACION";
    return {status,differenceSeconds,differencePercent:Number(percent.toFixed(2))};
}

async function getTmdbInfo(id, type) {
    if (type !== "movie" || !/^\d+$/.test(String(id))) {
        return null;
    }

    try {
        const response = await fetch(
            "http://10.61.23.135:8767/info/movie/" + id
        );

        if (!response.ok) return null;

        const data = await response.json();

        if (!Array.isArray(data.titles) || !data.titles.length) {
            return null;
        }

        return data;
    } catch {
        return null;
    }
}

function classifyLanguage(value) {
  const t=String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const latino=/\b(latino|latam|es[-_]mx|es[-_]419|esp\s*lat)\b/.test(t);
  const castellano=/\b(castellano|es[-_]es)\b/.test(t);
  const spanish=/\b(espanol|spanish|es)\b/.test(t);
  const subtitled=/\b(subtitulado|subtitulada|subtitles|subbed|vose|sub)\b/.test(t);
  const dual=/\bdual[\s_-]*audio\b/.test(t);
  const multi=/\bmulti[\s_-]*audio\b/.test(t);
  const english=/\b(english|ingles|eng)\b/.test(t);
  const japanese=/\b(japanese|japones|ja|jpn)\b/.test(t);
  const labels=[];
  if(latino) labels.push('Latino');
  if(castellano) labels.push('Castellano');
  if(spanish&&!latino&&!castellano) labels.push('Espanol generico');
  if(subtitled) labels.push('Subtitulado');
  if(dual) labels.push('Dual Audio');
  if(multi) labels.push('Multi Audio');
  if(english) labels.push('English');
  if(japanese) labels.push('Japanese');
  if(/\b(portuguese|portugues|pt[-_](br|pt)|pt)\b/.test(t)) labels.push('Portuguese'); if(/\b(french|frances|fr[-_]fr|fr)\b/.test(t)) labels.push('French'); if(/\b(italian|italiano|it[-_]it|it)\b/.test(t)) labels.push('Italian'); if(/\b(german|aleman|de[-_]de)\b/.test(t)) labels.push('German'); if(/\b(korean|coreano|ko[-_]kr|ko)\b/.test(t)) labels.push('Korean'); if(/\b(chinese|chino|mandarin|cantonese|zh[-_](cn|tw|hk)|zh)\b/.test(t)) labels.push('Chinese'); if(/\b(russian|ruso|ru[-_]ru|ru)\b/.test(t)) labels.push('Russian'); if(/\b(hindi|arabic|arabe|thai|tailandes|turkish|turco|polish|polaco|dutch|neerlandes)\b/.test(t)) labels.push('Otro idioma identificado'); if(/\ben[-_](us|gb|au|ca)\b/.test(t)&&!labels.includes('English')) labels.push('English'); if(!labels.length) labels.push('Idioma desconocido');
  return {labels,latinoDeclarado:latino,ambiguo:latino&&subtitled,audioVerificado:false};
}

function classifyOkruLanguage(value){
    const original=decodeHtml(String(value||""));
    const normalized=original.normalize("NFD").replace(/\p{M}/gu,"").replace(/\blatinoamerican[oa]s?\b/gi,"latino").replace(/\blatin american spanish\b/gi,"latino");
    const result=classifyLanguage(normalized);
    let decision="REVISAR";
    if(result.ambiguo)decision="REVISAR AMBIGUO";
    else if(result.latinoDeclarado)decision="PRIORIZAR LATINO DECLARADO";
    else if(result.labels.some(x=>/desconocido|dual|multi|espa[n\u00f1]ol/i.test(x)))decision="REVISAR";
    else decision="DESCARTAR NO LATINO";
    return {...result,decision,audioVerificado:false};
}

async function resolveOkru(embedUrl) {
  const idm = String(embedUrl || '').match(/(?:videoembed|video|live)\/(\d+)/i);
  const mid = idm ? idm[1] : ((String(embedUrl).match(/[?&](?:mid|id)=(\d+)/i) || [])[1] || '');
  if (!mid) return null;
  const ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
  try {
    const html = await fetch('https://ok.ru/videoembed/' + mid, {
      headers: {
        'User-Agent': ua,
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'es-MX,es;q=0.9,en;q=0.8',
        'Referer': 'https://ok.ru/',
      },
      signal: timeoutSignal(12000),
    }).then(function (r) { return r.text(); }).catch(function () { return ''; });
    if (!html) return null;
    if (/data-movie-id="null"/i.test(html)) return null;
    const clean = function (s) {
      return String(s).replace(/\\u0026/gi, '&').replace(/\\\//g, '/').replace(/&amp;/g, '&').replace(/^\/\//, 'https://');
    };
    let hls = null;
    const opts = html.match(/data-options="([\s\S]*?)"/i);
    if (opts) {
      const decoded = opts[1]
        .replace(/&quot;/g, '"').replace(/&#0?38;/g, '&').replace(/&amp;/g, '&')
        .replace(/\\"/g, '"').replace(/\\\//g, '/').replace(/\\u0026/gi, '&').replace(/\\\\/g, '\\');
      try {
        const data = JSON.parse(decoded);
        const raw = data && data.flashvars && data.flashvars.metadata;
        const meta = typeof raw === 'string' ? JSON.parse(raw) : (raw || {});
        hls = meta.hlsManifestUrl || meta.hlsMasterPlaylistUrl || null;
        const videos = Array.isArray(meta.videos) ? meta.videos : [];
        if (!hls && videos.length) {
          const order = ['full', 'hd', 'sd', 'low', 'lowest'];
          videos.sort(function (a, b) {
            const ai = order.indexOf(String((a && a.name) || '').toLowerCase());
            const bi = order.indexOf(String((b && b.name) || '').toLowerCase());
            return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi);
          });
          const v = videos.find(function (x) { return x && x.url; });
          if (v) {
            const name = String(v.name || '').toLowerCase();
            return {
              url: clean(v.url), server: 'OK.ru',
              quality: name.indexOf('full') >= 0 ? '1080p' : name.indexOf('hd') >= 0 ? '720p' : name.indexOf('sd') >= 0 ? '480p' : '360p',
              headers: { 'User-Agent': ua, 'Referer': 'https://ok.ru/', 'Origin': 'https://ok.ru' },
            };
          }
        }
      } catch (e) {}
    }
    if (!hls) {
      const hm = html.match(/"hlsManifestUrl"\s*:\s*"([^"]+)"/);
      if (hm) hls = hm[1];
    }
    if (!hls) return null;
    let url = clean(hls);
    if (url.indexOf('//') === 0) url = 'https:' + url;
    return { url: url, server: 'OK.ru', quality: '1080p', headers: { 'User-Agent': ua, 'Referer': 'https://ok.ru/', 'Origin': 'https://ok.ru' } };
  } catch (e) { return null; }
}

module.exports = {decodeHtml,normalize,evaluateCandidate,parseSearchResponse,searchPublicVideos,parseMeta,getVideoMetadata,evaluateDuration,getTmdbInfo,classifyLanguage,classifyOkruLanguage,resolveOkru};


function parseHlsQuality(text) {
    const unknown = {
        quality:"Desconocida",
        height:null,
        resolutions:[],
        verified:false
    };

    if(typeof text!=="string" ||
       !text.trimStart().startsWith("#EXTM3U")){
        return unknown;
    }

    const heights = [];

    for(const line of text.split(/\r?\n/)){
        if(!line.startsWith("#EXT-X-STREAM-INF:")){
            continue;
        }

        const match = line.match(
            /(?:[:,])\s*RESOLUTION=(\d+)x(\d+)(?:,|$)/i
        );

        if(!match) continue;

        const width = Number(match[1]);
        const height = Number(match[2]);

        if(width>0 && height>0 &&
           width<=16384 && height<=16384){
            heights.push(height);
        }
    }

    const resolutions = [...new Set(heights)]
        .sort((a,b)=>b-a);

    if(!resolutions.length) return unknown;

    return {
        quality:resolutions[0]+"p",
        height:resolutions[0],
        resolutions,
        verified:true
    };
}

function parseOkruMediaUrl(value) {
    if(typeof value !== "string") return null;
    if(/[\s\\\x00-\x1f\x7f]/.test(value)) return null;

    const match = /^https:\/\/([a-z0-9.-]+)(?::443)?(\/[^?#]*)(?:\?[^#]*)?(?:#.*)?$/i.exec(value);

    if(!match) return null;

    const host = match[1];

    if(!host.includes(".") ||
       host.split(".").some(x=>!x || x.startsWith("-") || x.endsWith("-"))) {
        return null;
    }

    return {
        protocol:"https:",
        username:"",
        password:"",
        pathname:match[2],
        href:value
    };
}

async function detectOkruQuality(stream){
    const unknown = {
        quality:"Desconocida",
        height:null,
        resolutions:[],
        verified:false
    };

    if(!stream || !stream.url) return unknown;

    try {
        const url = parseOkruMediaUrl(stream.url);
        if(!url) return unknown;

        if(url.protocol!=="https:" ||
           url.username || url.password ||
           !/\.m3u8$/i.test(url.pathname)){
            return unknown;
        }

        const response = await fetch(url.href,{
            headers:stream.headers || {},
            signal:timeoutSignal(8000),
            redirect:"error"
        });

        if([401,403,429].includes(response.status)){
            return {...unknown,restricted:true};
        }

        if(!response.ok) return unknown;

        const text = await response.text();

        if(text.length>1048576) return unknown;

        return parseHlsQuality(text);

    }catch{
        return unknown;
    }
}
function buildOkruStream(source, language) {
    if (!source || !source.url) return null;

    let url;

    try {
        url = parseOkruMediaUrl(source.url);
        if(!url) return null;
    } catch {
        return null;
    }

    if (url.protocol !== "https:" ||
        url.username || url.password) {
        return null;
    }

    const format = /\.m3u8$/i.test(url.pathname)
        ? "HLS"
        : /\.mp4$/i.test(url.pathname)
        ? "MP4"
        : null;

    if (!format) return null;

    const label = language.latinoDeclarado &&
        !language.ambiguo
        ? "Latino declarado"
        : "Audio sin verificar";

    return {
        name:"OK.ru",
        server:"OK.ru",
        title:format+" | "+label,
        url:url.href,
        quality:"Desconocida",
        headers:source.headers || {}
    };
}

async function getStreams(id, type, season, episode) {
    if (type !== "movie" ||
        !/^\d+$/.test(String(id))) {
        return [];
    }

    const streams = [];
    const seen = new Set();
    const candidates = new Map();

    try {
        const meta = await getTmdbInfo(id,type);

        if (!meta || !meta.year ||
            !Array.isArray(meta.titles)) {
            return [];
        }

        const titles = [...new Set(meta.titles)]
            .filter(t=>typeof t==="string" && t.trim())
            .slice(0,2);

        for (const title of titles) {
            try {
                const results = await searchPublicVideos(
                    title+" "+meta.year
                );

                for (const result of results) {
                    const match = evaluateCandidate(
                        result,titles,meta.year
                    );

                    if (match.accepted) {
                        candidates.set(String(result.id),match);
                    }
                }

            } catch (error) {
                if (/\b(401|403|429)\b/.test(
                    String(error.message)
                )) {
                    return [];
                }
            }
        }

        const ranked = [...candidates.values()]
            .map(item=>({
                ...item,
                language:classifyOkruLanguage(item.title)
            }))
            .filter(item=>item.language.decision!=="DESCARTAR")
            .sort((a,b)=>
                Number(b.language.latinoDeclarado) -
                Number(a.language.latinoDeclarado)
            )
            .slice(0,5);

        for (const item of ranked) {
            if (streams.length >= 3) break;

            try {
                const metadata = await getVideoMetadata(item.id);

                if (!metadata ||
                    metadata.embedPermission === "false" ||
                    metadata.embedPermission === false ||
                    String(metadata.status).toLowerCase() !== "published") {
                    continue;
                }

                const identity = evaluateCandidate(
                    {id:item.id,title:metadata.title},
                    titles,
                    meta.year
                );

                if (!identity.accepted) continue;

                const language = classifyOkruLanguage(
                    metadata.title
                );

                if (language.decision === "DESCARTAR") {
                    continue;
                }

                const expected = Number(meta.runtime)*60;

                if (expected > 0) {
                    const duration = evaluateDuration(
                        metadata.durationSeconds,
                        expected
                    );

                    if (String(duration.status)
                        .startsWith("DESCARTAR")) {
                        continue;
                    }
                }

                const source = await resolveOkru(
                    "https://ok.ru/videoembed/"+item.id
                );

                const stream = buildOkruStream(
                    source,language
                );

                if (stream && !seen.has(stream.url)) {
                    seen.add(stream.url);

const detectedQuality = await detectOkruQuality(stream);

if(detectedQuality.restricted) break;

stream.quality = detectedQuality.quality;

if(detectedQuality.verified){
    stream.title = detectedQuality.quality+" | "+stream.title;
}

streams.push(stream);

                }

            } catch (error) {
                if (/\b(401|403|429)\b/.test(
                    String(error.message)
                )) {
                    break;
                }
            }
        }

    } catch {
        return [];
    }

    return streams;
}

module.exports.buildOkruStream = buildOkruStream;
module.exports.getStreams = getStreams;

module.exports.parseHlsQuality=parseHlsQuality;
module.exports.detectOkruQuality=detectOkruQuality;
