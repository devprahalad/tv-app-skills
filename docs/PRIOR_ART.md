# Related projects

Survey from December 2026. Stars and dates change. Nothing was copied from these projects.

| Project | What it does | License | Relation |
|---|---|---|---|
| [Samsung/tizen-agent-skills](https://github.com/Samsung/tizen-agent-skills) | Samsung's official skills for the Tizen SDK: installation, projects, certificates, devices, debugging | Apache-2.0 | Complementary. Use it for the SDK and this project for the behaviour of the app |
| [ajay-develops/tv-app-audit](https://github.com/ajay-develops/tv-app-audit) | One skill that checks an app against store rules of both platforms | MIT | Overlaps with `store-checklist` |
| [asdf17128/webos-tv-app-skill](https://github.com/asdf17128/webos-tv-app-skill) | Skill for React apps on webOS TV 24, with Luna services and remote debugging | MIT | Deeper for one webOS version |
| [migueldialpad/skills](https://github.com/migueldialpad/skills) | Contains a skill for hosted webOS TV apps | not stated when we looked | Hosted apps only |
| [Yatharth-arora123/website-to-tv](https://github.com/Yatharth-arora123/website-to-tv) | Turns a website into a TV app | MIT | Other goal |

There are also many projects that control a TV at home. They have nothing to do with app development.

## Libraries that solve parts of the problem

Consider them before you write your own code. The skills tell agents to keep a library that a project already uses.

| Library | For |
|---|---|
| [Norigin Spatial Navigation](https://github.com/NoriginMedia/Norigin-Spatial-Navigation) | focus in React |
| [LG Enact](https://github.com/enactjs/enact) | React framework of LG with focus management |
| [Shaka Player](https://github.com/shaka-project/shaka-player), [dash.js](https://github.com/Dash-Industry-Forum/dash.js), [hls.js](https://github.com/video-dev/hls.js) | streaming with MSE and EME |
| [core-js](https://github.com/zloirock/core-js) | polyfills |

## Why another project?

We found no open-source project that covers running code for both platforms: key handling, player states, DRM by model year, builds for old engines and performance, with tests and with
a source for each fact.

If you know one, please open an issue.
