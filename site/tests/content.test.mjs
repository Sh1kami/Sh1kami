import assert from 'node:assert/strict';
import {test} from 'node:test';
import {navigation,projects,games,tracks} from '../src/content.js';

test('project cards, navigation and private teaser remain source controlled',()=>{
  assert.deepEqual(navigation.map(item=>item.href),['#projects','#interests','#about','#contact']);
  assert.deepEqual(projects.map(item=>item.name),['NEXORA','VEXORA','SakuraFlow']);
  assert.equal(new Set(projects.map(item=>item.key)).size,projects.length);
  for(const item of projects.filter(project=>!project.teaser)){
    assert.ok(item.tags.length>0);
    assert.match(item.primary.href,/^https:\/\//);
    assert.match(item.code.href,/^https:\/\/github\.com\/Sh1kami\//);
  }
  assert.deepEqual(projects.find(item=>item.teaser),{
    name:'SakuraFlow',key:'sakuraflow',teaser:true,kicker:'ПОКА БЕЗ ПОДРОБНОСТЕЙ',description:'Но об этом мы поговорим позже…',
  });
});
test('exact six titles, three authorized full-duration Bandcamp embed IDs and official link fallbacks',()=>{
  assert.deepEqual(games.map(game=>game.name),['Minecraft','GTA V / Majestic RP','Warframe']);
  assert.deepEqual(tracks.map(track=>[track.title,track.artist,track.bandcampId??null]),[
    ['Catharsis','Aether','1965588240'],['Closer','Nuages','461284719'],
    ['Heptapod B','Jóhann Jóhannsson','3268007704'],['Path 5 (delta)','Grace Davidson & Max Richter',null],
    ['Life Letters','Never Get Used To People',null],['Song / Echo','Grace Davidson & Max Richter',null]
  ]);
  assert.ok(tracks.every(track=>Object.keys(track).every(k=>['artist','title','href','bandcampId'].includes(k))));
});

import {resolveIsland,islandProps} from '../src/island-registry.js';
test('future island names resolve only bundled modules, safe JSON object props',()=>{
  const loader=()=>Promise.resolve({default:()=>null});
  const modules={'./islands/counter.jsx':loader};
  assert.equal(resolveIsland('counter',modules),loader);
  for(const name of ['../counter','https://other.invalid/a','Counter','missing','constructor','__proto__','']){
    assert.equal(resolveIsland(name,modules),null);
  }
  assert.deepEqual(islandProps('{"count":3}'),{count:3});
  assert.deepEqual(islandProps(undefined),{});
  for(const value of ['[]','1','null','"x"','{'])assert.throws(()=>islandProps(value));
});



import {musicSource,bandcampTrackId,bandcampPlayerUrl} from '../src/music-source.js';
test('only explicit trusted catalog links and numeric Bandcamp IDs can form an official widget',()=>{
  const id='1965588240';
  assert.deepEqual(musicSource({href:'https://aetheraudio.bandcamp.com/track/catharsis',bandcampId:id}),{href:'https://aetheraudio.bandcamp.com/track/catharsis',bandcampId:id});
  assert.equal(bandcampPlayerUrl(id),'https://bandcamp.com/EmbeddedPlayer/v=2/track=1965588240/size=large/tracklist=false/artwork=small/');
  for(const value of [undefined,null,'',1,'https://evil.invalid/track/'+id,id+'?',id+'\n','../'+id,id+'#','0','12345678901']){
    assert.equal(bandcampTrackId(value),null);
    assert.equal(bandcampPlayerUrl(value),null);
  }
  for(const href of ['https://evil.bandcamp.com.evil.invalid/track/a','https://aetheraudio.bandcamp.com:123/track/a','javascript:alert(1)','https://music.youtube.com/watch?v=ZEfTNcM-HY0&list=other','https://bandcamp.com/EmbeddedPlayer/track=1965588240/','https://aetheraudio.bandcamp.com/track/catharsis?x=1','https://open.spotify.com/track/xyz']){
    assert.equal(musicSource({href,bandcampId:id}),null);
  }
  assert.equal(musicSource({href:'https://music.youtube.com/watch?v=ZEfTNcM-HY0',bandcampId:id}).bandcampId,null);
  assert.equal(musicSource({href:'https://www.deutschegrammophon.com/en/artists/max-richter/videos/path-5-delta-370313'}).bandcampId,null);
});
