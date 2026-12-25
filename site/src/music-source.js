// Explicit official artist/label links and exact YouTube video IDs.
export function musicSource(track){
  if(typeof track.href!=='string')return null;
  let url;
  try{url=new URL(track.href);}catch{return null;}
  if(url.protocol!=='https:'||url.username||url.password||url.port||url.hash)return null;
  const bandcamp=/^[a-z0-9-]+\.bandcamp\.com$/.test(url.hostname)&&/^\/track\/[a-z0-9-]+$/.test(url.pathname)&&!url.search;
  const label=url.hostname==='www.deutschegrammophon.com'&&/^\/en\/artists\/[a-z0-9-]+\/videos\/[a-z0-9-]+$/.test(url.pathname)&&!url.search;
  const youtube=url.hostname==='music.youtube.com'&&url.pathname==='/watch'&&/^[A-Za-z0-9_-]{11}$/.test(url.searchParams.get('v')||'')&&[...url.searchParams.keys()].length===1;
  if(!bandcamp&&!label&&!youtube)return null;
  return {href:url.href,youtubeId:youtubeVideoId(track.youtubeId)};
}

export function youtubeVideoId(value){
  return typeof value==='string'&&/^[A-Za-z0-9_-]{11}$/.test(value)?value:null;
}
export function youtubeEmbedUrl(id,origin){
  if(!youtubeVideoId(id))return null;
  let url;try{url=new URL(origin);}catch{return null;}
  if(url.origin!==origin||!['https:','http:'].includes(url.protocol))return null;
  const params=new URLSearchParams({enablejsapi:'1',origin,controls:'1',playsinline:'1',rel:'0',autoplay:'0'});
  return 'https://www.youtube.com/embed/'+id+'?'+params;
}
