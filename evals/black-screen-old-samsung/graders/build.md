---
type: llm
---

PASS if the answer requires ES5 output including dependencies in node_modules, says that ES modules (script type=module) do not load there, and adds polyfills such as core-js.
FAIL if one of these three is missing.
