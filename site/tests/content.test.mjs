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
test('approved gaming, reviewed official player IDs, and no guessed recordings',()=>{
  assert.deepEqual(games.map(game=>game.name),['Minecraft','GTA V / Majestic RP','Warframe']);
  assert.equal(tracks.length,6);
  assert.deepEqual(tracks[0],{title:'Catharsis',artist:'Aether'});
  assert.equal(new Set(tracks.map(track=>track.title)).size,6);
  assert.deepEqual(tracks.map(track=>track.youtubeVideoId??null),[null,'Fds3Z7TBjlQ','F0ahB25FJ6o','PjJQD7m1IEg','ZEfTNcM-HY0',null]);
  assert.ok(tracks.every(track=>Object.keys(track).every(key=>['artist','title','youtubeVideoId'].includes(key))));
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

import {musicSource,youtubePlayerUrl} from '../src/music-source.js';
test('only an explicit safe provider identifier can mount a visible player',()=>{
  assert.deepEqual(musicSource({artist:'Example',title:'Test',youtubeVideoId:'abcdefghijk'}),{
    videoId:'abcdefghijk',href:'https://www.youtube.com/watch?v=abcdefghijk'
  });
  for(const invalid of [undefined,null,'',1,'https://evil.invalid/abcdefghijk','12345678901?','abcdefghijk\n','../abcdefgh','abcdefghijk&origin=x']){
    assert.equal(youtubePlayerUrl(invalid),null);
    const fallback=musicSource({artist:'Test & Demo',title:'Example?',youtubeVideoId:invalid});
    assert.equal(fallback.videoId,null);
    const url=new URL(fallback.href);
    assert.equal(url.origin,'https://music.youtube.com');
    assert.equal(url.searchParams.get('q'),'Test & Demo Example?');
  }
  const embed=new URL(youtubePlayerUrl('abcdefghijk'));
  assert.equal(embed.origin,'https://www.youtube-nocookie.com');
  assert.equal(embed.pathname,'/embed/abcdefghijk');
  assert.equal(embed.searchParams.get('autoplay'),'0');
  assert.equal(embed.searchParams.get('controls'),'1');
  assert.equal(embed.searchParams.get('playsinline'),'1');
});
