// Encode plain text before inserting it into HTML templates.
function hcEscape(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, function(c) {
    return {'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c];
  });
}

function hcSafeUrl(value, imageOnly) {
  try {
    if (!String(value || '').trim()) return '';
    var url = new URL(String(value || ''), window.location.origin);
    if (!/^https?:$/.test(url.protocol) || url.username || url.password) return '';
    if (imageOnly && url.origin !== window.location.origin && url.origin !== 'https://res.cloudinary.com') return '';
    return url.href;
  } catch (_) { return ''; }
}
function hcImageUrl(value) { return hcEscape(hcSafeUrl(value, true)); }

// Rebuild rich blog content using a small, explicit set of elements/attributes.
// Untrusted attributes, event handlers, SVG, frames and styles are never copied.
function hcSanitizeHTML(value) {
  var source = document.createElement('template');
  source.innerHTML = String(value || '');
  var output = document.createElement('div');
  var allowed = new Set('P BR STRONG B EM I U S H1 H2 H3 H4 H5 H6 UL OL LI BLOCKQUOTE PRE CODE HR A IMG FIGURE FIGCAPTION TABLE THEAD TBODY TR TH TD DIV SPAN'.split(' '));
  var discard = new Set('SCRIPT STYLE IFRAME OBJECT EMBED SVG MATH TEMPLATE FORM INPUT BUTTON TEXTAREA SELECT LINK META BASE'.split(' '));
  function copy(node, parent) {
    if (node.nodeType === 3) { parent.appendChild(document.createTextNode(node.textContent)); return; }
    if (node.nodeType !== 1 || discard.has(node.tagName)) return;
    if (!allowed.has(node.tagName)) {
      Array.from(node.childNodes).forEach(function(child) { copy(child, parent); });
      return;
    }
    var clean = document.createElement(node.tagName.toLowerCase());
    if (node.tagName === 'A') {
      var href = hcSafeUrl(node.getAttribute('href'), false);
      if (href) clean.setAttribute('href', href);
      clean.setAttribute('rel', 'noopener noreferrer');
    }
    if (node.tagName === 'IMG') {
      var src = hcSafeUrl(node.getAttribute('src'), true);
      if (!src) return;
      clean.setAttribute('src', src);
      clean.setAttribute('alt', node.getAttribute('alt') || '');
      clean.setAttribute('loading', 'lazy');
    }
    Array.from(node.childNodes).forEach(function(child) { copy(child, clean); });
    parent.appendChild(clean);
  }
  Array.from(source.content.childNodes).forEach(function(node) { copy(node, output); });
  return output.innerHTML;
}

// Dynamic IDs are data, never JavaScript source in an onclick attribute.
document.addEventListener('click', async function(event) {
  var button = event.target.closest('[data-hc-action]');
  if (!button) return;
  var actions = {
    saveUserRole: function(id) { return window.saveUserRole(id); },
    resetUserPassword: function(id) { return window.resetUserPassword(id); },
    moderateReview: function(id, status) { return moderateReview(id, status); },
    moderateGallery: function(id, status) { return moderateGallery(id, status); },
    editBlogPost: function(id) { return editBlogPost(id); },
    deleteBlogPost: function(id) { return deleteBlogPost(id); },
    deleteComment: function(id) { return deleteComment(id); },
    openBlogPost: function(id) { return openBlogPost(id); }
  };
  var action = actions[button.dataset.hcAction];
  if (!action) return;
  event.preventDefault();
  button.disabled = true;
  try { await action(button.dataset.id, button.dataset.status); }
  catch (error) { alert('Radnja nije uspela. ' + error.message); }
  finally { button.disabled = false; }
});
