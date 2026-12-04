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
  if(!labels.length) labels.push('Idioma desconocido');
  return {labels,latinoDeclarado:latino,ambiguo:latino&&subtitled,audioVerificado:false};
}



function evaluateLanguage(language,isAnime=false){
  const r=classifyLanguage(language);
  let decision='CONSERVAR';
  let reason='Idioma sin confirmar';
  if(isAnime===true){
    decision='CONSERVAR';
    reason='Excepcion anime';
  }else if(r.ambiguo){
    reason='Etiqueta ambigua';
  }else if(r.latinoDeclarado){
    decision='CONSERVAR';
    reason='Latino declarado';
  }else if(r.labels.some(x=>['Idioma desconocido','Espanol generico','Dual Audio','Multi Audio'].includes(x))){
    reason='Idiomas sin especificar';
  }else{
    decision='DESCARTAR';
    reason='Sin latino declarado';
  }
  return {...r,decision,reason};
}



async function getStreams(tmdbId,mediaType,season,episode,title,year){
    if(!tmdbId || !['movie','tv'].includes(mediaType)) return [];
    const sources=[
        {language:'Latino',quality:'1080p',url:'https://example.invalid/latino.mp4'},
        {language:'',quality:'720p',url:'https://example.invalid/unknown.mp4'},
        {language:'Castellano',quality:'1080p',url:'https://example.invalid/castellano.mp4'},
        {language:'English',quality:'720p',url:'https://example.invalid/english.mp4'},
        {language:'Dual Audio',quality:'1080p',url:'https://example.invalid/dual.mp4'},
        {language:'VOSE',quality:'720p',url:'https://example.invalid/vose.mp4'}
    ];
    return sources.map(s=>{
        const result=evaluateLanguage(s.language,false);
        return {...s,title:'TEST - '+s.quality+' - '+result.labels.join(' / '),server:'StreamNuvio Test',isEmbed:false,headers:{},decision:result.decision,audioVerificado:false};
    }).filter(s=>s.decision==='CONSERVAR');
}
module.exports={getStreams};