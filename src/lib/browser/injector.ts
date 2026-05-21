// Inspector script injected into the browser webview
export const INSPECTOR_SCRIPT = `
(function() {
  if (window.__vibeInspectorActive) return;
  window.__vibeInspectorActive = true;

  let hoveredEl = null;

  function getUniqueSelector(el) {
    if (el.id) return '#' + el.id;
    var parts = [];
    var current = el;
    while (current && current.nodeType === Node.ELEMENT_NODE && current !== document.body) {
      var selector = current.tagName.toLowerCase();
      if (current.id) {
        selector = '#' + current.id;
        parts.unshift(selector);
        break;
      }
      if (current.className && current.className.baseVal !== undefined) {
        var classes = current.className.baseVal.split(' ').filter(function(c) { return c && !c.includes(':'); });
        if (classes.length) selector += '.' + classes.join('.');
      } else if (current.classList) {
        var classes = Array.from(current.classList).filter(function(c) { return c && !c.includes(':'); });
        if (classes.length) selector += '.' + classes.join('.');
      }
      var parent = current.parentNode;
      if (parent && parent.children) {
        var siblings = Array.from(parent.children).filter(function(s) { return s.tagName === current.tagName; });
        if (siblings.length > 1) {
          var idx = Array.from(parent.children).indexOf(current) + 1;
          selector += ':nth-child(' + idx + ')';
        }
      }
      parts.unshift(selector);
      current = parent;
    }
    return parts.join(' > ');
  }

  function getComputedStyleSubset(el) {
    var cs = window.getComputedStyle(el);
    return {
      color: cs.color,
      backgroundColor: cs.backgroundColor,
      fontSize: cs.fontSize,
      fontWeight: cs.fontWeight,
      fontFamily: cs.fontFamily,
      margin: cs.margin,
      padding: cs.padding,
      display: cs.display,
      flexDirection: cs.flexDirection,
      width: cs.width,
      height: cs.height,
      borderRadius: cs.borderRadius,
      border: cs.border
    };
  }

  document.addEventListener('mouseover', function(e) {
    if (hoveredEl) {
      hoveredEl.style.outline = '';
      hoveredEl.style.outlineOffset = '';
    }
    hoveredEl = e.target;
    if (hoveredEl && hoveredEl.style) {
      hoveredEl.style.outline = '2px solid #7C3AED';
      hoveredEl.style.outlineOffset = '2px';
      hoveredEl.style.cursor = 'crosshair';
    }
  }, true);

  document.addEventListener('mouseout', function(e) {
    if (hoveredEl && hoveredEl.style) {
      hoveredEl.style.outline = '';
      hoveredEl.style.outlineOffset = '';
    }
  }, true);

  document.addEventListener('click', function(e) {
    e.preventDefault();
    e.stopPropagation();
    var el = e.target;
    if (!el || !el.tagName) return;
    var info = {
      tag: el.tagName.toLowerCase(),
      id: el.id || null,
      classes: el.classList ? Array.from(el.classList) : [],
      selector: getUniqueSelector(el),
      text: el.innerText ? el.innerText.slice(0, 300) : null,
      innerHTML: el.innerHTML ? el.innerHTML.slice(0, 600) : null,
      rect: el.getBoundingClientRect(),
      computedStyles: getComputedStyleSubset(el),
      attributes: el.attributes ? Object.fromEntries(Array.from(el.attributes).map(function(a) { return [a.name, a.value]; })) : {},
      href: el.href || (el.closest && el.closest('a') ? el.closest('a').href : null)
    };
    // Post message to parent Tauri window
    try {
      window.parent.postMessage({ type: 'vibe-element-selected', data: info }, '*');
    } catch(e) {}
    try {
      window.ipc.postMessage(JSON.stringify({ type: 'element-selected', data: info }));
    } catch(e) {}
  }, true);

  console.log('[VibeTerminal] Inspector active');
})();
`;

export const REMOVE_INSPECTOR_SCRIPT = `
(function() {
  window.__vibeInspectorActive = false;
  var els = document.querySelectorAll('*');
  for (var i = 0; i < els.length; i++) {
    if (els[i].style) {
      els[i].style.outline = '';
      els[i].style.outlineOffset = '';
      els[i].style.cursor = '';
    }
  }
})();
`;
