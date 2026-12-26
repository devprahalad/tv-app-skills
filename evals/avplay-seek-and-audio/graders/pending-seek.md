---
type: llm
---

PASS if the answer says that no other AVPlay call may be made while a seek is pending, so key repeats must be merged and the next seek (and pause) must wait for the success or error callback of seekTo.
FAIL if it only suggests a time-based throttle or debounce without waiting for the callback, or misses the problem.
