async function getStreams(id,type,season,episode){
    const base="http://192.168.8.100:8767";
    const url="https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8";
    const streams=[];
    function add(title){
        streams.push({title:title,server:"StreamNuvio Test",quality:"720p",url:url,isEmbed:false});
    }
    try{
        const r=await fetch(base+"/health");
        add("TMDB LAN: "+(r.ok?"ONLINE":"ERROR")+" | HTTP "+r.status);
    }catch(e){
        add("TMDB LAN: OFFLINE | "+String(e.message||e).slice(0,100));
    }
    try{
        const r=await fetch(base+"/info/movie/603");
        if(r.ok){
            const data=await r.json();
            add("METADATOS: OK | "+data.titles.join(" / ")+" | "+data.year);
        }else{
            add("METADATOS: ERROR | HTTP "+r.status);
        }
    }catch(e){
        add("METADATOS: ERROR DE CONEXION");
    }
    return streams;
}
module.exports={getStreams};