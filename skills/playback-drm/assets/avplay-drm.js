/*
 * avplay-drm.js - PlayReady and Widevine Modular configuration for Samsung AVPlay.
 * ES5, no dependencies. MIT (c) Prahalad Singh Ranawat.
 *
 * Needs <tizen:privilege name="http://developer.samsung.com/privilege/drmplay"/> in config.xml.
 * DRM does not work in the TV emulator or simulator; test it on a real TV.
 *   https://developer.samsung.com/smarttv/develop/api-references/samsung-product-api-references/avplay-api.html
 *
 *   player.load({ url: url, drm: TVSkills.avplayDrm.widevine({
 *     appSession: sessionId, dataType: 'MPEG-DASH',
 *     requestLicense: function (challengeBase64, reply) { ...; reply(null, licenseBase64); }
 *   }) });
 *
 * License URLs and tokens must come from your backend at runtime. Never ship keys, device
 * certificates or long-lived tokens in the package: anyone can unzip a .wgt or .ipk.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.TVSkills = root.TVSkills || {};
    root.TVSkills.avplayDrm = factory();
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  var MARKER = 'PARAM_START_POSITION';

  // AVPlay talks to the license server itself.
  // Samsung announced that PlayReady ends with the 2026 models; plan Widevine for newer TVs.
  function playReady(options) {
    return {
      configure: function (avplay) {
        var params = { LicenseServer: options.licenseUrl };
        if (options.customData) { params.CustomData = options.customData; }
        if (options.httpHeader) { params.HttpHeader = options.httpHeader; }
        if (options.deleteLicenseAfterUse) { params.DeleteLicenseAfterUse = true; }
        avplay.setDrm('PLAYREADY', 'SetProperties', JSON.stringify(params));
      }
    };
  }

  // AVPlay raises a challenge; the app fetches the license and hands it back.
  function widevine(options) {
    var player = null;

    function report(error) {
      if (options.onError) { options.onError(error); }
    }

    function answerChallenge(data) {
      var target = player;
      options.requestLicense(data.challenge, function (error, licenseBase64) {
        if (!player || player !== target) { return; } // The user already left this stream.
        if (error) {
          report({ source: 'drm', code: 'LICENSE_REQUEST_FAILED', status: error.status });
          return;
        }
        target.setDrm('WIDEVINE_CDM', 'widevine_license_data', data.session_id + MARKER + licenseBase64 + MARKER);
      }, data);
    }

    return {
      configure: function (avplay) {
        player = avplay;
        if (options.beforeTizen5) {
          avplay.setDrm('WIDEVINE_CDM', 'Initialize', '');
          avplay.setDrm('WIDEVINE_CDM', 'widevine_app_session', options.appSession);
          avplay.setDrm('WIDEVINE_CDM', 'widevine_data_type', options.dataType);
          return;
        }
        avplay.setDrm('WIDEVINE_CDM', 'SetProperties', JSON.stringify({
          AppSession: options.appSession,
          DataType: options.dataType
        }));
      },
      onDrmEvent: function (type, data) {
        if (data.name === 'Challenge') { answerChallenge(data); }
        if (data.name === 'DrmError') { report({ source: 'drm', code: data.code, message: data.message }); }
      },
      cancel: function () { player = null; }
    };
  }

  // License servers expect the raw challenge bytes and return raw license bytes.
  function base64ToBytes(base64) {
    var binary = atob(base64);
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i++) { bytes[i] = binary.charCodeAt(i); }
    return bytes;
  }

  function bytesToBase64(bytes) {
    var binary = '';
    for (var i = 0; i < bytes.length; i++) { binary += String.fromCharCode(bytes[i]); }
    return btoa(binary);
  }

  return { playReady: playReady, widevine: widevine, base64ToBytes: base64ToBytes, bytesToBase64: bytesToBase64 };
});
