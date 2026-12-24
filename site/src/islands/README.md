# Optional interactive React sections

No island is currently needed: the portfolio is static React markup with an
imperative, lifecycle-owned carousel and Canvas engine. This keeps React out
of the production request/parse critical path on slower hardware.

For a new genuinely stateful section, add `<name>.jsx` here (default React
component export, kebab-case name). Import the same component into `App.jsx`
or another authored component, and render it using
`<Island name="name" Component={YourComponent} props={...}/>` from
`../Island.jsx`. Props are serialised into the public prerender and must
never contain credentials. The production entry detects island roots and
lazily hydrates just those hosts; keep imperative FX mutations outside them.
