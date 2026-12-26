---
type: llm
---

PASS if the answer removes the old source and calls video.load() before (not only after) adding the new source, so the previous media pipeline is released.
FAIL if it only adds the new source and calls load() once.
