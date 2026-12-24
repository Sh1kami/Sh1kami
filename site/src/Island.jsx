import React from 'react';

/** Use only for a genuine stateful component, imported by both this
 * server-rendered tree and a matching ./islands/<name>.jsx module.
 * Props are serialized into PUBLIC HTML: never include credentials. */
export function Island({name,Component,props={}}){
  return <div data-react-island={name} data-island-props={JSON.stringify(props)}><Component {...props}/></div>;
}
