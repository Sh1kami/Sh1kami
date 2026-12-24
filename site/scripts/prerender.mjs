import {readFile,writeFile} from 'node:fs/promises';
import {renderPage} from '../.ssr/entry-server.js';

const output=new URL('../dist/index.html',import.meta.url);
const html=await readFile(output,'utf8');
const placeholder='<div id="app"></div>';
if(html.split(placeholder).length!==2){throw new Error('Expected exactly one empty app root');}
// Keep React's output in the artifact itself. GitHub Pages needs no server,
// and with JS disabled the projects, links, interests and text still work.
const rendered=renderPage();
if(!rendered.includes('id="main"')||!rendered.includes('id="project-carousel"')){
  throw new Error('Prerender did not produce the complete portfolio');
}
await writeFile(output,html.replace(placeholder,()=>`<div id="app">${rendered}</div>`));
