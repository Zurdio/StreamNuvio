const {evaluateLanguage}=require('../core/streamnuvio_core.js');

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