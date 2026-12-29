import assert from 'node:assert/strict';
import {test} from 'node:test';
import {navigation,projects,previewProjects,games,tracks} from '../src/content.js';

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
test('three source previews are separate from the established gallery, fixed verified Pages and repo links and no download promises',()=>{
  assert.deepEqual(previewProjects.map(({key,name,site,repo})=>[key,name,site,repo]),[
    ['lumi','Lumi','https://sh1kami.github.io/Lumi/','https://github.com/Sh1kami/Lumi'],
    ['yume','Yume Browser','https://sh1kami.github.io/Yume-Browser/','https://github.com/Sh1kami/Yume-Browser'],
    ['miora','Miora','https://sh1kami.github.io/Miora/','https://github.com/Sh1kami/Miora']
  ]);
  assert.ok(previewProjects.every(p=>p.description.includes('Пока')&&p.tags.length>0&&!('download' in p)&&p.site.startsWith('https://sh1kami.github.io/')));
  assert.deepEqual(previewProjects.map(p=>[p.key,p.art,p.artWidth,p.artHeight]),[["lumi", "project-lumi.webp", 768, 512], ["yume", "project-yume.webp", 768, 432], ["miora", "project-miora.webp", 768, 768]]);
});
test('exact six titles and official native links',()=>{
  assert.deepEqual(games.map(game=>game.name),['Minecraft','GTA V / Majestic RP','Warframe']);
  assert.deepEqual(tracks.map(track=>[track.title,track.artist]),[
    ['Catharsis','Aether'],['Closer','Nuages'],['Heptapod B','Jóhann Jóhannsson'],
    ['Path 5 (delta)','Grace Davidson & Max Richter'],['Life Letters','Never Get Used To People'],['Song / Echo','Grace Davidson & Max Richter']
  ]);
  assert.ok(tracks.every(track=>Object.keys(track).every(k=>['artist','title','href','youtubeId'].includes(k))));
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



import {musicSource,youtubeVideoId,youtubeEmbedUrl} from '../src/music-source.js';
test('only explicit trusted catalog links are accepted',()=>{
  for(const track of tracks) assert.deepEqual(musicSource(track),{href:track.href,youtubeId:track.youtubeId});
  for(const href of ['https://evil.bandcamp.com.evil.invalid/track/a','https://aetheraudio.bandcamp.com:123/track/a','javascript:alert(1)','https://music.youtube.com/watch?v=ZEfTNcM-HY0&list=other','https://bandcamp.com/EmbeddedPlayer/track=1965588240/','https://aetheraudio.bandcamp.com/track/catharsis?x=1','https://open.spotify.com/track/xyz']){
    assert.equal(musicSource({href}),null);
  }
});

test('all exact official IDs generate visible official embed URLs only',()=>{
  assert.deepEqual(tracks.map(t=>t.youtubeId),['xGGtN5XMOiI','Fds3Z7TBjlQ','KzaqrQuwr1k','PjJQD7m1IEg','ZEfTNcM-HY0','ZsUOr3Anubw']);
  for(const track of tracks){
    assert.equal(track.href,'https://music.youtube.com/watch?v='+track.youtubeId);
    const url=new URL(youtubeEmbedUrl(track.youtubeId,'https://sh1kami.github.io'));
    assert.equal(url.hostname,'www.youtube.com');assert.equal(url.pathname,'/embed/'+track.youtubeId);
    assert.equal(url.searchParams.get('controls'),'1');assert.equal(url.searchParams.get('autoplay'),'0');
    assert.equal(url.searchParams.get('origin'),'https://sh1kami.github.io');
    assert.equal(url.searchParams.get('enablejsapi'),'1');
  }
  for(const id of ['','../bad','xGGtN5XMOiI?','https://x.invalid/',null])assert.equal(youtubeVideoId(id),null);
  assert.equal(youtubeEmbedUrl('xGGtN5XMOiI','https://sh1kami.github.io/path'),null);
});
