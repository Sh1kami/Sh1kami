// Explicit artist/label URLs; no searches, audio extraction, media downloads
// or hidden streams. Only Bandcamp tracks with published streaming=1,
// full-duration metadata and an official embed URL are eligible inline.
export function bandcampTrackId(value){
  return typeof value==='string'&&/^[1-9][0-9]{0,9}$/.test(value)?value:null;
}
export function bandcampPlayerUrl(id){
  const safe=bandcampTrackId(id);
  return safe?'https://bandcamp.com/EmbeddedPlayer/v=2/track='+safe+'/size=large/tracklist=false/artwork=small/':null;
}
export function musicSource(track){
  if(typeof track.href!=='string')return null;
  let url;
  try{url=new URL(track.href);}catch{return null;}
  if(url.protocol!=='https:'||url.username||url.password||url.port||url.hash)return null;
  const bandcamp=/^[a-z0-9-]+\.bandcamp\.com$/.test(url.hostname)&&/^\/track\/[a-z0-9-]+$/.test(url.pathname)&&!url.search;
  const label=url.hostname==='www.deutschegrammophon.com'&&/^\/en\/artists\/[a-z0-9-]+\/videos\/[a-z0-9-]+$/.test(url.pathname)&&!url.search;
  const youtube=url.hostname==='music.youtube.com'&&url.pathname==='/watch'&&/^[A-Za-z0-9_-]{11}$/.test(url.searchParams.get('v')||'')&&[...url.searchParams.keys()].length===1;
  if(!bandcamp&&!label&&!youtube)return null;
  return {href:url.href,bandcampId:bandcamp?bandcampTrackId(track.bandcampId):null};
}
