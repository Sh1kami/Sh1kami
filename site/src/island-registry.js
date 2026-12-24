/** A data attribute in a static document can select only a known build-time
 * island module, never an arbitrary URL or script. */
export function resolveIsland(name,modules){
  if(typeof name!=='string'||!/^[a-z][a-z0-9-]{0,47}$/.test(name))return null;
  const key=`./islands/${name}.jsx`;
  return Object.hasOwn(modules,key)&&typeof modules[key]==='function'?modules[key]:null;
}
export function islandProps(value){
  const parsed=JSON.parse(value??'{}');
  if(!parsed||Array.isArray(parsed)||typeof parsed!=='object')throw new Error('Invalid island props');
  return parsed;
}
