# Packaging and signing

Last verified: 2026-12-26. The webOS packaging command was run for this project. The Tizen commands need Tizen Studio and a certificate and were not run.

## Samsung: config.xml

```xml
<?xml version="1.0" encoding="UTF-8"?>
<widget xmlns="http://www.w3.org/ns/widgets" xmlns:tizen="http://tizen.org/ns/widgets"
        id="https://example.com/mytvapp" version="1.0.0" viewmodes="maximized">
  <tizen:application id="AbCdEfGhIj.MyTvApp" package="AbCdEfGhIj" required_version="4.0"/>
  <tizen:profile name="tv-samsung"/>
  <name>My TV App</name>
  <content src="index.html"/>
  <icon src="icon.png"/>
  <feature name="http://tizen.org/feature/screen.size.normal.1080.1920"/>
  <access origin="https://api.example.com" subdomains="true"/>
  <tizen:privilege name="http://tizen.org/privilege/internet"/>
  <tizen:privilege name="http://tizen.org/privilege/tv.inputdevice"/>
</widget>
```

| Field | Rule |
|---|---|
| `tizen:application id` | package ID of 10 characters, a dot, a name. Never change it after release |
| `version` | `0-255.0-255.0-65535` |
| `required_version` | `x.y`, the oldest Tizen version you tested |
| `name` | equal to the title of the default language in Seller Office |
| `access` | only your own addresses. `*` is convenient and too much |
| `feature` | screen size is required |

| Privilege | For |
|---|---|
| `http://tizen.org/privilege/internet` | network access |
| `http://tizen.org/privilege/tv.inputdevice` | registering keys |
| `http://developer.samsung.com/privilege/drmplay` | `setDrm` |
| `http://developer.samsung.com/privilege/network.public` | `webapis.network` |
| `http://developer.samsung.com/privilege/productinfo` | model, firmware, device ID |
| `http://tizen.org/privilege/download` | `tizen.download` |

AVPlay itself needs no privilege in web apps: Samsung's guide says `http://developer.samsung.com/privilege/avplay` is not used since the 2015 models. Old samples still
contain it.

## Samsung: certificates

| Certificate | Purpose | Lost? |
|---|---|---|
| Author | proves who made the app | **no updates possible**; the app must be submitted as a new one |
| Distributor | permits installation on the TVs listed in it (DUID) | create a new one |

Create both in the Certificate Manager with a Samsung account. Add the DUID of each test TV. A new test TV needs a new distributor certificate, the author certificate stays.

## Samsung: build, install, start

Illustrative; needs Tizen Studio.

```bash
tizen build-web -- ./app
tizen package -t wgt -s MyProfile -- ./app/.buildResult
sdb connect 192.168.1.50
tizen install --name MyTvApp.wgt -t MyTv -- ./app/.buildResult
tizen run -p AbCdEfGhIj.MyTvApp -t MyTv
```

Developer mode on the TV: open Apps, press 1 2 3 4 5, switch it on, enter the address of your computer, restart the TV.

Samsung also publishes its own [agent skills for the SDK](https://github.com/Samsung/tizen-agent-skills): installation, certificates, build and debugging. Use them for that part.

### Install errors

| Error | Cause |
|---|---|
| 118 | a file was changed after signing. Package again |
| 205, 1010 | certificate: wrong profile, DUID of this TV missing, or another author than the installed version. Remove the old app or use the right certificate |
| TV not found | developer mode off, wrong computer address, different network, TV not restarted |

## LG: appinfo.json

```json
{
  "id": "com.example.mytvapp",
  "version": "1.0.0",
  "vendor": "Example Company",
  "type": "web",
  "main": "index.html",
  "title": "My TV App",
  "icon": "icon.png",
  "largeIcon": "largeIcon.png",
  "resolution": "1920x1080",
  "disableBackHistoryAPI": true,
  "requiredACG": []
}
```

| Field | Rule |
|---|---|
| `id` | lower case, reverse domain name; not starting with `com.palm`, `com.webos`, `com.lge` or `com.palmdts`. Never change it |
| `version` | three numbers |
| `icon`, `largeIcon` | PNG, 80 x 80 and 130 x 130 |
| `disableBackHistoryAPI` | `true` if the app handles key 461 itself |
| `requiredACG` | permission groups for Luna calls; `[]` if there are none. Mandatory from webOS TV 27 |

| Luna service | Group |
|---|---|
| `com.palm.connectionmanager` `getStatus` (used by `network-monitor.js`) | `network.query` |
| `com.webos.service.sm` `deviceid/getIDs` | `deviceinfo.query` |
| `com.webos.service.drm` | `drm.operation`, `drm.query` |
| `com.webos.settingsservice` `getSystemSettings` | `settings.query` |
| `com.webos.applicationManager` `launch` | `application.launcher` |

The complete list is in LG's [ACG guide](https://webostv.developer.lge.com/develop/guides/acg-guide). If a group is missing, the TV
answers `Denied method call "…"`. webOS TV 26 checks the groups only if the field is there, and webOS TV 25 and older never do, so test on a new TV.

## LG: build, install, start

```bash
npm install -g @webos-tools/cli
ares-package ./app -o ./dist
ares-setup-device
ares-novacom --device mytv --getkey
ares-install --device mytv ./dist/com.example.mytvapp_1.0.0_all.ipk
ares-launch --device mytv com.example.mytvapp
ares-inspect --device mytv --app com.example.mytvapp --open
```

The older "webOS TV CLI" is not supported since 2024. IPK files are not signed by you.

## What must not be in the package

`.git`, `node_modules`, tests, source maps, `.env`, certificates, documents, unused images. List the content before you upload:

```bash
unzip -l MyTvApp.wgt
```

```bash
ar t com.example.mytvapp_1.0.0_all.ipk
```

## Sources

- https://developer.samsung.com/smarttv/develop/guides/fundamentals/configuring-tv-applications.html
- https://developer.samsung.com/smarttv/develop/getting-started/setting-up-sdk/creating-certificates.html
- https://developer.samsung.com/smarttv/develop/getting-started/using-sdk/command-line-interface.html
- https://developer.samsung.com/smarttv/develop/getting-started/using-sdk/tv-device.html
- https://developer.samsung.com/smarttv/develop/faq/application-installation.html
- https://webostv.developer.lge.com/develop/references/appinfo-json
- https://webostv.developer.lge.com/develop/guides/acg-guide
- https://webostv.developer.lge.com/develop/tools/cli-introduction
- https://webostv.developer.lge.com/develop/getting-started/developer-mode-app
