/* Invented content for the demo. Posters are drawn as SVG, so the demo needs no image files. */
(function () {
  'use strict';
  var FIRST = ['Quiet', 'Northern', 'Paper', 'Second', 'Borrowed', 'Glass', 'Late', 'Salt', 'Electric', 'Distant'];
  var SECOND = ['Antenna', 'Harbour', 'Orchard', 'Signal', 'Winter', 'Railway', 'Garden', 'Lantern', 'Tide', 'Balcony'];
  var RAILS = ['New this week', 'Short evenings', 'For the whole family', 'Documentaries', 'From the archive', 'Series'];
  var COLOURS = ['#f3efe6', '#f2c14e', '#3fa7a3', '#d1495b', '#3d5a80'];
  var SHOWS = ['News', 'Weather and roads', 'Kitchen table', 'Match of the day', 'The late film', 'Morning show', 'Quiz hour', 'City walks'];
  var MINUTE = 60000;

  function poster(seed) {
    var ground = COLOURS[(seed + 4) % 5];
    var shapes = '';
    for (var i = 0; i < 5; i++) {
      shapes += '<rect x="' + i * 44 + '" y="' + (40 + (seed * 37 + i * 53) % 150) + '" width="44" height="' + (60 + (seed * 29 + i * 71) % 170) +
        '" fill="' + COLOURS[(seed + i) % 5] + '"/>';
    }
    return 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 308" width="220" height="308">' +
      '<rect width="220" height="308" fill="' + ground + '"/>' + shapes +
      '<circle cx="' + (50 + seed * 31 % 120) + '" cy="' + (70 + seed * 47 % 170) + '" r="' + (28 + seed * 13 % 40) + '" fill="#11161c"/></svg>');
  }

  function film(rail, index) {
    var seed = rail * 41 + index * 7;
    return {
      id: rail + '-' + index,
      title: FIRST[seed % 10] + ' ' + SECOND[(seed * 3 + rail) % 10],
      meta: (1968 + seed * 11 % 58) + ', ' + (70 + seed * 13 % 80) + ' min',
      about: 'An invented film that only exists in this demo. It shows how the page restores the focus when you go back.',
      poster: poster(seed)
    };
  }

  var rails = [];
  for (var r = 0; r < RAILS.length; r++) {
    var films = [];
    for (var i = 0; i < 60; i++) { films.push(film(r, i)); }
    rails.push({ title: RAILS[r], films: films });
  }

  // 300 channels with 7 days. Each channel is created when it is needed.
  var firstDay = new Date();
  firstDay.setHours(0, 0, 0, 0);
  var start = firstDay.getTime();
  var programmes = {};
  function programmesOf(channel) {
    if (!programmes[channel]) {
      var list = [];
      for (var time = start, n = channel; time < start + 7 * 1440 * MINUTE; n++) {
        var end = time + [30, 45, 60, 150, 15, 90][n % 6] * MINUTE;
        list.push({ start: time, end: end, title: SHOWS[(n * 5 + channel) % SHOWS.length] });
        time = end;
      }
      programmes[channel] = list;
    }
    return programmes[channel];
  }

  window.Demo = {
    rails: rails,
    channelCount: 300,
    programmesOf: programmesOf,
    // Apple's public HLS test stream. Set window.DEMO_STREAM before this file to use your own.
    stream: window.DEMO_STREAM || {
      url: 'https://devstreaming-cdn.apple.com/videos/streaming/examples/bipbop_16x9/bipbop_16x9_variant.m3u8',
      mimeType: 'application/vnd.apple.mpegurl'
    }
  };
})();
