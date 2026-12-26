/* ===== Joyce Lee: main script =====
   Content comes from data/projects.json (edited with the built-in editor).
   data/images.json lists the web-sized copies made by scripts/build-images.py.
   Anything not listed there is shown from its original file. */

(function () {
  'use strict';

  // The drawing behind each project's picture. Shown by the cut line on a card and by
  // the Drawings view. A new project without one here simply shows its picture.
  // [file name starts with, how it sits in the frame, which part shows, paper colour]
  var DRAWINGS = {
    'mosaics-of-urban-giardino': ['section-bb', 'cover', '30% 50%'],
    'syraka': ['masterplan-final-review', 'cover', '50% 50%'],
    'mycocycle-studio': ['render-exterior', 'cover', '40% 50%'],
    'lucys-room': ['long-section', 'cover', '50% 50%'],
    'south-west-campus': ['elevation-void-bottom', 'contain', '50% 50%', '#efebe0'],
    'residential-works': ['dower-cottage-elevation-1', 'contain', '50% 50%'],
    'waterway-bridge': ['masterplan', 'cover', '50% 50%']
  };

  // Each project's sky, sampled from its own drawings
  var SKY = {
    'mosaics-of-urban-giardino': '#f2b33d',
    'syraka': '#86afd6',
    'mycocycle-studio': '#ddafa6',
    'lucys-room': '#bcaad6',
    'south-west-campus': '#de7f62',
    'residential-works': '#c6d39b',
    'waterway-bridge': '#c4dde9'
  };
  var SPARE_SKIES = ['#e9c46a', '#9cc3c0', '#e0a48b', '#b3c58c'];

  /* The street: a cut-out drawing of each project on one ground line.
     w, ih: file size. h: drawn height. g: where the ground falls in the file (0 top, 1 bottom).
     land: the ground the walker follows [x, y]. sea: he takes the boat from here on. */
  var STREET = {
    'mosaics-of-urban-giardino': { img: 'mosaics', w: 2400, ih: 1350, h: 113, g: 0.64, soil: '#858584', land: [[0, 0.667], [0.78, 0.655], [0.83, 0.585], [1, 0.585]] },
    'syraka': { img: 'syraka', w: 3200, ih: 1223, h: 80, g: 0.63, soil: '#925e40', land: [[0, 0.387], [0.11, 0.405], [0.3, 0.45], [0.36, 0.585], [0.44, 0.652], [0.835, 0.652], [0.87, 0.69], [1, 0.69]], sea: 0.86 },
    'mycocycle-studio': { img: 'mycocycle', w: 2400, ih: 1376, h: 129, g: 0.785, soil: '#6f594b', land: [[0, 0.63], [0.085, 0.645], [0.13, 0.805], [0.9, 0.805], [0.96, 0.782], [1, 0.782]] },
    'lucys-room': { img: 'lucys', w: 2188, ih: 713, h: 78, g: 0.665, soil: '#b5ae83', land: [[0, 0.665], [1, 0.665]] },
    'south-west-campus': { img: 'campus-0', w: 2000, ih: 1142, h: 128, g: 0.71, soil: '#f1ece2', land: [[0, 0.71], [1, 0.71]] },
    'residential-works': { img: 'residential', w: 2400, ih: 1679, h: 88, g: 0.56, soil: '#fcfcfc', land: [[0, 0.57], [1, 0.57]] },
    'waterway-bridge': { img: 'bridge', w: 1722, ih: 1387, h: 118, g: 0.7, soil: '#3e443f', land: [[0, 0.71], [1, 0.71]], sea: 0 }
  };
  var BOAT = '<svg viewBox="0 0 120 44" aria-hidden="true"><path d="M4 14 34 22 60 2 86 22 116 14 94 42H26Z" fill="#fff" stroke="#241c19" stroke-width="3" stroke-linejoin="round"/><path d="M34 22 60 42 86 22" fill="none" stroke="#241c19" stroke-width="2"/></svg>';

  var images = {};

  function byId(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function editing() { return document.body.classList.contains('edit-mode'); }
  function plain(meta) { return (meta || '').split(/\s*·\s*/).join(', '); }
  function link(slug) { return 'project.html?slug=' + encodeURIComponent(slug); }

  window.PortfolioApp = {
    data: null,

    // Shows the last copy at once (so pages open without a blank), then checks for a newer one
    loadData: function () {
      var self = this;
      var admin = window.location.search.indexOf('admin') !== -1;
      var shown = null;
      try {
        var saved = !admin && JSON.parse(sessionStorage.getItem('works'));
        if (saved) {
          images = saved.images;
          self.data = saved.data;
          shown = JSON.stringify(saved);
          self.render();
        }
      } catch (e) {}
      var get = function (url) {
        return fetch(url).then(function (r) { if (!r.ok) throw new Error(url); return r.json(); });
      };
      return Promise.all([
        get('./data/projects.json?v=' + Date.now()),
        get('./data/images.json').catch(function () { return {}; })
      ]).then(function (res) {
        var fresh = JSON.stringify({ data: res[0], images: res[1] });
        if (fresh !== shown) {
          images = res[1];
          self.data = res[0];
          self.render();
          try { sessionStorage.setItem('works', fresh); } catch (e) {}
        }
        return self.data;
      }).catch(function (err) {
        console.error(err);
        if (!self.data) self.showLoadError();
      });
    },

    showLoadError: function () {
      var box = byId('project-content') || byId('projects-grid') || byId('about-content');
      if (box) box.innerHTML = '<div class="notice"><h1>The projects did not load</h1><p>Check your connection, then <a href="">reload the page</a>.</p></div>';
    },

    // Kept for the editor
    revealPage: function () {},

    render: function () {
      if (!this.data) return;
      this.renderHomepage();
      this.renderProjectPage();
      this.renderAboutPage();
    },

    sky: function (slug) {
      if (SKY[slug]) return SKY[slug];
      var i = this.data.projects.findIndex(function (p) { return p.slug === slug; });
      return SPARE_SKIES[Math.max(i, 0) % SPARE_SKIES.length];
    },

    find: function (slug) {
      return this.data.projects.filter(function (p) { return p.slug === slug; })[0] || null;
    },

    // <img> attributes for the right size of an image
    source: function (src, sizes) {
      var m = images[src];
      if (!m) return 'src="' + this.escapeHtml(src) + '"';
      var big = Math.min(m.w, 2000);
      var small = Math.min(m.w, 900);
      return 'src="' + m.b + '-s.webp" srcset="' + m.b + '-s.webp ' + small + 'w' +
        (big > small ? ', ' + m.b + '-l.webp ' + big + 'w' : '') + '" sizes="' + sizes + '" width="' + m.w + '" height="' + m.h + '"';
    },

    full: function (src) { return images[src] ? images[src].b + '-l.webp' : src; },

    ratio: function (img) {
      var a = img.aspectRatio;
      if (a && a !== 'original' && /^\d+\s*\/\s*\d+$/.test(a)) {
        var p = a.split('/');
        return p[0] / p[1];
      }
      var m = images[img.src];
      return m ? m.w / m.h : 4 / 3;
    },

    drawingFor: function (p) {
      var d = DRAWINGS[p.slug];
      if (!d) return null;
      var img = p.images.filter(function (i) { return i.src && i.src.split('/').pop().indexOf(d[0]) === 0; })[0];
      return img ? { src: img.src, fit: d[1], at: d[2], paper: d[3] || '#fff' } : null;
    },

    // ---------- Home ----------
    renderHomepage: function () {
      var grid = byId('projects-grid');
      if (!grid) return;
      var self = this;
      var site = this.data.site;
      var list = this.data.projects;
      byId('site-title').textContent = site.title;
      byId('site-subtitle').textContent = plain(site.subtitle);
      byId('site-tagline').textContent = site.tagline;
      if (editing()) byId('site-subtitle').textContent = site.subtitle;
      var years = list.map(function (p) { return +(/\b(20\d\d)\b/.exec(p.cardMeta) || [])[1]; }).filter(Boolean);
      byId('project-count').textContent = list.length + ' projects' + (years.length ? ', ' + Math.min.apply(0, years) + '–' + Math.max.apply(0, years) : '');

      grid.innerHTML = '';
      list.forEach(function (p, i) {
        var last = i === list.length - 1 && i % 2 === 0;
        var sizes = '(max-width: 760px) 300px, ' + (last ? '92vw' : '46vw');
        var d = self.drawingFor(p);
        // a wide drawing is cropped by its frame, so ask for a file wide enough to stay sharp
        var spread = d && d.fit === 'cover' && images[d.src] ? Math.max(1, images[d.src].w / images[d.src].h / (last ? 2.2 : 4 / 3)) : 1;
        var dSizes = '(max-width: 760px) ' + Math.round(300 * spread) + 'px, ' + Math.round((last ? 92 : 46) * spread) + 'vw';
        var card = document.createElement('a');
        card.href = link(p.slug);
        card.className = 'project-card';
        card.setAttribute('data-slug', p.slug);
        card.innerHTML = '<div class="project-card__image">' +
          (p.thumbnail ? '<img ' + self.source(p.thumbnail, sizes) + ' alt=""' + (i > 1 ? ' loading="lazy"' : '') + self.buildFramingStyleAttr(p.thumbnailFraming) + '>' : '') +
          (d ? '<img class="drawing" ' + self.source(d.src, dSizes) + ' alt="" loading="lazy" style="object-fit:' + d.fit + ';object-position:' + d.at + ';background:' + d.paper + '"><span class="cut"></span>' : '') +
          '</div><h3 class="project-card__title"></h3><p class="project-card__type"></p><p class="project-card__meta"></p>';
        card.querySelector('h3').textContent = p.title;
        card.querySelector('.project-card__type').textContent = p.type;
        card.querySelector('.project-card__meta').textContent = plain(p.cardMeta);
        grid.appendChild(card);
        if (d) self.wireCut(card.querySelector('.project-card__image'));
      });
      this.wireViews();
      if (!editing()) Strip.build(this);
    },

    // Move across a picture and it is cut like a section: the drawing shows behind the line
    wireCut: function (frame) {
      frame.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse' || editing() || byId('projects-grid').getAttribute('data-view') !== 'images') return;
        var r = frame.getBoundingClientRect();
        frame.classList.add('is-cut');
        frame.style.setProperty('--cut', clamp((e.clientX - r.left) / r.width * 100, 0, 100) + '%');
      });
      frame.addEventListener('pointerleave', function () {
        frame.classList.remove('is-cut');
        frame.style.removeProperty('--cut');
      });
    },

    wireViews: function () {
      var grid = byId('projects-grid');
      var buttons = document.querySelectorAll('.views [data-view]');
      function show(v) {
        grid.setAttribute('data-view', v);
        buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-view') === v)); });
      }
      buttons.forEach(function (b) {
        b.onclick = function () {
          var was = grid.getAttribute('data-view'), to = b.getAttribute('data-view');
          if (was !== 'list' && to !== 'list' && was !== to) {
            // one cut line travels across the whole page, left column then right (and back)
            grid.setAttribute('data-sweep', to);
            clearTimeout(grid.sweep);
            grid.sweep = setTimeout(function () { grid.removeAttribute('data-sweep'); }, 900);
          }
          show(to);
          try { sessionStorage.setItem('view', b.getAttribute('data-view')); } catch (e) {}
        };
      });
      var v = 'images';
      try { v = sessionStorage.getItem('view') || v; } catch (e) {}
      show(editing() ? 'images' : v);
    },

    // ---------- Project ----------
    renderProjectPage: function () {
      var box = byId('project-content');
      if (!box) return;
      var self = this;
      var slug = window.previewSlug || new URLSearchParams(window.location.search).get('slug');
      var p = slug && this.find(slug);
      if (!p) {
        box.innerHTML = '<div class="container notice"><h1>No project here</h1><p>That link does not match a project. <a href="index.html#projects">See all projects</a></p></div>';
        return;
      }
      if (!window.previewSlug) document.title = p.title + ', Joyce Lee';
      var esc = this.escapeHtml.bind(this);
      this.gallery = p.images.filter(function (i) { return i.src; }).map(function (i) { return { src: i.src, caption: i.caption || '' }; });
      var lead = p.images.filter(function (i) { return i.src && i.src === p.thumbnail; })[0];
      var inSet = this.gallery.some(function (g) { return g.src === p.thumbnail; });
      if (p.thumbnail && !inSet) this.gallery.unshift({ src: p.thumbnail, caption: p.title });

      var html = '<div><div class="project-page__field" style="--sky:' + this.sky(p.slug) + '"><div class="container"><a class="project-page__back" href="index.html#projects">All projects</a>' +
        '<header class="project-page__head"><h1 class="project-page__title">' + esc(p.title) + '</h1>' +
        '<p class="project-page__type">' + esc(p.type) + '</p></header>';
      if (p.thumbnail) html += '<div class="project-page__lead">' + this.zoomable(p.thumbnail, lead && lead.caption || p.title, '92vw', '', ' fetchpriority="high"') + '</div>' +
        (lead && lead.caption && !editing() ? '<p class="project-page__caption">' + esc(lead.caption) + '</p>' : '');
      html += '</div></div><div class="container"><div class="project-page__header"><div class="project-page__text">';
      p.descriptions.forEach(function (d) { html += '<p class="project-page__description">' + d + '</p>'; });
      html += '</div><div class="project-page__meta">';
      p.meta.forEach(function (m) {
        html += '<div class="project-page__meta-item"><span class="label">' + esc(m.label) + '</span><span>' + esc(m.value) + '</span></div>';
      });
      html += '</div></div>';

      html += '<div class="views" id="set"><span class="views__count">' + this.gallery.length + ' drawings and images</span><div class="views__set" role="group" aria-label="View">' +
        '<button type="button" aria-pressed="true" data-set="full">Full size</button><button type="button" aria-pressed="false" data-set="overview">Overview</button></div></div>' +
        '<div class="sheets">' + this.gallery.map(function (g, i) {
          var m = images[g.src];
          return '<button type="button" data-zoom="' + i + '" style="--r:' + (m ? m.w / m.h : 1.33).toFixed(3) + '" aria-label="Enlarge: ' + self.escapeAttr(g.caption || 'drawing') + '"><img ' + self.source(g.src, '240px') + ' alt="" loading="lazy"></button>';
        }).join('') + '</div><div class="project-page__images">';

      // Visitors get the slider and the option picker in place of the loose images
      var skip = {};
      var swap = {};
      if (!editing()) {
        p.images.forEach(function (img, i) {
          if (img.type !== 'video' && !img.src) skip[i] = true;
          if (img.src && img.src === p.thumbnail) skip[i] = true;
          if (p.compare && img.src === p.compare.before) swap[i] = self.compareHtml(p.compare);
          if (p.compare && img.src === p.compare.after) skip[i] = true;
          if (p.options && p.options.images.indexOf(img.src) === 0) swap[i] = self.optionsHtml(p.options);
          else if (p.options && p.options.images.indexOf(img.src) > 0) skip[i] = true;
        });
      }
      var list = p.images.map(function (img, i) { return { img: img, i: i }; }).filter(function (o) { return !skip[o.i]; });
      for (var n = 0; n < list.length; n++) {
        var a = list[n];
        var b = list[n + 1];
        if (swap[a.i]) { html += swap[a.i]; continue; }
        if (a.img.layout === 'half' && b && b.img.layout === 'half' && !swap[b.i]) {
          html += '<div class="project-page__image-row">' + this.buildImageHtml(a.img, true, a.i) + this.buildImageHtml(b.img, true, b.i) + '</div>';
          n++;
        } else {
          html += this.buildImageHtml(a.img, false, a.i);
        }
      }
      html += '</div>';

      var at = this.data.projects.indexOf(p);
      var next = this.data.projects[(at + 1) % this.data.projects.length];
      var st = STREET[next.slug];
      html += '</div><a class="next" href="' + link(next.slug) + '" data-slug="' + next.slug + '" style="--sky:' + this.sky(next.slug) + '"><div class="container next__text"><p>Next project</p><h2>' + esc(next.title) + '</h2><p>' + esc(plain(next.cardMeta)) + '</p></div>' +
        (st ? '<div class="next__street" style="--w:' + (st.h * st.w / st.ih).toFixed(1) + ';--h:' + st.h + ';--g:' + st.g + ';--soil:' + st.soil + '"><img src="assets/street/' + st.img + '.webp" alt="" loading="lazy"></div>'
          : next.thumbnail ? '<div class="next__image"><img ' + this.source(next.thumbnail, '92vw') + ' alt="" loading="lazy"></div>' : '') + '</a></div>';
      box.innerHTML = html;
      this.wireProject(box);
    },

    zoomable: function (src, caption, sizes, style, extra) {
      var n = this.gallery.findIndex(function (g) { return g.src === src; });
      return '<button type="button" class="zoom" data-zoom="' + n + '" aria-label="Enlarge: ' + this.escapeAttr(caption || 'drawing') + '"><img ' + this.source(src, sizes) + ' alt="' + this.escapeAttr(caption) + '"' + (style ? ' style="' + style + '"' : '') + (extra || ' loading="lazy"') + '></button>';
    },

    escapeAttr: function (s) { return this.escapeHtml(s).replace(/"/g, '&quot;'); },

    buildImageHtml: function (img, isHalf, index) {
      var cap = img.caption ? '<figcaption class="project-page__caption">' + this.escapeHtml(img.caption) + '</figcaption>' : '<figcaption class="project-page__caption project-page__caption--empty"></figcaption>';
      var open = '<figure class="project-page__figure';
      if (img.type === 'video') {
        var id = this.escapeAttr(img.youtubeId);
        return open + '" data-image-index="' + index + '"><div class="project-page__image video"><button type="button" data-video="' + id + '">' +
          '<img ' + this.source('projects/syraka/porto-piccolo-ruins-mpx6ucva.png', '92vw') + ' alt="" loading="lazy" style="object-position:50% 62%"><span>Play the film</span></button></div>' + cap + '</figure>';
      }
      var r = this.ratio(img);
      var tall = !isHalf && r < 1.15;
      var fit = img.fit || (img.aspectRatio === 'original' ? 'contain' : 'cover');
      return open + (tall ? ' project-page__figure--tall' : '') + '" data-image-index="' + index + '" style="--r:' + r.toFixed(4) + '">' +
        '<div class="project-page__image" style="aspect-ratio:' + r.toFixed(4) + '">' +
        (img.src ? this.zoomable(img.src, img.caption, isHalf ? '(max-width: 760px) 300px, 48vw' : '(max-width: 760px) 440px, 92vw', 'object-fit:' + fit + ';object-position:' + this.escapeAttr(img.focal || '50% 50%')) : '<span>' + this.escapeHtml(img.caption) + '</span>') +
        '</div>' + cap + '</figure>';
    },

    compareHtml: function (c) {
      return '<figure class="compare project-page__figure--tall"><div class="compare__frame"><img ' + this.source(c.after, '92vw') + ' alt="' + this.escapeAttr(c.labels[1]) + '" loading="lazy">' +
        '<img class="compare__top" ' + this.source(c.before, '92vw') + ' alt="' + this.escapeAttr(c.labels[0]) + '" loading="lazy">' +
        '<span class="compare__tag compare__tag--a">' + this.escapeHtml(c.labels[0]) + '</span><span class="compare__tag compare__tag--b">' + this.escapeHtml(c.labels[1]) + '</span>' +
        '<div class="compare__line"></div>' +
        '<input type="range" min="0" max="100" value="50" step="0.5" aria-label="' + this.escapeAttr(c.labels[0] + ' or ' + c.labels[1]) + '"></div>' +
        '<figcaption class="project-page__caption">' + this.escapeHtml(c.caption) + '</figcaption></figure>';
    },

    optionsHtml: function (o) {
      var self = this;
      return '<figure class="options"><div class="options__frame">' + o.images.map(function (s, i) {
        return '<img ' + self.source(s, '92vw') + ' alt="' + self.escapeAttr(o.labels[i]) + '"' + (i ? '' : ' class="is-on"') + '>';
      }).join('') + '</div><div class="options__list" role="group" aria-label="Design options">' + o.labels.map(function (l, i) {
        return '<button type="button" aria-pressed="' + !i + '">' + self.escapeHtml(l) + '</button>';
      }).join('') + '</div><figcaption class="project-page__caption">' + this.escapeHtml(o.caption) + '</figcaption></figure>';
    },

    wireProject: function (box) {
      var gallery = this.gallery;
      var root = box.firstElementChild;
      var sets = box.querySelectorAll('[data-set]');
      sets.forEach(function (b) {
        b.addEventListener('click', function () {
          root.classList.toggle('is-overview', b.getAttribute('data-set') === 'overview');
          sets.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        });
      });
      box.querySelectorAll('[data-zoom]').forEach(function (b) {
        b.addEventListener('click', function () { if (!editing()) Viewer.open(gallery, +b.getAttribute('data-zoom'), b); });
      });
      box.querySelectorAll('[data-video]').forEach(function (b) {
        b.addEventListener('click', function () {
          if (editing()) return;
          var f = document.createElement('iframe');
          f.src = 'https://www.youtube-nocookie.com/embed/' + b.getAttribute('data-video') + '?autoplay=1';
          f.title = 'Film';
          f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
          f.allowFullscreen = true;
          b.replaceWith(f);
          f.focus();
        });
      });
      box.querySelectorAll('.compare__frame').forEach(function (f) {
        f.querySelector('input').addEventListener('input', function (e) { f.style.setProperty('--x', e.target.value + '%'); });
      });
      box.querySelectorAll('.options').forEach(function (o) {
        var pics = o.querySelectorAll('.options__frame img');
        var btns = o.querySelectorAll('button');
        btns.forEach(function (b, i) {
          b.addEventListener('click', function () {
            pics.forEach(function (x, j) { x.classList.toggle('is-on', i === j); });
            btns.forEach(function (x, j) { x.setAttribute('aria-pressed', String(i === j)); });
          });
        });
      });
    },

    renderAboutPage: function () {
      var container = document.getElementById('about-content');
      if (!container || !this.data.about) return;

      var about = this.data.about;
      var html = '';

      html += '<div class="container"><div class="about-page__intro">';
      html += '<div class="about-page__photo" id="about-photo">';
      if (about.photo) {
        html += '<img ' + this.source(about.photo, '(max-width: 760px) 92vw, 48vw') + ' alt="Pen drawings by ' + this.escapeAttr(about.name) + '"' + this.buildFramingStyleAttr(about.photoFraming) + '>';
      }
      html += '</div>';
      html += '<div class="about-page__bio">';
      html += '<h1 id="about-name">' + this.escapeHtml(about.name) + '</h1>';
      html += '<span class="label" id="about-title">' + this.escapeHtml(about.title) + '</span>';
      html += '<div id="about-bio" class="about-page__bio-text">' + this.formatBioHtml(about.bio) + '</div>';
      html += '<div class="about-page__contact">';
      html += '<a href="mailto:' + this.escapeHtml(about.email) + '" id="about-email">' + this.escapeHtml(about.email) + '</a>';
      html += '<a href="tel:' + this.escapeHtml(about.phone.replace(/\s/g, '').replace(/^0/, '+44')) + '" id="about-phone">' + this.escapeHtml(about.phone) + '</a>';
      if (about.linkedin) {
        var linkedinUrl = about.linkedin.replace(/^https?:\/\//, '');
        html += '<a href="https://' + this.escapeHtml(linkedinUrl) + '" id="about-linkedin" target="_blank" rel="noopener">' + this.escapeHtml(about.linkedin) + '</a>';
      }
      html += '</div></div></div>';

      var self = this;
      (about.sections || []).forEach(function (section, sIdx) {
        html += '<section class="about-section" data-section-index="' + sIdx + '">';
        html += '<h2 class="about-section__title" data-section-title="' + sIdx + '">' + self.escapeHtml(section.title) + '</h2>';

        html += '<div class="about-section__items">';
        if (section.type === 'experience') {
          (section.items || []).forEach(function (item, iIdx) {
            html += '<div class="experience-item" data-section-index="' + sIdx + '" data-item-index="' + iIdx + '">';
            html += '<span class="experience-item__date" data-field="date">' + self.escapeHtml(item.date) + '</span>';
            html += '<div>';
            html += '<p class="experience-item__role" data-field="role">' + self.escapeHtml(item.role) + '</p>';
            if (item.org || editing()) html += '<p class="experience-item__org" data-field="org">' + self.escapeHtml(item.org) + '</p>';
            if (item.desc || editing()) html += '<p class="experience-item__desc" data-field="desc">' + self.escapeHtml(item.desc) + '</p>';
            html += '</div></div>';
          });
        } else if (section.type === 'skills') {
          html += '<div class="skills-grid">';
          (section.groups || []).forEach(function (group, gIdx) {
            html += '<div class="skills-group" data-section-index="' + sIdx + '" data-group-index="' + gIdx + '">';
            html += '<h4 data-field="heading">' + self.escapeHtml(group.heading) + '</h4>';
            html += '<ul>';
            (group.items || []).forEach(function (skill, skIdx) {
              html += '<li data-skill-index="' + skIdx + '">';
              html += '<span data-field="skill">' + self.escapeHtml(skill) + '</span>';
              html += '</li>';
            });
            html += '</ul></div>';
          });
          html += '</div>';
        }

        html += '</div></section>';
      });
      html += '</div>';

      container.innerHTML = html;
    },

    buildFramingStyleAttr: function (framing) {
      if (!framing || (!framing.fit && !framing.focal)) return '';
      var fit = framing.fit || 'cover';
      var focal = framing.focal || '50% 50%';
      return ' style="object-fit:' + fit + ';object-position:' + focal + ';"';
    },

    applyFramingStyle: function (imgEl, framing) {
      if (!framing) return;
      if (framing.fit) imgEl.style.objectFit = framing.fit;
      if (framing.focal) imgEl.style.objectPosition = framing.focal;
    },

    escapeHtml: function (str) {
      if (!str) return '';
      var div = document.createElement('div');
      div.textContent = str;
      return div.innerHTML;
    },

    splitBioParagraphs: function (bio) {
      if (!bio) return [];
      var parts = bio.split(/\n\n+/).map(function (p) { return p.trim(); }).filter(Boolean);
      if (parts.length <= 1 && bio.indexOf('\n') !== -1) {
        parts = bio.split(/\n/).map(function (p) { return p.trim(); }).filter(Boolean);
      }
      return parts;
    },

    formatBioHtml: function (bio) {
      var parts = this.splitBioParagraphs(bio);
      if (!parts.length) return '<p></p>';
      var self = this;
      return parts.map(function (part) {
        return '<p>' + self.escapeHtml(part) + '</p>';
      }).join('');
    },

    readBioFromElement: function (el) {
      if (!el) return '';
      var parts = [];
      var i;
      for (i = 0; i < el.childNodes.length; i++) {
        var node = el.childNodes[i];
        if (node.nodeType === 1 && (node.nodeName === 'P' || node.nodeName === 'DIV')) {
          var text = node.textContent.trim();
          if (text) parts.push(text);
        } else if (node.nodeType === 3) {
          text = node.textContent.trim();
          if (text) parts.push(text);
        }
      }
      if (parts.length) return parts.join('\n\n');
      var inner = el.innerText.trim();
      if (!inner) return '';
      return inner.split(/\n\n+/).map(function (s) { return s.trim(); }).filter(Boolean).join('\n\n');
    }
  };

  // Strip cache-bust params from URL after reload
  (function cleanReloadParams() {
    var url = new URL(window.location.href);
    if (!url.searchParams.has('_v') && !url.searchParams.has('_reload')) return;
    url.searchParams.delete('_v');
    url.searchParams.delete('_reload');
    window.history.replaceState({}, '', url.pathname + url.search + url.hash);
  })();

  // ---------- Drawing viewer: zoom, pan, step through ----------
  var Viewer = (function () {
    var dlg, pane, pic, text, zoomBtn, list, at, from;
    var s = 1, x = 0, y = 0, pts = {}, start = null, moved = false;

    function apply() {
      pic.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + s + ')';
      pane.classList.toggle('is-zoomed', s > 1);
      zoomBtn.textContent = s > 1 ? 'Fit' : 'Zoom in';
    }
    function bound() {
      x = clamp(x, pane.clientWidth * (1 - s), 0);
      y = clamp(y, pane.clientHeight * (1 - s), 0);
    }
    function zoom(to, cx, cy) {
      to = clamp(to, 1, 6);
      x = cx - (cx - x) * to / s;
      y = cy - (cy - y) * to / s;
      s = to;
      bound();
      apply();
    }
    function show(n) {
      at = (n + list.length) % list.length;
      s = 1; x = 0; y = 0;
      pic.src = window.PortfolioApp.full(list[at].src);
      pic.alt = list[at].caption;
      text.textContent = list[at].caption;
      dlg.querySelector('.viewer__count').textContent = (at + 1) + ' of ' + list.length;
      apply();
    }
    function local(e) {
      var r = pane.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    }
    function make() {
      dlg = document.createElement('dialog');
      dlg.className = 'viewer';
      dlg.tabIndex = -1;
      dlg.autofocus = true;
      dlg.setAttribute('aria-label', 'Drawing viewer');
      dlg.innerHTML = '<div class="viewer__pane"><img alt="" draggable="false"></div><div class="viewer__bar"><span class="viewer__count"></span><p class="viewer__caption" aria-live="polite" tabindex="-1"></p><button type="button" data-v="zoom">Zoom in</button><button type="button" data-v="prev">Previous</button><button type="button" data-v="next">Next</button><button type="button" data-v="close">Close</button></div>';
      document.body.appendChild(dlg);
      pane = dlg.querySelector('.viewer__pane');
      pic = dlg.querySelector('img');
      text = dlg.querySelector('p');
      zoomBtn = dlg.querySelector('[data-v=zoom]');
      dlg.addEventListener('click', function (e) {
        var v = e.target.getAttribute('data-v');
        if (v === 'close') dlg.close();
        if (v === 'prev') show(at - 1);
        if (v === 'next') show(at + 1);
        if (v === 'zoom') zoom(s > 1 ? 1 : 2.5, pane.clientWidth / 2, pane.clientHeight / 2);
      });
      dlg.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { e.preventDefault(); show(at + 1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); show(at - 1); }
        if (e.key === '+' || e.key === '=') zoom(s * 1.4, pane.clientWidth / 2, pane.clientHeight / 2);
        if (e.key === '-') zoom(s / 1.4, pane.clientWidth / 2, pane.clientHeight / 2);
      });
      dlg.addEventListener('close', function () {
        document.documentElement.style.overflow = '';
        pic.removeAttribute('src');
        pts = {};
        if (from) from.focus({ preventScroll: true });
      });
      pane.addEventListener('wheel', function (e) {
        e.preventDefault();
        var p = local(e);
        zoom(s * Math.exp(-e.deltaY * 0.002), p[0], p[1]);
      }, { passive: false });
      pane.addEventListener('pointerdown', function (e) {
        pane.setPointerCapture(e.pointerId);
        pts[e.pointerId] = local(e);
        moved = Object.keys(pts).length > 1;
        start = local(e);
      });
      pane.addEventListener('pointermove', function (e) {
        if (!pts[e.pointerId]) return;
        var now = local(e), old = pts[e.pointerId], ids = Object.keys(pts);
        if (ids.length === 2) {
          var o = pts[ids[0] == e.pointerId ? ids[1] : ids[0]];
          var d0 = Math.hypot(old[0] - o[0], old[1] - o[1]) || 1;
          zoom(s * Math.hypot(now[0] - o[0], now[1] - o[1]) / d0, (now[0] + o[0]) / 2, (now[1] + o[1]) / 2);
        } else if (s > 1) {
          x += now[0] - old[0];
          y += now[1] - old[1];
          bound();
          apply();
        }
        if (Math.hypot(now[0] - start[0], now[1] - start[1]) > 8) moved = true;
        pts[e.pointerId] = now;
      });
      pane.addEventListener('pointerup', function (e) {
        var p = local(e), one = Object.keys(pts).length === 1;
        delete pts[e.pointerId];
        if (!one || !start) return;
        if (!moved) zoom(s > 1 ? 1 : 2.5, p[0], p[1]);
        else if (s === 1 && Math.abs(p[0] - start[0]) > 60) show(at + (p[0] < start[0] ? 1 : -1));
      });
      pane.addEventListener('pointercancel', function (e) { delete pts[e.pointerId]; });
    }
    return {
      open: function (items, n, opener) {
        if (!dlg) make();
        list = items;
        from = opener;
        show(n);
        document.documentElement.style.overflow = 'hidden';
        dlg.showModal();
      }
    };
  })();

  // ---------- Moving between pages ----------
  // The picture you click becomes the lead picture of its project, and goes back to its card
  function slugIn(url) { return url ? new URL(url).searchParams.get('slug') : null; }
  function mark(slug) {
    var el = document.querySelector('.project-card[data-slug="' + slug + '"] .project-card__image');
    if (el) el.style.viewTransitionName = 'lead';
    return el;
  }
  window.addEventListener('pageswap', function (e) {
    if (!e.viewTransition || !e.activation) return;
    e.viewTransition.ready.catch(function () {});
    e.viewTransition.finished.catch(function () {});
    var to = slugIn(e.activation.entry.url), lead = document.querySelector('.project-page__lead');
    if (to) mark(to);
    else if (lead) lead.style.viewTransitionName = 'lead';
  });
  window.addEventListener('pagereveal', function (e) {
    if (!e.viewTransition || !window.navigation || !navigation.activation || !navigation.activation.from) return;
    var lead = document.querySelector('.project-page__lead');
    var el = lead || mark(slugIn(navigation.activation.from.url));
    if (lead) lead.style.viewTransitionName = 'lead';
    e.viewTransition.ready.catch(function () {});
    e.viewTransition.finished.then(function () { if (el) el.style.viewTransitionName = ''; }).catch(function () {});
  });

  // ---------- The street along the bottom of the screen ----------
  // It keeps pace with the page: reach a project and the walker reaches its building
  var Strip = (function () {
    var box, track, walker, plots, total, W, H, stops, last, facing = 1, queued = false;
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function build(app) {
      box = byId('street');
      if (!box) return;
      var first = !track;
      box.innerHTML = '<div class="street__track"></div><div class="walker">' + BOAT + '<img src="assets/street/walker.webp" alt=""></div>';
      track = box.firstChild;
      walker = box.lastChild;
      plots = app.data.projects.map(function (p) {
        // a project added in the editor stands on the street as its own picture
        var c = STREET[p.slug] || { src: p.thumbnail, w: 4, ih: 3, h: 44, g: 1, soil: '#8b8178', land: [[0, 1], [1, 1]] };
        var a = document.createElement('a');
        a.href = link(p.slug);
        a.tabIndex = -1;
        a.className = 'plot';
        a.style.background = app.sky(p.slug);
        a.innerHTML = '<i style="background:' + c.soil + '"></i>' + (c.img || c.src ? '<img src="' + (c.img ? 'assets/street/' + c.img + '.webp' : app.escapeAttr(app.full(c.src))) + '" alt="">' : '') + '<span></span>';
        a.lastChild.textContent = p.title;
        track.appendChild(a);
        return { c: c, el: a, slug: p.slug };
      });
      layout();
      if (first) {
        window.addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(draw); } }, { passive: true });
        new ResizeObserver(layout).observe(byId('projects'));
      }
    }

    function layout() {
      W = box.clientWidth;
      H = box.clientHeight;
      if (!W) return;
      var u = H * 1.62 / 100, x = 0;
      plots.forEach(function (o, i) {
        o.h = o.c.h * u;
        o.w = o.h * o.c.w / o.c.ih;
        if (i === plots.length - 1) o.w = Math.max(o.w, W * 0.3);
        o.top = H * 0.8 - o.h * o.c.g;
        o.x = x;
        o.el.style.width = o.w + 'px';
        var im = o.el.querySelector('img');
        if (im) { im.style.height = o.h + 'px'; im.style.top = o.top + 'px'; }
        o.el.firstChild.style.top = (o.top + o.h - 1) + 'px';
        x += o.w;
      });
      total = x;
      // where the page is when each project is in the middle of the screen
      var mid = (innerHeight - H) / 2;
      stops = plots.map(function (o) {
        var card = document.querySelector('.project-card[data-slug="' + o.slug + '"]').getBoundingClientRect();
        var half = card.width < W * 0.6 ? (card.left < W / 2 ? -0.22 : 0.22) * card.height : 0;
        return [card.top + scrollY + card.height / 2 + half - mid, o.x + o.w * 0.5];
      });
      stops.unshift([stops[0][0] - innerHeight * 0.55, Math.min(40, W * 0.06)]);
      stops.push([Math.max(stops[stops.length - 1][0] + innerHeight * 0.3, 1), total - Math.min(60, W * 0.1)]);
      last = null;
      draw();
    }

    function draw() {
      queued = false;
      if (!total || !box.clientWidth) return;
      var y = scrollY, i = 1, wx, gy = 0, sea = false;
      while (i < stops.length - 1 && y > stops[i][0]) i++;
      var a = stops[i - 1], b = stops[i];
      wx = a[1] + (b[1] - a[1]) * clamp((y - a[0]) / (b[0] - a[0] || 1), 0, 1);
      if (wx === last) return;
      if (last !== null && Math.abs(wx - last) > 0.3) facing = wx > last ? 1 : -1;
      last = wx;
      var pan = clamp(wx - W * 0.42, 0, Math.max(0, total - W));
      track.style.transform = 'translate3d(' + -pan + 'px,0,0)';
      plots.forEach(function (o) {
        var here = wx >= o.x && wx <= o.x + o.w;
        o.el.classList.toggle('is-here', here);
        if (!here) return;
        // the name keeps to the left of the screen while you are at this building
        o.el.lastChild.style.transform = 'translateX(' + Math.max(0, pan - o.x) + 'px)';
        var f = (wx - o.x) / o.w, l = o.c.land, k = 1;
        while (k < l.length - 1 && f > l[k][0]) k++;
        gy = o.top + o.h * (l[k - 1][1] + (l[k][1] - l[k - 1][1]) * clamp((f - l[k - 1][0]) / (l[k][0] - l[k - 1][0]), 0, 1));
        sea = o.c.sea !== undefined && f >= o.c.sea;
      });
      var s = still || sea ? 0 : Math.sin(wx / 5);
      walker.classList.toggle('is-afloat', sea);
      walker.style.transform = 'translate3d(' + (wx - pan) + 'px,' + gy + 'px,0) translate(-50%,-100%)';
      walker.lastChild.style.transform = 'translateY(' + (sea ? -5 : -Math.abs(s) * 2) + 'px) rotate(' + s * 3 + 'deg) scaleX(' + facing + ')';
    }
    return { build: build };
  })();

  // ---------- The opening cut ----------
  // The line comes in from the right once, to show what it does, and then it is yours
  (function () {
    var box = byId('cutaway');
    if (!box) return;
    var input = byId('cut'), rest = 54, mine = false;
    function set(v) { box.style.setProperty('--x', v + '%'); }
    input.addEventListener('input', function () { mine = true; set(input.value); });
    input.addEventListener('pointerdown', function () { mine = true; });
    set(rest);
    var seen = false;
    try { seen = sessionStorage.getItem('cut'); sessionStorage.setItem('cut', '1'); } catch (e) {}
    if (seen || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    set(100);
    var imgs = Array.prototype.map.call(box.querySelectorAll('img'), function (i) { return i.decode().catch(function () {}); });
    Promise.all(imgs).then(function () {
      var t0 = performance.now() + 500;
      (function step(t) {
        if (mine) return;
        var k = clamp((t - t0) / 1500, 0, 1), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        set(100 - (100 - rest) * e);
        input.value = 100 - (100 - rest) * e;
        if (k < 1) requestAnimationFrame(step);
      })(performance.now());
    });
  })();

  // ---------- Copy the email address ----------
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-copy]');
    if (!b) return;
    var say = function (t) { var was = 'Copy'; b.textContent = t; setTimeout(function () { b.textContent = was; }, 2200); };
    (navigator.clipboard ? navigator.clipboard.writeText(b.getAttribute('data-copy')) : Promise.reject()).then(function () { say('Copied'); }, function () { say('Not copied'); });
  });

  window.PortfolioApp.loadData();

  // --- Site update detection and reload ---
  window.SiteUpdates = (function () {
    var POLL_INTERVAL = 15000;
    var STORAGE_KEY = 'portfolio_site_version';
    var loadedVersion = null;
    var latestRemoteVersion = null;
    var promptVisible = false;
    var dismissedVersion = null;

    function getVersionUrl() {
      if (window.location.pathname.indexOf('/projects/') !== -1) {
        return '../../version.json';
      }
      return './version.json';
    }

    function fetchVersion() {
      return fetch(getVersionUrl() + '?t=' + Date.now(), { cache: 'no-store' })
        .then(function (response) {
          if (!response.ok) throw new Error('version unavailable');
          return response.json();
        })
        .then(function (data) {
          return data && data.version ? String(data.version) : null;
        });
    }

    function performReload() {
      var doReload = function () {
        if (window.navigation && typeof window.navigation.reload === 'function') {
          window.navigation.reload({ cacheMode: 'no-store' }).catch(function () {
            var url = new URL(window.location.href);
            url.searchParams.delete('_v');
            url.searchParams.delete('_reload');
            url.searchParams.set('_v', Date.now().toString());
            window.location.replace(url.href);
          });
          return;
        }
        var url = new URL(window.location.href);
        url.searchParams.delete('_v');
        url.searchParams.delete('_reload');
        url.searchParams.set('_v', Date.now().toString());
        window.location.replace(url.href);
      };

      if ('caches' in window) {
        caches.keys().then(function (keys) {
          return Promise.all(keys.map(function (key) { return caches.delete(key); }));
        }).finally(doReload);
      } else {
        doReload();
      }
    }

    function showPrompt(opts) {
      opts = opts || {};
      if (promptVisible || document.getElementById('update-modal-overlay')) return;
      promptVisible = true;

      var overlay = document.createElement('div');
      overlay.id = 'update-modal-overlay';
      overlay.className = 'update-modal-overlay open';

      var modal = document.createElement('div');
      modal.className = 'update-modal';

      var heading = document.createElement('h3');
      heading.textContent = opts.title || 'Site updated';
      modal.appendChild(heading);

      var message = document.createElement('p');
      message.textContent = opts.message || 'A new version of this site is available. Reload to see the latest content.';
      modal.appendChild(message);

      var actions = document.createElement('div');
      actions.className = 'update-modal__actions';

      if (opts.allowLater !== false) {
        var laterBtn = document.createElement('button');
        laterBtn.type = 'button';
        laterBtn.textContent = 'Later';
        laterBtn.addEventListener('click', function () {
          dismissedVersion = latestRemoteVersion;
          overlay.remove();
          promptVisible = false;
        });
        actions.appendChild(laterBtn);
      }

      var reloadBtn = document.createElement('button');
      reloadBtn.type = 'button';
      reloadBtn.className = 'update-modal__btn-primary';
      reloadBtn.textContent = 'Reload';
      reloadBtn.addEventListener('click', function () {
        performReload();
      });

      actions.appendChild(reloadBtn);
      modal.appendChild(actions);
      overlay.appendChild(modal);
      document.body.appendChild(overlay);
    }

    function checkForUpdate() {
      fetchVersion()
        .then(function (remoteVersion) {
          if (!remoteVersion) return;

          if (loadedVersion === null) {
            loadedVersion = remoteVersion;
            return;
          }

          if (remoteVersion !== loadedVersion) {
            latestRemoteVersion = remoteVersion;
            if (remoteVersion !== dismissedVersion) {
              showPrompt();
            }
          }
        })
        .catch(function () {});
    }

    function notifyPublished(version) {
      if (version) {
        latestRemoteVersion = String(version);
        try {
          localStorage.setItem(STORAGE_KEY, latestRemoteVersion);
          localStorage.removeItem(STORAGE_KEY);
        } catch (e) {}
      }
      showPrompt({
        title: 'Published successfully',
        message: 'Reload to load the latest styles and content across this page.',
        allowLater: true
      });
    }

    if (window.location.protocol !== 'file:') {
      fetchVersion()
        .then(function (version) {
          loadedVersion = version;
          setInterval(checkForUpdate, POLL_INTERVAL);
          document.addEventListener('visibilitychange', function () {
            if (!document.hidden) checkForUpdate();
          });
          window.addEventListener('focus', checkForUpdate);
        })
        .catch(function () {});

      window.addEventListener('storage', function (e) {
        if (e.key !== STORAGE_KEY || !e.newValue) return;
        fetchVersion()
          .then(function (remoteVersion) {
            if (!remoteVersion || remoteVersion === loadedVersion) return;
            latestRemoteVersion = remoteVersion;
            if (remoteVersion !== dismissedVersion) {
              showPrompt({
                title: 'Site updated',
                message: 'New changes were published. Reload to see the latest content.'
              });
            }
          })
          .catch(function () {});
      });
    }

    return {
      fetchVersion: fetchVersion,
      performReload: performReload,
      showPrompt: showPrompt,
      notifyPublished: notifyPublished
    };
  })();
})();
