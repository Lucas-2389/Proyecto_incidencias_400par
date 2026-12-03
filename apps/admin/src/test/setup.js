import '@testing-library/jest-dom/vitest';
import { configure } from '@testing-library/react';

// Keep async assertions bounded while allowing slower development machines.
configure({ asyncUtilTimeout: 5000 });

// jsdom has no native modal implementation; exercise its open/close lifecycle.
if (!HTMLDialogElement.prototype.showModal) HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
if (!HTMLDialogElement.prototype.close) HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); this.dispatchEvent(new Event('close')); };
