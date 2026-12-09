// Live preview for the Projects form: draws the same card the site opens when a project is clicked.
// `h` and `CMS` are globals provided by Decap CMS.
(function () {
  var kinds = { web: 'Web & apps', data: 'Data & ML', design: 'Design & prototype' };

  function list(entry, key) {
    var value = entry.getIn(['data', key]);
    return value && value.toJS ? value.toJS() : [];
  }

  function imageUrl(props, src) {
    try {
      var asset = props.getAsset(src);
      return (asset && asset.toString()) || src;
    } catch {
      return src;
    }
  }

  var Preview = function (props) {
    var entry = props.entry;
    var get = function (key) {
      return entry.getIn(['data', key]) || '';
    };
    var links = list(entry, 'links');
    var points = list(entry, 'points');
    var stack = list(entry, 'stack');
    var images = list(entry, 'images');

    return h(
      'div',
      { className: 'dialog', style: { margin: '24px auto', display: 'block' } },
      h(
        'div',
        { className: 'dialog-body' },
        h(
          'div',
          { className: 'dialog-meta' },
          h('span', null, get('year') + ' · ' + (kinds[get('kind')] || '')),
          h('span', { className: 'status', 'data-status': get('status') }, get('status'))
        ),
        h('h3', null, get('title') || 'Untitled project'),
        h('p', { className: 'work-role' }, get('role') + ' · ' + get('context')),
        links.length > 0 &&
          h(
            'p',
            { className: 'dialog-links' },
            links.map(function (link, i) {
              return h(
                'a',
                { key: i, className: link.type === 'code' ? 'button ghost' : 'button', href: link.href },
                link.label
              );
            })
          ),
        h('p', null, get('summary')),
        points.length > 0 &&
          h(
            'ul',
            { className: 'points' },
            points.map(function (point, i) {
              return h('li', { key: i }, point);
            })
          ),
        h(
          'ul',
          { className: 'tags' },
          stack.map(function (tech, i) {
            return h('li', { key: i }, tech);
          })
        ),
        images.map(function (image, i) {
          return h(
            'figure',
            { key: i, className: 'dialog-figure' },
            h('img', { src: imageUrl(props, image.src), alt: image.alt || '' }),
            image.caption && h('figcaption', null, image.caption)
          );
        })
      )
    );
  };

  // Previews for the "Halaman situs" files: each mirrors the section it edits.
  function data(entry, key) {
    var value = entry.getIn(['data', key]);
    return value && value.toJS ? value.toJS() : value;
  }

  function text(entry, key) {
    var value = data(entry, key);
    return typeof value === 'string' ? value : '';
  }

  function items(entry, key) {
    var value = data(entry, key);
    return Array.isArray(value) ? value : [];
  }

  function frame(title, children) {
    return h(
      'div',
      { style: { padding: '24px', maxWidth: '860px', margin: '0 auto' } },
      title && h('header', { className: 'section-head' }, h('h2', null, title)),
      children
    );
  }

  function tags(list) {
    return h(
      'ul',
      { className: 'tags' },
      list.map(function (tech, i) {
        return h('li', { key: i }, tech);
      })
    );
  }

  var ProfilePreview = function (props) {
    var entry = props.entry;
    var parts = text(entry, 'name').split(' ');
    var photo = text(entry, 'photo');
    return frame(
      null,
      h(
        'div',
        { className: 'hero-text' },
        h('p', { className: 'eyebrow' }, text(entry, 'role') + ' · ' + text(entry, 'location')),
        h('h1', null, parts[0], h('br'), h('em', null, parts.slice(1).join(' '))),
        h('p', { className: 'lede' }, text(entry, 'intro')),
        h('p', { className: 'availability' }, text(entry, 'availability')),
        h(
          'p',
          { className: 'actions' },
          h('a', { className: 'button', href: text(entry, 'cv') }, 'Download CV'),
          h('a', { className: 'button ghost', href: 'mailto:' + text(entry, 'email') }, text(entry, 'email'))
        ),
        h(
          'p',
          { className: 'link-row' },
          h('a', { href: text(entry, 'github') }, 'GitHub'),
          h('a', { href: text(entry, 'linkedin') }, 'LinkedIn')
        ),
        h('p', { className: 'muted' }, photo ? 'Foto profil:' : 'Foto profil kosong: halaman depan memakai ornamen batik.'),
        photo && h('img', { src: imageUrl(props, photo), alt: '', style: { maxWidth: '240px', borderRadius: '12px' } })
      )
    );
  };

  var AboutPreview = function (props) {
    var entry = props.entry;
    return frame(
      'About',
      h(
        'div',
        { className: 'about' },
        h(
          'div',
          { className: 'about-text' },
          items(entry, 'paragraphs').map(function (paragraph, i) {
            return h('p', { key: i }, paragraph);
          })
        ),
        h(
          'aside',
          { className: 'about-side' },
          h(
            'dl',
            { className: 'facts' },
            items(entry, 'facts').map(function (fact, i) {
              return h('div', { key: i }, h('dt', null, fact.value), h('dd', null, fact.label));
            })
          ),
          h('h3', null, 'Core stack'),
          tags(items(entry, 'coreStack'))
        )
      )
    );
  };

  var ExperiencePreview = function (props) {
    return frame(
      'Experience',
      h(
        'ol',
        { className: 'timeline' },
        items(props.entry, 'items').map(function (job, i) {
          return h(
            'li',
            { key: i },
            h('p', { className: 'timeline-dates' }, job.dates),
            h(
              'div',
              null,
              h('h3', null, job.title),
              h('p', { className: 'timeline-org' }, job.org),
              h(
                'ul',
                { className: 'points' },
                (job.points || []).map(function (point, k) {
                  return h('li', { key: k }, point);
                })
              )
            )
          );
        })
      )
    );
  };

  var ResearchPreview = function (props) {
    return frame(
      'Research and publications',
      h(
        'ul',
        { className: 'research' },
        items(props.entry, 'items').map(function (item, i) {
          return h(
            'li',
            { key: i },
            h('p', { className: 'research-meta' }, item.type + ' · ' + item.year),
            h('h3', null, item.href ? h('a', { href: item.href }, item.title) : item.title),
            h('p', null, item.venue + '. ' + (item.note || ''))
          );
        })
      )
    );
  };

  var SkillsPreview = function (props) {
    return frame(
      'Skills',
      items(props.entry, 'groups').map(function (group, i) {
        return h('div', { key: i, className: 'skill-group' }, h('h3', null, group.group), tags(group.items || []));
      })
    );
  };

  var EducationPreview = function (props) {
    var entry = props.entry;
    return frame(
      'Education and certifications',
      h(
        'div',
        null,
        h('h3', null, 'Education'),
        h(
          'ul',
          { className: 'plain' },
          items(entry, 'items').map(function (item, i) {
            return h(
              'li',
              { key: i },
              h('strong', null, item.school),
              h('span', { className: 'muted' }, ' · ' + item.dates),
              h('br'),
              item.detail
            );
          })
        ),
        h('h3', null, 'Certifications'),
        h(
          'ul',
          { className: 'plain compact' },
          items(entry, 'certifications').map(function (item, i) {
            // written for the CV: [Name](link) and **bold**; shown here as plain text, like the site
            var plain = function (text) {
              return String(text || '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\*\*/g, '');
            };
            return h('li', { key: i }, [plain(item.title), plain(item.issuer), item.year].filter(Boolean).join(', '));
          })
        )
      )
    );
  };

  // "Unduh CV" field in the CV menu: links to the four PDFs the deploy prints (scripts/build-cv.mjs).
  var CV_FILES = [
    ['CV lengkap – Inggris', 'Rucirasatti-Nariswana-CV.pdf'],
    ['CV lengkap – Indonesia', 'Rucirasatti-Nariswana-CV-ID.pdf'],
    ['CV ringkas 1 halaman – Inggris', 'Rucirasatti-Nariswana-CV-Short.pdf'],
    ['CV ringkas 1 halaman – Indonesia', 'Rucirasatti-Nariswana-CV-Ringkas-ID.pdf'],
  ];
  // a class, because Decap gives the control a ref
  var CvDownloads = createClass({
    render: function () {
      return h(
        'div',
        { style: { display: 'flex', flexWrap: 'wrap', gap: '8px', padding: '12px 0' } },
        CV_FILES.map(function (file) {
          return h(
            'a',
            {
              key: file[1],
              href: 'https://rcirasatti.github.io/cv/' + file[1],
              target: '_blank',
              rel: 'noreferrer',
              style: { padding: '8px 14px', borderRadius: '6px', background: '#3a69c7', color: '#fff', fontWeight: 600, textDecoration: 'none' },
            },
            '⬇ ' + file[0]
          );
        }),
        h(
          'p',
          { style: { width: '100%', margin: '4px 0 0', color: '#798291', fontSize: '13px' } },
          'Selalu versi terbaru setelah deploy selesai (beberapa menit setelah menyimpan).'
        )
      );
    },
  });
  // Preview of the CV menu: the CV as the last deploy assembled it (/cv/cv-data.json), with what is
  // being typed here laid over it. Drawn by the same scripts/cv-render.mjs that prints the PDFs.
  var CV_VIEWS = [
    ['full', 'en', 'Lengkap · EN'],
    ['full', 'id', 'Lengkap · ID'],
    ['short', 'en', 'Ringkas · EN'],
    ['short', 'id', 'Ringkas · ID'],
  ];
  var cvSources = null;
  function loadCv() {
    cvSources =
      cvSources ||
      Promise.all([
        // a fresh copy each time the admin opens: GitHub Pages lets browsers keep files for 10 minutes,
        // and an old layout next to a new preview.js breaks the preview right after a deploy
        import('/admin/cv-render.mjs?v=' + Date.now()),
        fetch('/cv/cv-data.json', { cache: 'no-store' }).then(function (response) {
          if (!response.ok) throw new Error('HTTP ' + response.status);
          return response.json();
        }),
      ]);
    return cvSources;
  }

  // The edits in this menu, laid over the assembled CV. Indonesian shows the text as typed until the next deploy translates it.
  function withEdits(base, edits, variant, lang) {
    var data = JSON.parse(JSON.stringify(base));
    var shows = function (item) {
      var show = (item.cv && item.cv.show) || 'full';
      return show === 'full' || show === 'both';
    };
    var cut = function (points) {
      return (points || []).filter(Boolean);
    };
    if (edits.phone && data.contact[1] && !data.contact[1].href) data.contact[1] = { text: edits.phone };
    if (variant === 'short') {
      if (lang === 'en' && edits.shortSummary) data.summary = edits.shortSummary;
      if (lang === 'en' && edits.shortSkills) data.skills = edits.shortSkills;
      if (lang === 'en' && edits.shortCertifications) data.certifications = edits.shortCertifications;
      return data;
    }
    if (lang === 'en' && edits.summary) data.summary = edits.summary;
    if (lang === 'en' && edits.skills) data.skills = edits.skills;
    if (lang === 'en' && edits.organizations) {
      data.organizations = edits.organizations.filter(shows).map(function (org) {
        return { org: org.org, role: org.role, location: org.location || '', dates: org.dates, points: cut(org.points) };
      });
    }
    return data;
  }

  var CvPreview = createClass({
    getInitialState: function () {
      return { view: 0, render: null, data: null, error: null };
    },
    componentDidMount: function () {
      var self = this;
      loadCv().then(
        function (loaded) {
          self.setState({ render: loaded[0], data: loaded[1] });
        },
        function (error) {
          self.setState({ error: String(error) });
        }
      );
    },
    render: function () {
      var self = this;
      var view = CV_VIEWS[this.state.view];
      var bar = h(
        'div',
        { style: { display: 'flex', gap: '6px', justifyContent: 'center', margin: '12px 0', fontFamily: 'Arial, sans-serif' } },
        CV_VIEWS.map(function (item, i) {
          var active = i === self.state.view;
          return h(
            'button',
            {
              key: i,
              type: 'button',
              onClick: function () {
                self.setState({ view: i });
              },
              style: { padding: '6px 12px', borderRadius: '6px', border: '1px solid #3a69c7', cursor: 'pointer', background: active ? '#3a69c7' : '#fff', color: active ? '#fff' : '#3a69c7', fontWeight: 600 },
            },
            item[2]
          );
        })
      );
      if (this.state.error) return h('div', null, bar, h('p', { style: { textAlign: 'center' } }, 'Pratinjau belum tersedia (' + this.state.error + '). Muncul setelah deploy pertama selesai.'));
      if (!this.state.render) return h('div', null, bar, h('p', { style: { textAlign: 'center' } }, 'Memuat CV…'));
      var edits = this.props.entry.get('data');
      edits = edits && edits.toJS ? edits.toJS() : {};
      var data = withEdits(this.state.data[view[1]][view[0]], edits, view[0], view[1]);
      var short = view[0] === 'short';
      var render = this.state.render;
      return h(
        'div',
        { style: { background: '#e9ebef', paddingBottom: '16px' } },
        bar,
        h('style', null, render.css + render.shortCss + '.cv-sheet{width:210mm;min-height:297mm;margin:0 auto;padding:9mm 13mm;box-shadow:0 1px 6px rgba(0,0,0,.25)}.cvs.cv-sheet{padding:8mm 13mm}'),
        h('div', {
          className: (short ? 'cvs' : 'cv') + ' cv-sheet',
          dangerouslySetInnerHTML: { __html: short ? render.shortBody(data, view[1]) : render.body(data, view[1]) },
        }),
        h('p', { style: { textAlign: 'center', color: '#666', fontFamily: 'Arial, sans-serif', fontSize: '12px' } },
          'Perubahan di menu lain (Project, Pengalaman, dan lainnya) muncul di sini setelah disimpan dan deploy selesai. Pemenggalan halaman lihat di PDF.')
      );
    },
  });
  CMS.registerPreviewTemplate('cv_settings', CvPreview);

  CMS.registerWidget('cv-downloads', CvDownloads, function () {
    return null;
  });

  CMS.registerPreviewStyle('/admin/site.css');
  CMS.registerPreviewStyle(
    'https://fonts.googleapis.com/css2?family=Caprasimo&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap'
  );
  CMS.registerPreviewTemplate('projects', Preview);
  CMS.registerPreviewTemplate('profile', ProfilePreview);
  CMS.registerPreviewTemplate('about', AboutPreview);
  CMS.registerPreviewTemplate('experience', ExperiencePreview);
  CMS.registerPreviewTemplate('research', ResearchPreview);
  CMS.registerPreviewTemplate('skills', SkillsPreview);
  CMS.registerPreviewTemplate('education', EducationPreview);
})();
