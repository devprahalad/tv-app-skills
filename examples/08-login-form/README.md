# Login form

Module: [login-form.js](../../skills/remote-focus/assets/login-form.js)

## Problem

The on-screen keyboard opens again and again while the user moves through the form. "Done" on the keyboard does nothing.

## Implementation

```html
<form id="login" autocomplete="off">
  <div id="email-box" class="field" tabindex="-1" role="button" aria-label="E-mail">
    <input id="email" type="email" tabindex="-1">
  </div>
  <div id="password-box" class="field" tabindex="-1" role="button" aria-label="Password">
    <input id="password" type="password" tabindex="-1">
  </div>
  <button id="submit" type="button" tabindex="-1">Sign in</button>
  <p id="message" role="alert"></p>
</form>
```

```js
var $ = function (id) { return document.getElementById(id); };
var required = function (value) { return value ? null : 'Please fill in this field'; };

var form = TVSkills.createLoginForm({
  document: document,
  fields: [
    { name: 'email', box: $('email-box'), input: $('email'), validate: required },
    { name: 'password', box: $('password-box'), input: $('password'), validate: required }
  ],
  submitButton: $('submit'),
  onSubmit: function (values, done) {
    http.request({ method: 'POST', url: '/login', body: values }, function (error, response) {
      done(error);
      if (error) { $('message').textContent = 'E-mail or password is wrong.'; return; }
      openHome(response.data);
    });
  },
  onError: function (errors) { $('message').textContent = errors.email || errors.password || ''; }
});
form.focusFirst();

document.addEventListener('keydown', function (event) {
  if (form.handleAction(keys.actionFor(event))) { return; }   // no preventDefault() here
  handleOtherKeys(event);
}, false);
```

## Explanation

- Both TVs open the keyboard when an `<input>` gets the focus. So the arrows move between the boxes, and only OK puts the focus into the input.
- Samsung's keyboard sends 65376 for "Done" and 65385 for "Cancel". `tv-keys.js` maps both.
- LG sends no `keydown` for letters from its keyboard. The values are read when the form is submitted.
- `preventDefault()` on keys of an input breaks the Samsung keyboard.

## Platform compatibility

| Platform | Notes |
|---|---|
| Samsung Tizen TV | 2.3 and later |
| LG webOS TV | 1.x and later. The keyboard covers the lower half: place fields in the upper half |

## Common mistakes

- `autofocus` on an input: the keyboard covers the page before the user has seen it.
- Asking for a long password with a remote. Offer a code or QR code for the phone instead.
- Saving the password in `localStorage`.
- Sending the form twice, because OK repeats while it is held.

## Testing

1. Move through the form: the keyboard must stay closed.
2. OK on a field, type, "Done": the focus goes on. "Cancel": it stays.
3. Empty fields, wrong password, no network.
4. Back: first closes the keyboard, then leaves the page.
5. LG: click a field with the pointer.

## Verification status

Module: unit tests with a simulated DOM. Keyboard key codes: compared with Samsung's documentation. The on-screen keyboards were not tested on a TV. The page code above is illustrative: functions such as `showError` belong to your app.

Sources:

- https://developer.samsung.com/smarttv/develop/guides/user-interaction/keyboardime.html
- https://webostv.developer.lge.com/develop/guides/virtual-keyboard
