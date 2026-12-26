/*
 * Home, details, guide and sign-in page.
 * Every page is a function (app, parameters) that returns { onAction, close, focus }.
 * onAction returns true when the page handled the key.
 */
(function () {
  'use strict';
  var Demo = window.Demo;
  var HALF_HOUR = 1800000;
  var $ = function (id) { return document.getElementById(id); };

  function createElement(tag, className, parent) {
    var node = document.createElement(tag);
    node.className = className;
    parent.appendChild(node);
    return node;
  }

  /* Rows and cards are navigated by index. The focus manager only handles the menu. */
  Demo.homePage = function (app) {
    var scope = TVSkills.createScope();
    var images = TVSkills.createImageLoader({ maxConcurrent: 4 });
    var columns = [];
    var row = -1; // -1 is the menu
    var rails;

    function renderRail(node, index) {
      if (!node.list) {
        node.className = 'rail';
        node.heading = createElement('h2', '', node);
        node.track = createElement('div', 'rail-track', createElement('div', 'rail-view', node));
      } else {
        node.list.destroy();
      }
      node.heading.textContent = Demo.rails[index].title;
      node.list = TVSkills.createVirtualList({
        track: node.track, count: Demo.rails[index].films.length, itemSize: 236, visible: 7, buffer: 1,
        render: function (card, position) { renderCard(card, index, position); },
        release: function (card) { images.unload(card.firstChild); }
      });
      node.list.show(columns[index] || 0);
    }

    function renderCard(card, index, position) {
      var film = Demo.rails[index].films[position];
      if (!card.firstChild) {
        card.className = 'card';
        card.tabIndex = -1;
        card.setAttribute('role', 'button');
        createElement('img', '', card).alt = '';
        createElement('span', '', card);
      }
      card.setAttribute('aria-label', film.title + ', ' + film.meta);
      card.setAttribute('data-row', index);
      card.setAttribute('data-column', position);
      card.lastChild.textContent = film.title;
      images.load(card.firstChild, film.poster);
    }

    function focusCard() {
      rails.show(row);
      rails.nodeAt(row).list.focus(columns[row] || 0);
    }

    function cardOf(node) {
      while (node && node !== document) {
        if (node.className === 'card') { return node; }
        node = node.parentNode;
      }
      return null;
    }

    rails = TVSkills.createVirtualList({ track: $('rails-track'), count: Demo.rails.length, itemSize: 448, visible: 2, buffer: 1, axis: 'y', render: renderRail });
    rails.show(0);
    scope.add(rails.destroy);

    // Pointer of the LG Magic Remote, or a mouse.
    scope.on($('rails-track'), 'mouseover', function (event) {
      var card = cardOf(event.target);
      if (!card) { return; }
      row = +card.getAttribute('data-row');
      columns[row] = +card.getAttribute('data-column');
      card.focus();
    });
    scope.on($('rails-track'), 'click', function (event) {
      var card = cardOf(event.target);
      if (card) { app.open('details', Demo.rails[+card.getAttribute('data-row')].films[+card.getAttribute('data-column')]); }
    });
    scope.on($('menu'), 'mouseover', function () { row = -1; });
    scope.on($('menu'), 'click', function (event) {
      var key = event.target.getAttribute('data-focus-key');
      if (key === 'menu-guide') { app.open('guide'); }
      if (key === 'menu-login') { app.open('login'); }
      if (key === 'menu-home') { row = 0; focusCard(); }
    });

    return {
      root: $('home'),
      focus: function () { if (row < 0) { app.focus.focusFirst(); } else { focusCard(); } },
      onAction: function (action) {
        var count;
        if (row < 0) {
          if (action === 'down') { row = 0; focusCard(); return true; }
          return false;
        }
        count = Demo.rails[row].films.length;
        if (action === 'left') { columns[row] = Math.max(0, (columns[row] || 0) - 1); }
        else if (action === 'right') { columns[row] = Math.min(count - 1, (columns[row] || 0) + 1); }
        else if (action === 'down') { row = Math.min(Demo.rails.length - 1, row + 1); }
        else if (action === 'up') {
          row -= 1;
          if (row < 0) { app.focus.focusFirst(); return true; }
        } else { return false; }
        focusCard();
        return true;
      },
      close: scope.dispose
    };
  };

  Demo.detailsPage = function (app, film) {
    var scope = TVSkills.createScope();
    $('details-title').textContent = film.title;
    $('details-meta').textContent = film.meta;
    $('details-about').textContent = film.about;
    $('details-poster').src = film.poster;
    scope.add(function () { $('details-poster').removeAttribute('src'); });
    scope.on($('details'), 'click', function (event) {
      var key = event.target.getAttribute('data-focus-key');
      if (key === 'details-play') { app.open('player', { film: film, startMs: app.positions[film.id] || 0 }); }
      if (key === 'details-restart') { app.open('player', { film: film, startMs: 0 }); }
    });
    return {
      root: $('details'),
      focus: app.focus.focusFirst,
      onAction: function (action) {
        if (action !== 'play' && action !== 'playpause') { return false; }
        app.open('player', { film: film, startMs: app.positions[film.id] || 0 });
        return true;
      },
      close: scope.dispose
    };
  };

  function twoDigits(value) { return (value < 10 ? '0' : '') + value; }
  function clock(time) { var date = new Date(time); return twoDigits(date.getHours()) + ':' + twoDigits(date.getMinutes()); }

  Demo.guidePage = function () {
    var epg = TVSkills.epg;
    var now = new Date().getTime();
    var windowMs = 6 * HALF_HOUR;
    var view = { windowStart: Math.floor(now / HALF_HOUR) * HALF_HOUR, pxPerMinute: 1508 / 180 };
    var cursor = epg.createCursor({ rows: Demo.programmesOf, rowCount: Demo.channelCount, time: now });
    var list;
    view.windowEnd = view.windowStart + windowMs;

    function fillCell(node, cell) {
      var target = cursor.current();
      node.className = 'programme' + (cell.programme === target.programme ? ' focused' : '');
      node.textContent = cell.programme.title;
    }

    function renderRow(node, index) {
      if (!node.draw) {
        node.className = 'guide-row';
        createElement('div', 'guide-channel', node);
        node.draw = epg.createRowRenderer({ rowNode: createElement('div', 'guide-cells', node), renderCell: fillCell });
      }
      node.firstChild.textContent = 'Channel ' + (index + 1);
      node.draw(epg.layoutRow(Demo.programmesOf(index), view));
    }

    function renderHours() {
      var html = '';
      for (var i = 0; i < 6; i++) { html += '<span style="left:' + Math.round(i * 1508 / 6) + 'px">' + clock(view.windowStart + i * HALF_HOUR) + '</span>'; }
      $('guide-hours').innerHTML = html;
    }

    function update() {
      var target = cursor.current();
      list.show(target.row);
      list.setCount(Demo.channelCount);
      $('guide-info').textContent = target.programme
        ? 'Channel ' + (target.row + 1) + ', ' + clock(target.programme.start) + ' to ' + clock(target.programme.end) + ': ' + target.programme.title
        : 'Channel ' + (target.row + 1) + ': no information';
    }

    list = TVSkills.createVirtualList({ track: $('guide-track'), count: Demo.channelCount, itemSize: 90, visible: 8, buffer: 1, axis: 'y', render: renderRow });
    renderHours();
    update();

    return {
      root: $('guide'),
      focus: function () { if (document.activeElement && document.activeElement.blur) { document.activeElement.blur(); } },
      onAction: function (action) {
        var target;
        var start;
        if (!/^(left|right|up|down)$/.test(action)) { return false; }
        if (!cursor.move(action)) { return true; }
        target = cursor.current();
        if (target.programme) {
          start = epg.windowFor(target.programme, view.windowStart, { windowMs: windowMs, stepMs: HALF_HOUR });
          if (start !== view.windowStart) {
            view.windowStart = start;
            view.windowEnd = start + windowMs;
            renderHours();
          }
        }
        update();
        return true;
      },
      close: list.destroy
    };
  };

  Demo.loginPage = function (app) {
    var required = function (value) { return value ? null : 'Please fill in both fields.'; };
    var form = TVSkills.createLoginForm({
      document: document,
      fields: [
        { name: 'email', box: $('email-box'), input: $('email'), validate: required },
        { name: 'password', box: $('password-box'), input: $('password'), validate: required }
      ],
      submitButton: $('login-submit'),
      onSubmit: function (values, done) {
        // A real app sends the values to its server here and never stores the password.
        done(null);
        app.back();
        app.notice('Signed in as ' + values.email);
      },
      onError: function (errors) { $('login-message').textContent = errors.email || errors.password || ''; }
    });
    return {
      root: $('login'),
      focus: form.focusFirst,
      ownsKeys: function (action) { return form.handleAction(action); },
      close: function () {
        form.destroy();
        $('email').value = '';
        $('password').value = '';
        $('login-message').textContent = '';
      }
    };
  };
})();
