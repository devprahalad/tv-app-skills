/* Player page: one player per platform, recovery, offline handling and multitasking. */
(function () {
  'use strict';
  var Demo = window.Demo;
  var HIDE_AFTER = 5000;
  var LONG_ABSENCE = 30 * 60 * 1000;
  var $ = function (id) { return document.getElementById(id); };
  var MESSAGES = {
    network: 'The server cannot be reached.',
    unsupported: 'The stream does not exist, or this TV cannot play it.',
    drm: 'You have no licence for this film.',
    decode: 'The stream is damaged.',
    unknown: 'Playback stopped unexpectedly.'
  };

  function time(ms) {
    var seconds = Math.floor((ms || 0) / 1000);
    var rest = seconds % 60;
    return Math.floor(seconds / 60) + ':' + (rest < 10 ? '0' : '') + rest;
  }

  function setScreenSaver(on) {
    var states = webapis.appcommon.AppCommonScreenSaverState;
    webapis.appcommon.setScreenSaver(on ? states.SCREEN_SAVER_ON : states.SCREEN_SAVER_OFF);
  }

  function createPlayer(platform, events) {
    if (platform === 'tizen') {
      events.avplay = webapis.avplay;
      events.setScreenSaver = setScreenSaver;
      return TVSkills.createAVPlayPlayer(events);
    }
    events.video = $('video');
    events.useMediaOption = platform === 'webos';
    return TVSkills.createWebOSPlayer(events);
  }

  Demo.playerPage = function (app, options) {
    var scope = TVSkills.createScope();
    var root = $('player');
    var hideTimer = null;
    var player;
    var recovery;
    var lifecycle;

    function load(positionMs) {
      player.load({ url: Demo.stream.url, mimeType: Demo.stream.mimeType, startMs: positionMs });
    }

    function hideControls() { root.className = 'page player controls-hidden'; }
    function showControls() {
      root.className = 'page player';
      clearTimeout(hideTimer);
      if (player.getState() === 'playing') { hideTimer = setTimeout(hideControls, HIDE_AFTER); }
    }

    function toggle() { if (player.getState() === 'playing') { player.pause(); } else { player.play(); } }
    function jump(ms) { player.seek(Math.max(0, player.getPosition() + ms)); }
    function savePosition() { app.positions[options.film.id] = player.getPosition(); }

    recovery = TVSkills.createRecovery({
      isOnline: app.network.isOnline,
      onRetry: function (positionMs) { load(positionMs); },
      onWaitingForNetwork: function () { app.notice('No network. The film continues when it is back.'); },
      onFatal: function (info) {
        app.ask(MESSAGES[info.category] || MESSAGES.unknown, [
          { label: 'Try again', run: function () { load(info.error ? info.error.positionMs : 0); } },
          { label: 'Back', run: app.back }
        ]);
      }
    });

    player = createPlayer(app.platform, {
      onError: recovery.handleError,
      onEnded: function () { app.positions[options.film.id] = 0; app.back(); },
      onBuffering: function (active) { $('player-spinner').hidden = active === false; },
      onState: function (state) {
        $('player-toggle').textContent = state === 'playing' ? 'Pause' : 'Play';
        $('player-spinner').hidden = state !== 'loading';
        if (state === 'playing') { recovery.playbackStarted(); }
        showControls();
      },
      onTime: function (positionMs, durationMs) {
        $('player-time').textContent = time(positionMs);
        $('player-length').textContent = durationMs ? time(durationMs) : '';
        $('player-bar').style.width = durationMs ? Math.min(100, positionMs / durationMs * 100) + '%' : '0';
      }
    });

    lifecycle = TVSkills.createLifecycle({
      win: window,
      onHidden: function () { savePosition(); player.suspend(); },
      onVisible: function (awayMs) {
        player.restore(awayMs > LONG_ABSENCE ? { url: Demo.stream.url, mimeType: Demo.stream.mimeType } : undefined);
      }
    });

    $('player-title').textContent = options.film.title;
    $('player-time').textContent = time(options.startMs);
    document.documentElement.className += ' playing';

    scope.on(root, 'click', function (event) {
      var key = event.target.getAttribute('data-focus-key');
      if (key === 'player-toggle') { toggle(); }
      if (key === 'player-back10') { jump(-10000); }
      if (key === 'player-forward10') { jump(10000); }
    });
    scope.on(root, 'mousemove', showControls);
    scope.add(app.onNetwork(function (online) { if (online) { recovery.networkRestored(); } }));
    lifecycle.start();
    scope.add(lifecycle.stop);
    load(options.startMs);

    return {
      root: root,
      focus: function () { app.focus.focus(root.querySelector('[data-focus-key="player-toggle"]')); },
      onAction: function (action) {
        var hidden = root.className.indexOf('controls-hidden') >= 0;
        showControls();
        if (action === 'playpause') { toggle(); return true; }
        if (action === 'play') { player.play(); return true; }
        if (action === 'pause') { player.pause(); return true; }
        if (action === 'forward') { jump(30000); return true; }
        if (action === 'rewind') { jump(-30000); return true; }
        // The first key only shows the controls.
        return hidden && action !== 'back';
      },
      close: function () {
        savePosition();
        clearTimeout(hideTimer);
        scope.dispose();
        recovery.cancel();
        if (player.destroy) { player.destroy(); } else { player.stop(); }
        document.documentElement.className = document.documentElement.className.replace(' playing', '');
        $('player-spinner').hidden = true;
      }
    };
  };
})();
