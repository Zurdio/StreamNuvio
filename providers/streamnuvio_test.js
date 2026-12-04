async function getStreams(){
const demo="https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8";
let messages=[];
try{
const r=await fetch("https://www.cinecalidad.vg/pelicula/x-men-2/");
messages.push("CATALOGO HTTP: "+r.status);
if(r.ok){
const html=await r.text();
const title=html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
const year=html.match(/\((\d{4})\)/);
messages.push("HTML: "+html.length+" caracteres");
messages.push("TITULO: "+(title?title[1]:"No detectado"));
messages.push("YEAR: "+(year?year[1]:"No detectado"));
}
}catch(e){messages.push("ERROR: "+e.message);}
return messages.map((title,i)=>({url:demo+"?diagnostic="+i,title,server:"Diagnostico Catalogo"}));
}
module.exports={getStreams};