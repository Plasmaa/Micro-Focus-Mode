let isFocusModeActive = false;
let overlay = null;
let currentFocusedElement = null;
let originalStyles = new Map();

function createOverlay() {
  if (!document.querySelector('.micro-focus-overlay')) {
    overlay = document.createElement('div');
    overlay.className = 'micro-focus-overlay';
    document.body.appendChild(overlay);

    // Click on overlay to exit
    overlay.addEventListener('click', () => {
      deactivateFocusMode();
    });
  } else {
    overlay = document.querySelector('.micro-focus-overlay');
  }
}

function getTargetElement() {
  // Special handling for Google Docs
  if (window.location.hostname.includes('docs.google.com')) {
    const docsEditor = document.querySelector('.kix-appview-editor');
    if (docsEditor) return docsEditor;
  }

  let active = document.activeElement;

  // If we are in the top frame and the active element is an iframe, 
  // we should check if this iframe is part of a dialog/compose window (like in Gmail)
  // and highlight the CONTAINER instead of the iframe, to avoid stacking context issues.
  if (active && active.tagName === 'IFRAME') {
    let parent = active.parentElement;
    while (parent) {
      // Check for Gmail compose window (.aoI) or generic dialogs
      if (parent.getAttribute('role') === 'dialog' || parent.classList.contains('aoI') || parent.classList.contains('M9')) {
        return parent;
      }
      parent = parent.parentElement;
    }
    // If no dialog found, return the iframe itself
    return active;
  }

  // If body is active, try to find a contenteditable
  if (active === document.body) {
    const contentEditable = document.querySelector('[contenteditable="true"]');
    if (contentEditable) return contentEditable;

    // If we are in an iframe and the body is the target, return null to avoid double overlay
    // (Let the parent frame handle the highlighting of the iframe)
    if (window.self !== window.top) {
      return null;
    }

    return null;
  }

  // Check if the active element is inside a dialog (for non-iframe cases)
  let parent = active.parentElement;
  while (parent && parent !== document.body) {
    if (parent.getAttribute('role') === 'dialog' || parent.classList.contains('aoI')) {
      return parent;
    }
    parent = parent.parentElement;
  }

  return active;
}

function activateFocusMode() {
  const target = getTargetElement();

  if (!target) return;

  // Check if it's a valid input type OR a container we identified
  const isValidInput =
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.isContentEditable ||
    target.classList.contains('kix-appview-editor') ||
    target.tagName === 'IFRAME' ||
    target.getAttribute('role') === 'dialog' ||
    target.classList.contains('aoI') ||
    target.classList.contains('M9');

  if (!isValidInput) {
    return;
  }

  createOverlay();

  currentFocusedElement = target;
  isFocusModeActive = true;

  // Store original styles
  const computedStyle = window.getComputedStyle(target);
  originalStyles.set(target, {
    position: target.style.position,
    zIndex: target.style.zIndex,
    transform: target.style.transform,
    transition: target.style.transition
  });

  // Ensure positioning allows z-index to work
  if (computedStyle.position === 'static') {
    target.style.position = 'relative';
  }

  target.classList.add('micro-focus-highlight');
  overlay.classList.add('active');

  // Add ESC listener
  document.addEventListener('keydown', handleEscKey);
}

function deactivateFocusMode() {
  if (!isFocusModeActive) return;

  if (currentFocusedElement) {
    currentFocusedElement.classList.remove('micro-focus-highlight');

    // Restore styles
    const saved = originalStyles.get(currentFocusedElement);
    if (saved) {
      currentFocusedElement.style.position = saved.position;
      currentFocusedElement.style.zIndex = saved.zIndex;
      currentFocusedElement.style.transform = saved.transform;
      currentFocusedElement.style.transition = saved.transition;
    }
    originalStyles.delete(currentFocusedElement);
    currentFocusedElement = null;
  }

  if (overlay) {
    overlay.classList.remove('active');
  }

  isFocusModeActive = false;
  document.removeEventListener('keydown', handleEscKey);
}

function handleEscKey(e) {
  if (e.key === 'Escape') {
    deactivateFocusMode();
  }
}

function toggleFocusMode() {
  if (isFocusModeActive) {
    deactivateFocusMode();
  } else {
    activateFocusMode();
  }
}

// Listen for custom event from background/popup (via executeScript)
document.addEventListener('micro-focus-toggle', () => {
  toggleFocusMode();
});

// Also keep the runtime listener just in case, though we are moving to executeScript for broadcasting
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'toggle_focus') {
    toggleFocusMode();
  }
});

// Initialize
createOverlay();
