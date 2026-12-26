/*
 * login-form.js - D-pad login form that works with the Samsung IME and the LG virtual keyboard.
 * ES5, no dependencies. MIT (c) Prahalad Singh Ranawat.
 *
 * Both TVs open the on-screen keyboard as soon as an <input> gets focus. If the D-pad moves
 * focus directly between inputs, the keyboard pops up on every step. So each field has a "box"
 * (a focusable wrapper such as <div tabindex="-1">) that receives navigation focus, and the
 * input is focused only when the user presses OK or clicks.
 *
 *   var form = TVSkills.createLoginForm({ document: document, fields: [{ name, box, input, validate }],
 *     submitButton: button, onSubmit: function (values, done) {...}, onError: showErrors });
 *   if (form.handleAction(action)) { return; }   // from your keydown listener
 *
 * handleAction() returns true when the key belongs to the form: do nothing else with it.
 * Never call preventDefault() on keydown for an input: it breaks the Samsung IME.
 *   https://developer.samsung.com/smarttv/develop/guides/user-interaction/keyboardime.html
 *   https://webostv.developer.lge.com/develop/guides/virtual-keyboard
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.TVSkills = root.TVSkills || {};
    root.TVSkills.createLoginForm = factory().createLoginForm;
  }
})(typeof window !== 'undefined' ? window : this, function () {
  'use strict';

  function createLoginForm(options) {
    var fields = options.fields;
    var stops = [];
    var listeners = [];
    var busy = false;

    for (var i = 0; i < fields.length; i++) { stops.push(fields[i].box); }
    stops.push(options.submitButton);

    function listen(target, type, handler) {
      target.addEventListener(type, handler, false);
      listeners.push([target, type, handler]);
    }

    function active() { return options.document.activeElement; }

    function editingIndex() {
      for (var i = 0; i < fields.length; i++) {
        if (fields[i].input === active()) { return i; }
      }
      return -1;
    }

    function stopIndex() {
      for (var i = 0; i < stops.length; i++) {
        if (stops[i] === active()) { return i; }
      }
      return -1;
    }

    function closeKeyboard(nextStop) {
      var index = editingIndex();
      if (index >= 0) { fields[index].input.blur(); }
      stops[nextStop].focus();
    }

    function finish(errors) {
      busy = false;
      if (!errors) {
        for (var i = 0; i < fields.length; i++) {
          // Do not keep the password in the DOM once it has been used.
          if (fields[i].name === 'password' || fields[i].input.type === 'password') { fields[i].input.value = ''; }
        }
        return;
      }
      showErrors(errors);
    }

    function showErrors(errors) {
      if (options.onError) { options.onError(errors); }
      for (var i = 0; i < fields.length; i++) {
        if (errors[fields[i].name]) { closeKeyboard(i); return; }
      }
    }

    function submit() {
      var values = {};
      var errors = {};
      var invalid = false;
      if (busy) { return; }
      for (var i = 0; i < fields.length; i++) {
        var field = fields[i];
        var message = field.validate ? field.validate(field.input.value) : null;
        values[field.name] = field.input.value;
        if (message) { errors[field.name] = message; invalid = true; }
      }
      if (invalid) { showErrors(errors); return; }
      busy = true;
      options.onSubmit(values, finish);
    }

    function handleEditing(index, action) {
      if (action === 'enter' || action === 'ime-done') { closeKeyboard(index + 1); return true; }
      if (action === 'back' || action === 'ime-cancel') { closeKeyboard(index); return true; }
      return true; // Characters, digits and caret movement belong to the input, not to the app.
    }

    // Returns true when the action was used. Pass everything else to your page handler.
    function handleAction(action) {
      var editing = editingIndex();
      var stop = stopIndex();
      if (editing >= 0) { return handleEditing(editing, action); }
      if (stop < 0) { return false; }
      if (action === 'enter') {
        if (stop < fields.length) { fields[stop].input.focus(); } else { submit(); }
        return true;
      }
      if (action === 'down' && stop < stops.length - 1) { stops[stop + 1].focus(); return true; }
      if (action === 'up' && stop > 0) { stops[stop - 1].focus(); return true; }
      return false;
    }

    function openOnClick(input) {
      return function () { input.focus(); };
    }

    for (var f = 0; f < fields.length; f++) { listen(fields[f].box, 'click', openOnClick(fields[f].input)); }
    listen(options.submitButton, 'click', submit);

    return {
      handleAction: handleAction,
      submit: submit,
      isEditing: function () { return editingIndex() >= 0; },
      focusFirst: function () { stops[0].focus(); },
      destroy: function () {
        while (listeners.length) {
          var entry = listeners.pop();
          entry[0].removeEventListener(entry[1], entry[2], false);
        }
      }
    };
  }

  return { createLoginForm: createLoginForm };
});
