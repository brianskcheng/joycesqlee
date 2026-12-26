/* ===== Joyce Lee: main script =====
   Content comes from data/projects.json (edited with the built-in editor).
   data/images.json lists the web-sized copies made by scripts/build-images.py.
   Anything not listed there is shown from its original file. */

(function () {
  'use strict';

  // The drawing behind each project's picture. Shown by the Drawings view. A new project without one here simply shows its picture.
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

  // Each project's colour, taken from its materials: citrus, orchard, soil, terracotta, paper, Bath stone, river silt
  var SKY = {
    'mosaics-of-urban-giardino': '#f2b33d',
    'syraka': '#b9c79c',
    'mycocycle-studio': '#ddafa6',
    'lucys-room': '#e2a077',
    'south-west-campus': '#ecdcc3',
    'residential-works': '#e6cb8f',
    'waterway-bridge': '#d3d6cc'
  };
  var SPARE_SKIES = ['#e9c46a', '#e0a48b', '#b3c58c', '#d9cdb8'];

  // Cut-out drawing used on the next-project panel. w, ih: file size. h: drawn height. g: ground line in the file.
  var STREET = {
    'mosaics-of-urban-giardino': { img: 'mosaics', w: 2400, ih: 1350, h: 113, g: 0.64, soil: '#858584' },
    'syraka': { img: 'syraka', w: 3200, ih: 1223, h: 80, g: 0.63, soil: '#925e40' },
    'mycocycle-studio': { img: 'mycocycle', w: 2400, ih: 1376, h: 129, g: 0.785, soil: '#6f594b' },
    'lucys-room': { img: 'lucys', w: 2188, ih: 713, h: 78, g: 0.665, soil: '#b5ae83' },
    'south-west-campus': { img: 'campus-0', w: 2000, ih: 1142, h: 128, g: 0.71, soil: '#f1ece2' },
    'residential-works': { img: 'residential', w: 2400, ih: 1679, h: 88, g: 0.56, soil: '#fcfcfc', drop: 7 },
    'waterway-bridge': { img: 'bridge', w: 1722, ih: 1387, h: 118, g: 0.7, soil: '#3e443f', drop: 11 }
  };
  // Drawings lined up with one another so they can be switched or compared (made from the originals in assets/play)
  var PLAY = {
    'play/plan-0': { b: 'assets/play/plan-0', w: 1500, h: 1314 },
    'play/plan-1': { b: 'assets/play/plan-1', w: 1500, h: 1314 },
    'play/plan-2': { b: 'assets/play/plan-2', w: 1500, h: 1314 },
    'play/section': { b: 'assets/play/section', w: 2000, h: 820 },
    'play/systems': { b: 'assets/play/systems', w: 2000, h: 820 },
    'play/level-0': { b: 'assets/play/level-0', w: 1948, h: 1450 },
    'play/level-1': { b: 'assets/play/level-1', w: 1948, h: 1450 }
  };

  // Two pictures with a hard blue cast, shown in calmer colours. The enlarged view still opens the original.
  var TONED = {
    'projects/south-west-campus/external-render.png': { b: 'assets/play/campus', w: 1125, h: 909 },
    'projects/waterway-bridge/aerial-view.jpg': { b: 'assets/play/river', w: 1722, h: 1387 }
  };

  // Exploded drawings that close and open. Each layer: [file, how far it drops when closed, as a share of the height]
  var ASSEMBLY = {
    room: { w: 780, h: 1480, layers: [['room-base', 0], ['room-tiles', 0.215], ['room-beams', 0.492]] },
    floors: { w: 1700, h: 1400, layers: [['floor-ground', 0], ['floor-first', 0.248]] }
  };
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
      var m = TONED[src] || images[src] || PLAY[src];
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
          (d ? '<img class="drawing" ' + self.source(d.src, dSizes) + ' alt="" loading="lazy" style="object-fit:' + d.fit + ';object-position:' + d.at + ';background:' + d.paper + '">' : '') +
          '</div><h3 class="project-card__title"></h3><p class="project-card__type"></p><p class="project-card__meta"></p>';
        card.querySelector('h3').textContent = p.title;
        card.querySelector('.project-card__type').textContent = p.type;
        card.querySelector('.project-card__meta').textContent = plain(p.cardMeta);
        grid.appendChild(card);
      });
      this.wireViews();
      if (!editing()) Opening.build(this);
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
          var to = b.getAttribute('data-view');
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

      var all = this.data.projects, here = all.indexOf(p);
      function arrow(by) {
        var to = all[(here + by + all.length) % all.length];
        return '<a class="arrow arrow--' + (by < 0 ? 'prev' : 'next') + '" href="' + link(to.slug) + '" aria-label="' + (by < 0 ? 'Previous' : 'Next') + ' project: ' + self.escapeAttr(to.title) + '"></a>';
      }
      var html = '<div><div class="project-page__field" style="--sky:' + this.sky(p.slug) + '"><div class="container"><a class="project-page__back" href="index.html#projects">All projects</a>' +
        '<header class="project-page__head"><h1 class="project-page__title">' + esc(p.title) + '</h1>' +
        '<p class="project-page__type">' + esc(p.type) + '</p></header>';
      if (p.thumbnail) html += '<div class="project-page__lead">' + this.zoomable(p.thumbnail, lead && lead.caption || p.title, '(max-width: 760px) 300px, 92vw', '', ' fetchpriority="high"') + arrow(-1) + arrow(1) + '</div>' +
        '<div class="project-page__under">' + (lead && lead.caption && !editing() ? '<p class="project-page__caption">' + esc(lead.caption) + '</p>' : '') +
        '<nav class="steps" aria-label="Projects">' + all.map(function (q) {
          return '<a href="' + link(q.slug) + '" aria-label="' + self.escapeAttr(q.title) + '"' + (q === p ? ' aria-current="page"' : '') + '><i></i></a>';
        }).join('') + '</nav></div>';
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
          (p.compare || []).forEach(function (c) {
            if (img.src && img.src === c.before) swap[i] = self.compareHtml(c);
            if (img.src && img.src === c.after) skip[i] = true;
          });
          if (p.options && p.options.images.indexOf(img.src) === 0) swap[i] = self.optionsHtml(p.options);
          else if (p.options && p.options.images.indexOf(img.src) > 0) skip[i] = true;
          (p.assembly || []).forEach(function (a) {
            if (img.src && img.src === a.image && ASSEMBLY[a.as]) swap[i] = self.assemblyHtml(ASSEMBLY[a.as], img.caption || '');
          });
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
        (st ? '<div class="next__street" style="--w:' + (st.h * st.w / st.ih).toFixed(1) + ';--h:' + st.h + ';--g:' + st.g + ';--soil:' + st.soil + (st.drop ? ';margin-top:' + st.drop + 'vw' : '') + '"><img src="assets/street/' + st.img + '.webp" alt="" loading="lazy"></div>'
          : next.thumbnail ? '<div class="next__image"><img ' + this.source(next.thumbnail, '(max-width: 760px) 300px, 92vw') + ' alt="" loading="lazy"></div>' : '') + '</a></div>';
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
          '<img ' + this.source('projects/syraka/porto-piccolo-ruins-mpx6ucva.png', '(max-width: 760px) 300px, 92vw') + ' alt="" loading="lazy" style="object-position:50% 62%"><span>Play the film</span></button></div>' + cap + '</figure>';
      }
      var r = this.ratio(img);
      var tall = !isHalf && r < 1.15;
      var fit = img.fit || (img.aspectRatio === 'original' ? 'contain' : 'cover');
      return open + (tall ? ' project-page__figure--tall' : '') + '" data-image-index="' + index + '" style="--r:' + r.toFixed(4) + '">' +
        '<div class="project-page__image" style="aspect-ratio:' + r.toFixed(4) + '">' +
        (img.src ? this.zoomable(img.src, img.caption, isHalf ? '(max-width: 760px) 300px, 48vw' : '(max-width: 760px) 300px, 92vw', 'object-fit:' + fit + ';object-position:' + this.escapeAttr(img.focal || '50% 50%')) : '<span>' + this.escapeHtml(img.caption) + '</span>') +
        '</div>' + cap + '</figure>';
    },

    compareHtml: function (c) {
      var show = c.show || [c.before, c.after];
      return '<figure class="compare project-page__figure--tall' + (c.ratio && c.ratio < 0.8 ? ' compare--upright' : c.ratio > 1.6 ? ' compare--wide' : '') + '"><div class="compare__frame" style="--x:' + (c.start || 50) + '%' + (c.ratio ? ';aspect-ratio:' + c.ratio.toFixed(4) : '') + (c.at ? ';--at:' + c.at : '') + '"><img ' + this.source(show[1], '(max-width: 760px) 300px, 92vw') + ' alt="' + this.escapeAttr(c.labels[1]) + '" loading="lazy">' +
        '<img class="compare__top" ' + this.source(show[0], '(max-width: 760px) 300px, 92vw') + ' alt="' + this.escapeAttr(c.labels[0]) + '" loading="lazy">' +
        '<span class="compare__tag compare__tag--a">' + this.escapeHtml(c.labels[0]) + '</span><span class="compare__tag compare__tag--b">' + this.escapeHtml(c.labels[1]) + '</span>' +
        '<div class="compare__line"></div>' +
        '<input type="range" min="0" max="100" value="' + (c.start || 50) + '" step="0.5" aria-label="' + this.escapeAttr(c.labels[0] + ' or ' + c.labels[1]) + '"></div>' +
        '<figcaption class="project-page__caption">' + this.escapeHtml(c.caption) + '</figcaption></figure>';
    },

    optionsHtml: function (o) {
      var self = this;
      var show = o.show || o.images;
      return '<figure class="options' + (o.floors ? ' options--floors' : '') + '"' + (o.ratio ? ' style="--r:' + o.ratio.toFixed(4) + '"' : '') + '><div class="options__frame">' + show.map(function (s, i) {
        return '<img ' + self.source(s, '(max-width: 760px) 300px, 92vw') + ' alt="' + self.escapeAttr(o.labels[i]) + '"' + (i ? '' : ' class="is-on"') + '>';
      }).join('') + '</div><div class="options__side"><div class="options__list" role="group" aria-label="' + (o.floors ? 'Floors' : 'Design options') + '">' + o.labels.map(function (l, i) {
        return '<button type="button" aria-pressed="' + !i + '">' + self.escapeHtml(l) + '</button>';
      }).join('') + '</div><figcaption class="project-page__caption">' + this.escapeHtml(o.caption) + '</figcaption></div></figure>';
    },

    assemblyHtml: function (a, caption) {
      return '<figure class="assembly" style="--r:' + (a.w / a.h).toFixed(4) + '"><div class="assembly__stage" role="img" aria-label="' + this.escapeAttr(caption) + '">' + a.layers.map(function (l) {
        return '<img src="assets/play/' + l[0] + '.webp" width="' + a.w + '" height="' + a.h + '" alt="" loading="lazy" style="--drop:' + l[1] * 100 + '%">';
      }).join('') + '</div><div class="assembly__side"><button type="button">Put it together</button><figcaption class="project-page__caption">' + this.escapeHtml(caption) + '</figcaption></div></figure>';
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
      // Exploded drawings open as they scroll into place, until the visitor takes over with the button
      var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var parts = [].map.call(box.querySelectorAll('.assembly'), function (f) {
        var part = { stage: f.querySelector('.assembly__stage'), btn: f.querySelector('button'), open: calm ? 1 : 0, held: calm };
        part.set = function (v) {
          part.open = v;
          part.stage.style.setProperty('--shut', (1 - v).toFixed(4));
          part.btn.textContent = v > 0.5 ? 'Put it together' : 'Take it apart';
        };
        part.btn.addEventListener('click', function () {
          part.held = true;
          part.stage.classList.add('is-held');
          part.set(part.open > 0.5 ? 0 : 1);
        });
        part.set(part.open);
        return part;
      });
      if (this.onAssembly) window.removeEventListener('scroll', this.onAssembly);
      this.onAssembly = function () {
        parts.forEach(function (part) {
          if (part.held) return;
          var r = part.stage.getBoundingClientRect();
          var h = window.innerHeight;
          var v = clamp((h * 0.78 - (r.top + r.height / 2)) / (h * 0.3) + 0.35, 0, 1);
          v = v * v * (3 - 2 * v);
          if (v !== part.open) part.set(v);
        });
      };
      if (parts.length) {
        window.addEventListener('scroll', this.onAssembly, { passive: true });
        this.onAssembly();
      }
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
        html += '<img ' + this.source(about.photo, '(max-width: 760px) 300px, 48vw') + ' alt="Pen drawings by ' + this.escapeAttr(about.name) + '"' + this.buildFramingStyleAttr(about.photoFraming) + '>';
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
  // A page can load before its transition finishes; that is fine, not an error
  function ignoreAbort(t) {
    [t.ready, t.finished, t.updateCallbackDone].forEach(function (p) { if (p) p.catch(function () {}); });
  }
  window.addEventListener('pageswap', function (e) {
    if (!e.viewTransition) return;
    ignoreAbort(e.viewTransition);
    if (!e.activation) return;
    var to = slugIn(e.activation.entry.url), lead = document.querySelector('.project-page__lead');
    if (to) mark(to);
    else if (lead) lead.style.viewTransitionName = 'lead';
  });
  window.addEventListener('pagereveal', function (e) {
    if (e.viewTransition) ignoreAbort(e.viewTransition);
    if (!e.viewTransition || !window.navigation || !navigation.activation || !navigation.activation.from) return;
    var lead = document.querySelector('.project-page__lead');
    var el = lead || mark(slugIn(navigation.activation.from.url));
    if (lead) lead.style.viewTransitionName = 'lead';
    e.viewTransition.ready.catch(function () {});
    e.viewTransition.finished.then(function () { if (el) el.style.viewTransitionName = ''; }).catch(function () {});
  });

  // ---------- The opening picture ----------
  // One artwork at a time, changing slowly. It waits while you are looking at something else.
  var OPENING = [ // [project, file, description]
    ['mycocycle-studio', 'mycocycle', 'Section through MycoCycle Studio: people, robots and tree columns inside, mycelium in the soil below'],
    ['syraka', 'syraka', 'Aerial drawing of Syraka 2075, Siracusa meeting the sea'],
    ['mosaics-of-urban-giardino', 'mosaics', 'A gardener walking towards the lemon tree'],
    ['lucys-room', 'lucys', 'People talking in the sensory garden'],
    ['waterway-bridge', 'bridge', 'The bridge seen from above the river']
  ];
  var Opening = (function () {
    var box = byId('opening');
    if (!box) return { build: function () {} };
    var title = byId('opening-title'), place = byId('opening-place'), pause = byId('opening-pause');
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var slides = [], at = 0, timer = 0, paused = still, visible = true, started = false;

    function load(n) {
      var s = slides[n];
      if (!s.ready) {
        var i = s.img = document.createElement('img'), f = 'assets/opening/' + s.o[1];
        i.alt = s.o[2];
        i.width = 2400; i.height = 1125;
        i.sizes = '(max-width: 760px) 500px, 100vw';
        i.srcset = f + '-s.webp 1500w, ' + f + '.webp ' + (s.o[1] === 'mycocycle' ? 3200 : 2400) + 'w';
        i.src = f + '-s.webp';
        box.appendChild(i);
        s.ready = i.decode().catch(function () {});
      }
      return s.ready;
    }
    // One short bar per project; the current one fills as its time runs
    var bars = byId('opening-steps');
    function mark(running) {
      Array.prototype.forEach.call(bars.children, function (b, k) {
        b.classList.remove('is-running');
        b.setAttribute('aria-current', String(k === at));
        if (k === at && running) { void b.offsetWidth; b.classList.add('is-running'); }
      });
    }

    var asked = 0;
    function show(n) {
      var mine = ++asked;
      clearTimeout(timer);
      return load(n).then(function () {
        if (mine !== asked) return; // a later click won
        at = n;
        slides.forEach(function (s, k) {
          if (!s.img) return;
          s.img.classList.toggle('is-on', k === n);
          s.img.setAttribute('aria-hidden', String(k !== n));
        });
        title.textContent = slides[n].p.title;
        title.href = box.href = link(slides[n].p.slug);
        place.textContent = plain(slides[n].p.cardMeta);
        wait();
      });
    }
    function wait() {
      clearTimeout(timer);
      var running = !(paused || !visible || document.hidden);
      mark(running);
      if (!running) return;
      load((at + 1) % slides.length);
      timer = setTimeout(function () { show((at + 1) % slides.length); }, 7000);
    }
    // Arrows, arrow keys and a sideways swipe all step through the projects
    function step(by) {
      if (!started) return;
      show((at + by + slides.length) % slides.length);
      load((at + 2 * by + slides.length * 2) % slides.length);
    }
    var frame = box.parentNode, sx = null, sy = 0, swiped = false;
    frame.querySelectorAll('[data-step]').forEach(function (b) {
      b.addEventListener('click', function () { step(+b.getAttribute('data-step')); });
    });
    frame.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    });
    frame.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; swiped = false; }, { passive: true });
    frame.addEventListener('touchend', function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      sx = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) { swiped = true; step(dx < 0 ? 1 : -1); }
    }, { passive: true });
    box.addEventListener('click', function (e) { if (swiped) { swiped = false; e.preventDefault(); e.stopPropagation(); } });

    pause.addEventListener('click', function () {
      paused = !paused;
      pause.textContent = paused ? 'Play' : 'Pause';
      wait();
    });
    document.addEventListener('visibilitychange', function () { if (started) wait(); });
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (started) wait(); }, { threshold: 0.3 }).observe(box);

    return {
      build: function (app) {
        if (started) return;
        slides = OPENING.map(function (o) { return { o: o, p: app.find(o[0]) }; }).filter(function (s) { return s.p; });
        if (!slides.length) return;
        started = true;
        slides.forEach(function (o, n) {
          var b = document.createElement('button');
          b.type = 'button';
          b.setAttribute('aria-label', 'Show ' + o.p.title);
          b.innerHTML = '<i></i>';
          b.addEventListener('click', function () { show(n); });
          bars.appendChild(b);
        });
        // each visit opens on a different project
        try { at = (+(localStorage.getItem('opening') || 0)) % slides.length || 0; localStorage.setItem('opening', at + 1); } catch (e) {}
        if (paused) pause.textContent = 'Play';
        show(at);
      }
    };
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
