// Only an explicitly reviewed public provider ID may become a player. This
// helper never resolves search results, retrieves media, or proxies playback.
export function musicSource(track){
  const videoId=typeof track.youtubeVideoId==='string'&&/^[A-Za-z0-9_-]{11}$/.test(track.youtubeVideoId)
    ?track.youtubeVideoId:null;
  if(videoId)return {videoId,href:'https://www.youtube.com/watch?v='+videoId};
  const query=new URLSearchParams({q:`${track.artist} ${track.title}`});
  return {videoId:null,href:'https://music.youtube.com/search?'+query};
}
export function youtubePlayerUrl(videoId){
  if(typeof videoId!=='string'||!/^[A-Za-z0-9_-]{11}$/.test(videoId))return null;
  return 'https://www.youtube-nocookie.com/embed/'+videoId+'?autoplay=0&controls=1&playsinline=1';
}
