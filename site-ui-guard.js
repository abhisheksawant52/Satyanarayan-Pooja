function isEditableContent(target) {
  return target instanceof Element && Boolean(target.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]'));
}

document.addEventListener('copy', event => {
  if (!isEditableContent(event.target)) event.preventDefault();
});

document.addEventListener('cut', event => {
  if (!isEditableContent(event.target)) event.preventDefault();
});

document.addEventListener('contextmenu', event => {
  if (!isEditableContent(event.target)) event.preventDefault();
});

document.addEventListener('keydown', event => {
  if ((event.ctrlKey || event.metaKey) && ['c', 'x'].includes(event.key.toLowerCase()) && !isEditableContent(event.target)) {
    event.preventDefault();
  }
});
