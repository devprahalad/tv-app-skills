# Text input, on-screen keyboards and login forms

Last verified: 2026-12-26.

## The main problem

Both platforms open their keyboard when an `<input>` gets focus. If arrow keys move focus from input to
input, the keyboard opens at every step. Give each field a focusable **box**. Navigation focuses the box.
OK or a click focuses the input inside it.

```html
<div id="email-box" class="field" tabindex="-1" role="button" aria-label="E-mail">
  <input id="email" type="email" tabindex="-1" autocomplete="off">
</div>
```

[../assets/login-form.js](../assets/login-form.js) implements this, moves to the next field on Done and
clears the password after a successful login.

```js
var form = TVSkills.createLoginForm({
  document: document,
  fields: [
    { name: 'email', box: byId('email-box'), input: byId('email'),
      validate: function (value) { return /.+@.+/.test(value) ? null : 'Enter your e-mail address'; } },
    { name: 'password', box: byId('password-box'), input: byId('password') }
  ],
  submitButton: byId('sign-in'),
  onSubmit: function (values, done) {
    http.request({ method: 'POST', url: '/session', body: values }, function (error) {
      done(error ? { password: 'E-mail or password is wrong' } : null);
    });
  },
  onError: showFieldErrors
});
```

Samsung also offers a manifest switch. With it, script focus no longer opens the keyboard, only OK or a
click does:

```xml
<tizen:metadata key="http://samsung.com/tv/metadata/use.keypad.without.useraction" value="false"/>
```

LG has no such switch: its keyboard cannot be disabled. The box pattern works on both.

## Differences

| | Samsung | LG |
|---|---|---|
| Position | full-width panel; floating style from Tizen 6.5 (`use.conformant` = `floating`) | bottom third of the screen, full width |
| Done / Cancel | keydown 65376 / 65385 | no key; the input loses focus |
| Characters | keydown with `keyCode` 229 | no keydown for characters |
| Reading text | `input` event and `input.value` | `input` event and `input.value` |
| Layout | QWERTY; ABC style from Tizen 6.5 for types other than email and password | depends on `type`: text, number, url |
| Up on the top row | up to Tizen 5.5 only sends Up; from Tizen 6.0 closes the keyboard and sends Cancel | closes nothing |
| Open/close event | none; watch focus, Done and Cancel | `keyboardStateChange` from webOS TV 3.0 |

- **LG voice button:** the keyboard disappears for a moment while the voice screen opens, and
  `keyboardStateChange` reports `visibility: false`. Do not blur the input on that event.
- **LG layout:** leave free space of one third of the screen height below every field.
- **Samsung password:** with `minlength` the Done key stays disabled until the text is long enough.
- **Samsung `<form>`:** inside a form the key shows "Go" instead of "Done".

## Rules for keydown listeners

- Return early while an input has focus. Do not call `preventDefault()` on its keydown or keypress.
- Do not validate or search on keydown. Use `input`, with a delay of about 300 ms for search.
- Left and right belong to the caret while the user is typing.
- Digits belong to the text. Switch channel numbers and other shortcuts off until Done, Cancel or Back.

## Make typing rare

Typing an e-mail address and a password with a D-pad takes a minute or more. Offer a better way first:

1. **Second screen:** show a short code and a QR code, let the user sign in on a phone, and poll your
   backend ([OAuth 2.0 Device Authorization Grant, RFC 8628](https://www.rfc-editor.org/rfc/rfc8628)).
   Respect the server's `interval` and stop polling when the page closes or the code expires.
2. Keep the session alive with refresh tokens, so users sign in once per device.
3. Offer the e-mail address from the last login. Never store the password.

Cookies do not work in packaged apps, because they run from `file://`. Send the token in a header and keep
it in `localStorage`. Treat it as readable by anyone with access to the device: make it revocable and
short-lived.

## Testing

| Where | What it shows |
|---|---|
| Desktop browser | focus order, validation, error handling |
| Samsung emulator | not reliable for the IME: Samsung lists it as a limitation |
| TV | keyboard position, Done and Cancel, layout, typing with a USB keyboard |

## Sources

- https://developer.samsung.com/smarttv/develop/guides/user-interaction/keyboardime.html
- https://webostv.developer.lge.com/develop/guides/virtual-keyboard
- https://webostv.developer.lge.com/develop/references/webos-event
- https://developer.samsung.com/smarttv/develop/getting-started/using-sdk/tv-emulator/emulator-limitations.html
