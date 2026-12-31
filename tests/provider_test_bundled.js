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



function evaluateLanguage(language,isAnime=false){
  const r=classifyLanguage(language);
  let decision='CONSERVAR';
  let reason='Idioma sin confirmar';
  if(isAnime===true){
    decision='CONSERVAR';
    reason='Excepcion anime';
  }else if(r.labels.some(x=>['Japanese','Subtitulado'].includes(x))){
    // Anime: japones/subtitulado es valido aunque el llamador no marque
    // isAnime (p. ej. henaojara); antes caia en DESCARTAR por no ser latino.
    decision='CONSERVAR';
    reason='Anime probable: japones/subtitulado';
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

async function getStreams(isAnime=false){
    const sources=[
        {id:1,quality:'1080p',language:'Latino'},
        {id:2,quality:'720p',language:''},
        {id:3,quality:'1080p',language:'Castellano'},
        {id:4,quality:'1080p',language:'English'},
        {id:5,quality:'1080p',language:'Dual Audio'},
        {id:6,quality:'720p',language:'VOSE'},
        {id:7,quality:'1080p',language:'Japanese'},
        {id:8,quality:'1080p',language:'es-419'}
    ];
    return sources.map(s=>({...s,...evaluateLanguage(s.language,isAnime)})).filter(s=>s.decision==='CONSERVAR');
}

module.exports={getStreams};
