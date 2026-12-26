/* Starts the app: platform, one keydown listener, page stack, dialogs, network. */
(function () {
  'use strict';
  var Demo = window.Demo;
  var $ = function (id) { return document.getElementById(id); };
  var PAGES = { home: Demo.homePage, details: Demo.detailsPage, guide: Demo.guidePage, login: Demo.loginPage, player: Demo.playerPage };
  var platform = TVSkills.keys.detectPlatform(window);
  var keys = TVSkills.keys.createKeyMap({ platform: platform, tizen: window.tizen });
  var focus = TVSkills.createFocusManager({ root: document.body });
  var pages = [];
  var networkListeners = [];
  var dialog = null;
  var noticeTimer = null;
  var back = TVSkills.createBackHandler({ platform: platform, win: window, onRootBack: platform === 'webos' ? null : askToLeave });
  var network = TVSkills.createNetworkMonitor({ platform: platform, win: window, onChange: function (online) {
    if (online) { notice('Connected again'); } else { notice('No network connection'); }
    networkListeners.slice().forEach(function (listener) { listener(online); });
  } });

  function top() { return pages[pages.length - 1]; }

  function open(name, parameters) {
    var previous = top();
    var page;
    if (previous) {
      previous.lastFocus = document.activeElement;
      previous.root.hidden = true;
    }
    page = PAGES[name](app, parameters);
    page.root.hidden = false;
    pages.push(page);
    if (previous) { page.removeBack = back.push(function () { closePage(page); }); }
    page.focus();
  }

  function closePage(page) {
    if (page !== top() || pages.length === 1) { return; }
    pages.pop();
    page.removeBack();
    page.close();
    page.root.hidden = true;
    top().root.hidden = false;
    if (top().lastFocus && top().lastFocus !== document.body) { focus.focus(top().lastFocus); } else { top().focus(); }
  }

  function ask(text, buttons) {
    var box = $('dialog-buttons');
    var releaseFocus;
    var removeBack;
    if (dialog) { dialog.close(); }
    function close() {
      $('dialog').hidden = true;
      dialog = null;
      removeBack();
      releaseFocus();
    }
    box.innerHTML = '';
    $('dialog-text').textContent = text;
    buttons.forEach(function (item, index) {
      var button = document.createElement('button');
      button.textContent = item.label;
      button.tabIndex = -1;
      button.setAttribute('data-focusable', '');
      button.setAttribute('data-focus-key', 'dialog-' + index);
      button.onclick = function () { close(); if (item.run) { item.run(); } };
      box.appendChild(button);
    });
    $('dialog').hidden = false;
    releaseFocus = focus.trap($('dialog'));
    // Back means the last button: "No" or "Back".
    removeBack = back.push(function () { box.lastChild.onclick(); });
    dialog = { close: close };
  }

  function askToLeave() { ask('Do you want to leave the app?', [{ label: 'Leave', run: back.exit }, { label: 'Stay' }]); }

  function notice(text) {
    $('notice').textContent = text;
    $('notice').hidden = false;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(function () { $('notice').hidden = true; }, 4000);
  }

  var app = {
    platform: platform, focus: focus, network: network, positions: {}, open: open, ask: ask, notice: notice,
    back: function () { closePage(top()); },
    onNetwork: function (listener) {
      networkListeners.push(listener);
      return function () { networkListeners.splice(networkListeners.indexOf(listener), 1); };
    }
  };

  document.addEventListener('keydown', function (event) {
    var action = keys.actionFor(event);
    var page = top();
    if (!action) { return; }
    if (event.repeat) { document.documentElement.className += / repeating/.test(document.documentElement.className) ? '' : ' repeating'; }
    // Text fields need the original key, so no preventDefault() here.
    if (!dialog && page.ownsKeys && page.ownsKeys(action)) { return; }
    event.preventDefault();
    if (!dialog && page.onAction && page.onAction(action)) { return; }
    if (action === 'back') { back.handle(); }
    else if (action === 'enter') { if (!event.repeat && document.activeElement) { document.activeElement.click(); } }
    else if (/^(left|right|up|down)$/.test(action)) { focus.move(action); }
  }, false);
  document.addEventListener('keyup', function () {
    document.documentElement.className = document.documentElement.className.replace(' repeating', '');
  }, false);
  // Hover moves the focus: Magic Remote pointer.
  document.addEventListener('mouseover', function (event) {
    if (event.target.hasAttribute && event.target.hasAttribute('data-focusable')) { focus.focus(event.target); }
  }, false);

  document.documentElement.className = 'tier-' + TVSkills.capabilities.detect(window).tier;
  keys.register(['MediaPlayPause', 'MediaPlay', 'MediaPause', 'MediaFastForward', 'MediaRewind']);
  network.start();
  open('home');
  window.demoApp = app;
})();
