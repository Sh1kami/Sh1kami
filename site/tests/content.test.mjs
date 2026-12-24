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
test('only the approved gaming and silent music metadata are present',()=>{
  assert.deepEqual(games.map(game=>game.name),['Minecraft','GTA V / Majestic RP','Warframe']);
  assert.equal(tracks.length,6);
  assert.equal(new Set(tracks.map(track=>track.title)).size,6);
  assert.ok(tracks.every(track=>Object.keys(track).sort().join(',')==='artist,title'));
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
