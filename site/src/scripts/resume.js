/* =========================================================================
   S M Jobaer Alam — Resume (js/resume.js)
   Single source of truth. The website pop-up, the /resume page, printing and
   the Word / HTML / text downloads are all generated from RESUME below.
   After editing, regenerate downloads/S_M_Jobaer_Alam_Resume.pdf
   (open /resume, Print, "Save as PDF").
   ========================================================================= */

(function () {
  'use strict';

  var FILE_BASE = 'S_M_Jobaer_Alam_Resume';
  var PDF_URL = 'downloads/' + FILE_BASE + '.pdf';

  var RESUME = window.RESUME_DATA;

  /* Resume typography and layout (shared by screen, print and HTML download) */
  var CSS = [
    '.ats-sheet{background:#FFFFFF;color:#1E293B;border-radius:12px;padding:32px 36px;font-family:"Segoe UI",-apple-system,BlinkMacSystemFont,Roboto,Helvetica,Arial,sans-serif;font-size:10pt;line-height:1.4;text-align:left}',
    '.ats-sheet .ats-header-block{border-bottom:2px solid #0F172A;padding-bottom:9px;margin-bottom:4px}',
    '.ats-sheet h2{margin:0 0 2px;font-size:19pt;font-weight:700;line-height:1.2;letter-spacing:.02em;color:#0F172A}',
    '.ats-sheet .ats-sub{font-size:10.5pt;font-weight:600;color:#0369A1;margin-bottom:4px}',
    '.ats-sheet .ats-contact{font-size:9.5pt;color:#334155}',
    '.ats-sheet .ats-open{margin-top:4px;font-size:9.5pt;font-weight:600;color:#0F172A}',
    '.ats-sheet h3{margin:11px 0 5px;font-size:10.5pt;font-weight:700;text-transform:uppercase;letter-spacing:.07em;color:#0F172A;border-bottom:1px solid #CBD5E1;padding-bottom:2px;break-after:avoid;page-break-after:avoid}',
    '.ats-sheet p{margin:0 0 4px;font-size:10pt;color:#1E293B;text-align:left}',
    '.ats-sheet ul{margin:2px 0 0;padding-left:17px}',
    '.ats-sheet li{font-size:10pt;margin-bottom:2px;break-inside:avoid;page-break-inside:avoid}',
    '.ats-sheet .ats-role-block{margin-bottom:8px}',
    '.ats-sheet .ats-role-head{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;column-gap:10px;margin:0;color:#0F172A;break-after:avoid;page-break-after:avoid}',
    '.ats-sheet .ats-dates{font-size:9.5pt;font-weight:600;color:#0369A1;white-space:nowrap}',
    '.ats-sheet .ats-role-org{font-size:9.5pt;font-weight:600;font-style:italic;color:#475569;margin:0;break-after:avoid;page-break-after:avoid}',
    '@media print{.ats-sheet{padding:0!important;margin:0!important;border:0!important;border-radius:0!important;box-shadow:none!important}}'
  ].join('\n');

  function esc(t) {
    return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function list(items) {
    return '<ul>' + items.map(function (i) {
      return Array.isArray(i) ? '<li><strong>' + esc(i[0]) + ':</strong> ' + esc(i[1]) + '</li>' : '<li>' + esc(i) + '</li>';
    }).join('') + '</ul>';
  }

  function pairs(items) {
    return items.map(function (i) { return '<p><strong>' + esc(i[0]) + ':</strong> ' + esc(i[1]) + '</p>'; }).join('');
  }

  function toHtml() {
    var r = RESUME;
    return '<div class="ats-sheet">' +
      '<div class="ats-header-block"><h2>' + esc(r.name) + '</h2>' +
      '<div class="ats-sub">' + esc(r.headline) + '</div>' +
      '<div class="ats-contact">' + r.contact.map(esc).join('<br>') + '</div>' +
      '<div class="ats-open">' + esc(r.availability) + '</div></div>' +
      '<h3>Professional Summary</h3><p>' + esc(r.summary) + '</p>' +
      '<h3>Key Achievements</h3>' + list(r.achievements) +
      '<h3>Core Skills</h3>' + pairs(r.skills) +
      '<h3>Professional Experience</h3>' + r.experience.map(function (x) {
        return '<div class="ats-role-block"><p class="ats-role-head"><strong>' + esc(x.title) + '</strong> <span class="ats-dates">' + esc(x.dates) + '</span></p>' +
          '<p class="ats-role-org">' + esc(x.org) + '</p>' + list(x.points) + '</div>';
      }).join('') +
      '<h3>Certifications</h3>' + list(r.certifications) +
      '<h3>Education &amp; Training</h3>' + list(r.education) +
      '<h3>Additional Information</h3>' + pairs(r.extras) +
      '</div>';
  }

  function toText() {
    var r = RESUME;
    var out = [r.name, r.headline].concat(r.contact, [r.availability]);
    function head(t) { out.push('', t.toUpperCase(), new Array(t.length + 1).join('-')); }
    function bullets(items) {
      items.forEach(function (i) { out.push('- ' + (Array.isArray(i) ? i[0] + ': ' + i[1] : i)); });
    }
    head('Professional Summary'); out.push(r.summary);
    head('Key Achievements'); bullets(r.achievements);
    head('Core Skills'); bullets(r.skills);
    head('Professional Experience');
    r.experience.forEach(function (x, n) {
      if (n) out.push('');
      out.push(x.title, x.org + ' | ' + x.dates);
      bullets(x.points);
    });
    head('Certifications'); bullets(r.certifications);
    head('Education & Training'); bullets(r.education);
    head('Additional Information'); bullets(r.extras);
    return out.join('\n');
  }

  function save(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.setAttribute('download', filename);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 4000);
    return filename;
  }

  function downloadWord() {
    var wordCss = CSS.replace(/@media print\{.*\}$/, '') +
      '\n.ats-sheet{padding:0}.ats-sheet .ats-role-head{margin-top:6pt}';
    var doc = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">' +
      '<head><meta charset="utf-8"><title>' + esc(RESUME.name) + ' - Resume</title><style>' + wordCss + '</style></head><body>' + toHtml() + '</body></html>';
    return save(new Blob(['﻿', doc], { type: 'application/msword;charset=utf-8' }), FILE_BASE + '.doc');
  }

  function downloadHtml() {
    var doc = '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>' + esc(RESUME.name) + ' - Resume</title>' +
      '<style>body{margin:0 auto;max-width:880px;padding:24px 16px;background:#F1F5F9}@page{margin:11mm 13mm}@media print{body{max-width:none;padding:0;background:#FFF}}\n' + CSS + '</style></head><body>' + toHtml() + '</body></html>';
    return save(new Blob([doc], { type: 'text/html;charset=utf-8' }), FILE_BASE + '.html');
  }

  function downloadText() {
    return save(new Blob([toText()], { type: 'text/plain;charset=utf-8' }), FILE_BASE + '.txt');
  }

  // Pages opened as local files cannot fetch(), so load the PDF copy as a script
  function getLocalPdf() {
    function toBlob() {
      var raw = window.atob(window.RESUME_PDF_BASE64);
      var bytes = new Uint8Array(raw.length);
      for (var i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
      return new Blob([bytes], { type: 'application/pdf' });
    }
    return new Promise(function (resolve, reject) {
      if (window.RESUME_PDF_BASE64) return resolve(toBlob());
      var script = document.createElement('script');
      script.src = 'js/resume-pdf.js';
      script.onload = function () { resolve(toBlob()); };
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }

  /* Ask where to save the PDF. Edge and Chrome show a "Save As" window; other
     browsers download it the same way as the Word file. Calls done(filename)
     after saving; nothing happens if the visitor cancels. */
  function downloadPdf(done) {
    var name = FILE_BASE + '.pdf';
    function getPdf() {
      if (window.location.protocol === 'file:') return getLocalPdf();
      return fetch(PDF_URL).then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.blob();
      });
    }
    function plainDownload() {
      getPdf().then(function (blob) { done(save(blob, name)); }, function () { window.location.href = PDF_URL; });
    }
    if (!window.showSaveFilePicker) return plainDownload();
    // The picker must open straight from the click, before the file is fetched
    window.showSaveFilePicker({
      suggestedName: name,
      types: [{ description: 'PDF document', accept: { 'application/pdf': ['.pdf'] } }]
    }).then(function (handle) {
      return getPdf().then(function (blob) {
        return handle.createWritable().then(function (out) {
          return out.write(blob).then(function () { return out.close(); });
        });
      }).then(function () { done(handle.name); });
    }).catch(function (err) {
      if (!err || err.name !== 'AbortError') plainDownload();
    });
  }

  var style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  function mount() {
    var area = document.getElementById('printable-resume-area');
    if (area) area.innerHTML = toHtml();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();

  window.RESUME_KIT = {
    pdfUrl: PDF_URL,
    html: toHtml,
    text: toText,
    downloadPdf: downloadPdf,
    downloadWord: downloadWord,
    downloadHtml: downloadHtml,
    downloadText: downloadText
  };
})();
