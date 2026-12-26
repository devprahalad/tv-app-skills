/*
 * image-loader.js - limits parallel image downloads and frees images that left the screen.
 * ES5, no dependencies. MIT (c) Prahalad Singh Ranawat.
 *
 *   var images = TVSkills.createImageLoader({ maxConcurrent: 4, placeholder: 'img/blank.png' });
 *   images.load(img, posterUrl);   // when a card comes near the viewport
 *   images.unload(img);            // when it leaves
 *
 * A decoded image takes width x height x 4 bytes whatever its file size: a 1920x1080 JPEG of
 * 200 KB becomes about 8 MB. Ask the server for the size you display.
 *   https://developer.samsung.com/smarttv/develop/guides/web-app-memory-optimization-guide.html
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.TVSkills = root.TVSkills || {};
    root.TVSkills.createImageLoader = factory().createImageLoader;
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  function createImageLoader(options) {
    var config = options || {};
    var maxConcurrent = config.maxConcurrent || 4;
    var jobs = [];  // every image with a URL: { img, url, status: 'queued' | 'active' | 'done' }
    var active = 0;

    function indexOf(img) {
      for (var i = 0; i < jobs.length; i++) {
        if (jobs[i].img === img) { return i; }
      }
      return -1;
    }

    function finish(job) {
      if (job.status !== 'active') { return; }
      job.status = 'done';
      active -= 1;
      job.img.removeEventListener('load', job.onLoad, false);
      job.img.removeEventListener('error', job.onError, false);
    }

    function start(job) {
      job.status = 'active';
      active += 1;
      job.onLoad = function () { finish(job); pump(); };
      job.onError = function () {
        finish(job);
        if (config.placeholder) { job.img.setAttribute('src', config.placeholder); }
        pump();
      };
      job.img.addEventListener('load', job.onLoad, false);
      job.img.addEventListener('error', job.onError, false);
      job.img.setAttribute('src', job.url);
    }

    // Newest first: during fast scrolling the oldest requests are already off screen.
    function pump() {
      for (var i = jobs.length - 1; i >= 0 && active < maxConcurrent; i--) {
        if (jobs[i].status === 'queued') { start(jobs[i]); }
      }
    }

    function drop(img) {
      var index = indexOf(img);
      if (index < 0) { return; }
      finish(jobs[index]);
      jobs.splice(index, 1);
    }

    return {
      load: function (img, url) {
        var index = indexOf(img);
        if (index >= 0 && jobs[index].url === url) { return; }
        drop(img);
        img.removeAttribute('src');
        jobs.push({ img: img, url: url, status: 'queued' });
        pump();
      },
      unload: function (img) {
        drop(img);
        img.removeAttribute('src');
        pump();
      },
      stats: function () { return { active: active, tracked: jobs.length }; }
    };
  }

  return { createImageLoader: createImageLoader };
});
