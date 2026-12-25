// Reviewed public Spotify catalog identifiers only. No media retrieval,
// extracted stream URLs, audio assets or private playlist dependencies.
export function spotifyTrackId(value){
  return typeof value==='string'&&/^[A-Za-z0-9]{22}$/.test(value)?value:null;
}
export function musicSource(track){
  const id=spotifyTrackId(track.spotifyId);
  return id?{id,uri:'spotify:track:'+id,href:'https://open.spotify.com/track/'+id}:null;
}
