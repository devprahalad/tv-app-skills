'use strict';
// Just enough DOM for logic tests. Layout and real focus are covered by tests/browser.
class FakeEventTarget {
  constructor() { this._listeners = []; }
  addEventListener(type, fn, opts) { this._listeners.push({ type, fn, opts }); }
  removeEventListener(type, fn) {
    const i = this._listeners.findIndex((l) => l.type === type && l.fn === fn);
    if (i >= 0) this._listeners.splice(i, 1);
  }
  emit(type, props) {
    const event = Object.assign({ type, target: this, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } }, props);
    this._listeners.filter((l) => l.type === type).forEach((l) => l.fn.call(this, event));
    return event;
  }
  listenerCount(type) { return this._listeners.filter((l) => !type || l.type === type).length; }
}

class FakeElement extends FakeEventTarget {
  constructor(tagName, ownerDocument) {
    super();
    this.tagName = String(tagName || 'div').toUpperCase();
    this.ownerDocument = ownerDocument || null;
    this.childNodes = [];
    this.parentNode = null;
    this.style = {};
    this.attributes = {};
    this.className = '';
    this.textContent = '';
  }
  get firstChild() { return this.childNodes[0] || null; }
  get children() { return this.childNodes; }
  appendChild(node) {
    if (node.parentNode) node.parentNode.removeChild(node);
    node.parentNode = this;
    this.childNodes.push(node);
    return node;
  }
  removeChild(node) {
    const i = this.childNodes.indexOf(node);
    if (i < 0) throw new Error('NotFoundError');
    this.childNodes.splice(i, 1);
    node.parentNode = null;
    return node;
  }
  setAttribute(k, v) { this.attributes[k] = String(v); if (k === 'src') this.src = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attributes, k) ? this.attributes[k] : null; }
  removeAttribute(k) { delete this.attributes[k]; if (k === 'src') this.src = ''; }
  focus() { if (this.ownerDocument) this.ownerDocument.activeElement = this; this.emit('focus'); }
  blur() { if (this.ownerDocument && this.ownerDocument.activeElement === this) this.ownerDocument.activeElement = null; this.emit('blur'); }
}

class FakeDocument extends FakeEventTarget {
  constructor() { super(); this.created = 0; this.activeElement = null; this.hidden = false; }
  createElement(tag) { this.created += 1; return new FakeElement(tag, this); }
}
module.exports = { FakeEventTarget, FakeElement, FakeDocument };
