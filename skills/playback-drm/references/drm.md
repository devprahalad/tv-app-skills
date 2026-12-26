# DRM on TV

Last verified: 2026-12-26. Tables summarise the official pages at the end. Check them again before you sign a contract
or promise support.

## Decide first

| Target | Recommendation |
|---|---|
| New service | Widevine Modular on both platforms. Add PlayReady only if older devices in your range need it |
| Existing PlayReady service on Samsung | Works up to the 2026 models. Plan Widevine now: **2027 Samsung TVs will not support PlayReady** |
| Samsung 2015 | No Widevine Modular. PlayReady SL2000 |
| LG webOS TV 1.x and 2.x | No MSE/EME. LG's table lists only AES-128 HLS. LG's DRM service guide (PlayReady) names no versions: test it, or ask LG |
| Low-value live channels | AES-128 HLS encrypts transport, but it is not DRM: the key is readable |

With CMAF and `cenc` encryption one set of files can serve Widevine and PlayReady. `cbcs` needs newer versions on both platforms: test it on your oldest model
before you encode the catalogue.

## Samsung

| Year (Tizen) | Widevine Modular L1 | PlayReady | Notes |
|---|---|---|---|
| 2027 | see Samsung's announcement | **not supported** | |
| 2026 (10.0) | 18.5 | SL2000 2.5, SL3000 4.5 | |
| 2025 (9.0) | 18.1 | SL2000 2.5, SL3000 4.5 | |
| 2024 (8.0) | 17.1 | SL2000 2.5, SL3000 4.5 | |
| 2023 (7.0) | 17.1 | SL2000 2.5, SL3000 4.5 | Verimatrix web client removed |
| 2022 (6.5) | 16.4 | SL2000 2.5, SL3000 4.4 | |
| 2021 (6.0), 2020 (5.5) | 16.3 | SL2000 2.5, SL3000 4.2 | |
| 2019 (5.0) | 14.1 | SL2000 2.5, SL3000 3.3 | |
| 2018 (4.0) | 3.2 | SL2000 2.5, SL3000 3.3 | Widevine Classic removed |
| 2017 (3.0) | 2.08 | SL2000 2.5 | |
| 2016 (2.4) | 2.08 | SL2000 2.5 | |
| 2015 (2.3) | none | SL2000 2.5 | |

Containers: Widevine Modular works with DASH fMP4 and HLS fMP4 (Tizen 3.0+). HLS with MPEG-TS segments supports AES-128 and, from Tizen 3.0, SAMPLE-AES. Use
the same key for audio and video, in separate segments. With Widevine, trick play works only for on-demand content.

TVs from 2023 on receive OS upgrades, so the Tizen version of a model can be higher than the one it was sold with.

## LG

| webOS TV | Widevine Modular | PlayReady |
|---|---|---|
| 26 | 17, through MSE/EME | 4.6 |
| 24, 25 | 17 | 4.4 |
| 22, 23 | 16 | 4.4 |
| 5.0, 6.0 | 16 | 4.0 |
| 4.5 | 14 | 3.0 |
| 4.0 | 3.2.1 | 3.0 |
| 3.5 | 3.0.5 | 3.0 |
| 3.0 | 2.2 | version not stated |
| 1.x, 2.x | none | not listed: only AES-128 HLS |

- Hardware security (Widevine L1, `HW_SECURE_ALL`) from webOS TV 3.5.
- PlayReady on 3.0, 3.5 and 4.0 has no non-persistent licenses.
- Widevine Classic: deprecated from webOS TV 23.

## Samsung AVPlay: license flow

`config.xml` needs `<tizen:privilege name="http://developer.samsung.com/privilege/drmplay"/>`.

**PlayReady.** AVPlay contacts the license server itself:

```js
player.load({ url: url, drm: TVSkills.avplayDrm.playReady({ licenseUrl: licenseUrl, customData: token }) });
```

**Widevine Modular.** AVPlay creates a challenge, the app fetches the license:

```js
var drm = TVSkills.avplayDrm.widevine({
  appSession: String(new Date().getTime()),  // a new value for each playback
  dataType: 'MPEG-DASH',
  beforeTizen5: tizenVersion < 5,            // older versions use three separate setDrm calls
  requestLicense: function (challenge, reply) {
    var xhr = new XMLHttpRequest();
    xhr.open('POST', licenseUrl, true);
    xhr.responseType = 'arraybuffer';
    xhr.setRequestHeader('Authorization', 'Bearer ' + playbackToken);
    xhr.onload = function () {
      if (xhr.status !== 200) { reply({ status: xhr.status }); return; }
      reply(null, TVSkills.avplayDrm.bytesToBase64(new Uint8Array(xhr.response)));
    };
    xhr.onerror = function () { reply({ status: 0 }); };
    xhr.send(TVSkills.avplayDrm.base64ToBytes(challenge));
  },
  onError: recovery.handleError
});
player.load({ url: url, drm: drm });
```

Many license providers expect their own headers or a JSON wrapper around the challenge. Follow the provider's documentation.

> Samsung's API page contains a note that Tizen 5.0 and later should use `EME_WIDEVINE_CDM` instead of `WIDEVINE_CDM`. The list of accepted values on the same page
> does not contain it, and the examples use `WIDEVINE_CDM`. The module uses `WIDEVINE_CDM`. If `setDrm` fails on a new model, ask Samsung through Seller Office.

## LG and other EME players: license flow

Give the job to the player library. Example for Shaka Player:

```js
player.configure({ drm: { servers: {
  'com.widevine.alpha': widevineLicenseUrl,
  'com.microsoft.playready': playreadyLicenseUrl
} } });
```

Find out what the TV really offers before choosing a key system:

```js
navigator.requestMediaKeySystemAccess('com.widevine.alpha', [{
  initDataTypes: ['cenc'],
  videoCapabilities: [{ contentType: 'video/mp4; codecs="avc1.640028"', robustness: 'HW_SECURE_ALL' }]
}]).then(useWidevine, tryNextKeySystem);
```

`luna://com.webos.service.drm` with `mediaOption` supports PlayReady only. LG recommends MSE/EME for new apps. If you use the service: unload the DRM client before the
app closes.

## Security

- The package can be unzipped by anyone. It must not contain keys, device certificates, static tokens or a license URL that works without authentication.
- Your backend checks the entitlement and returns a short-lived token for one title. The license server checks this token.
- Do not log challenges, licenses, tokens or complete signed URLs.
- Never build a way around output protection or security levels. If a TV only supports a lower level, send a lower resolution, as your content contract requires.

## License errors

| Symptom | Check |
|---|---|
| Works for one hour, then stops | license or token lifetime, renewal |
| Fails only after returning from the background | DRM session removed: load again with DRM set-up |
| Fails on some models only | security level, HDCP, version table above |
| Fails in the emulator | expected; DRM needs a real TV |
| 403 from the license server | token expired, clock on the TV is wrong, geo-blocking |
| Picture without sound or the reverse | different keys for audio and video |

## Sources

- https://developer.samsung.com/smarttv/develop/specifications/general-specifications.html
- https://developer.samsung.com/tv-seller-office/guides/applications/entering-application-information.html
- https://developer.samsung.com/smarttv/develop/faq/multimedia-drm.html
- https://developer.samsung.com/smarttv/develop/api-references/samsung-product-api-references/avplay-api.html
- https://webostv.developer.lge.com/develop/specifications/streaming-protocol-drm
- https://webostv.developer.lge.com/develop/guides/drm-content-playback
- https://www.w3.org/TR/encrypted-media/
