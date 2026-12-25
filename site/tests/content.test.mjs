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
test('exact six reviewed Spotify catalog IDs and no local recordings or old videos',()=>{
  assert.deepEqual(games.map(game=>game.name),['Minecraft','GTA V / Majestic RP','Warframe']);
  assert.deepEqual(tracks.map(track=>[track.title,track.artist,track.spotifyId]),[
    ['Catharsis','Aether','0MC6LfBcq3EgLMThwvpZHj'],['Closer','Nuages','227lI6VAHCh3wO0miqje7t'],
    ['Heptapod B','Jóhann Jóhannsson','0nRdnxsdmiN5XESagITLS0'],['Path 5 (delta)','Grace Davidson & Max Richter','5AMfXWOMR5230Mh4ugh4oi'],
    ['Life Letters','Never Get Used To People','29VdNzgJIxzlIDkIYjFQqS'],['Song / Echo','Grace Davidson & Max Richter','6RUlJmuQnXz5KjIeaQ9x8p']
  ]);
  assert.ok(tracks.every(track=>Object.keys(track).sort().join(',')==='artist,spotifyId,title'));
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


import {musicSource,spotifyTrackId} from '../src/music-source.js';
test('only exact reviewed Spotify ID builds an official catalog link',()=>{
  const id='0MC6LfBcq3EgLMThwvpZHj';
  assert.deepEqual(musicSource({spotifyId:id}),{id,uri:'spotify:track:'+id,href:'https://open.spotify.com/track/'+id});
  for(const invalid of [undefined,null,'',1,'https://evil.invalid/track/'+id,id+'?',id+'\n','../'+id,id+'#','123']){
    assert.equal(spotifyTrackId(invalid),null);
    assert.equal(musicSource({spotifyId:invalid}),null);
  }
});
