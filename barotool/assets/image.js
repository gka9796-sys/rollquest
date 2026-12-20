/* 바로툴 허브 (BaroTool Hub) - 100% 브라우저 로컬 이미지 변환·리사이즈·압축 모듈 (F2 계승)
 * 서버 전송 0건. 파일 크기/픽셀 상한, 비동기 경쟁 상태 방어, MIME 폴백, URL.revokeObjectURL 해제를 포함한다.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ImageTool = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var ALLOWED_MIMES = { 'image/png': true, 'image/jpeg': true, 'image/webp': true };
  var MIME_EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };
  var MAX_SIDE = 8192;
  var MAX_PIXELS = 16000000;
  var MAX_BYTES = 20 * 1024 * 1024; // 20 MiB

  function isValidDimensions(w, h) {
    return Number.isInteger(w) && Number.isInteger(h) &&
      w > 0 && h > 0 &&
      w <= MAX_SIDE && h <= MAX_SIDE &&
      (w * h) <= MAX_PIXELS;
  }

  function validateFileMeta(file) {
    if (!file) return { ok: false, error: '선택된 이미지가 없습니다.' };
    if (!ALLOWED_MIMES[file.type]) {
      return { ok: false, error: 'PNG, JPEG, WebP 형식의 이미지만 지원합니다.' };
    }
    if (typeof file.size !== 'number' || !isFinite(file.size) || file.size <= 0 || file.size > MAX_BYTES) {
      return { ok: false, error: '파일 크기는 0바이트 초과 20MiB(약 20.9MB) 이하만 열 수 있습니다.' };
    }
    return { ok: true };
  }

  function sanitizeFileName(name) {
    var base = String(name || 'image').replace(/\.[^.]+$/, '') || 'image';
    return base.replace(/[\\/:*?"<>|]/g, '_').slice(0, 80) || 'image';
  }

  function calcTargetSize(natW, natH, reqW, reqH) {
    if (!isValidDimensions(natW, natH)) {
      return { ok: false, error: '원본 이미지 크기가 허용 범위(한 변 8192px, 1600만 픽셀)를 벗어났습니다.' };
    }
    if (!Number.isInteger(reqW) || reqW < 0 || !Number.isInteger(reqH) || reqH < 0) {
      return { ok: false, error: '가로·세로 픽셀은 0 이상의 정수로 입력해 주세요.' };
    }
    var tw = reqW || (reqH ? Math.max(1, Math.round(natW * reqH / natH)) : natW);
    var th = reqH || (reqW ? Math.max(1, Math.round(natH * reqW / natW)) : natH);
    if (!isValidDimensions(tw, th)) {
      return { ok: false, error: '출력 크기는 한 변 8192px, 전체 1600만 픽셀 이내로 설정해 주세요.' };
    }
    return { ok: true, width: tw, height: th };
  }

  function buildDownloadName(baseName, width, height, mime) {
    var ext = MIME_EXT[mime] || 'png';
    return sanitizeFileName(baseName) + '_' + width + 'x' + height + '.' + ext;
  }

  function mount(doc, win) {
    var d = doc || (typeof document !== 'undefined' ? document : null);
    var w = win || (typeof window !== 'undefined' ? window : null);
    if (!d) return null;

    var $ = function (id) { return d.getElementById(id); };
    var origImg = null;
    var origSize = 0;
    var origName = 'image';
    var generation = 0;
    var previewUrl = null;

    function getUrlApi() {
      if (w && w.URL && typeof w.URL.createObjectURL === 'function') return w.URL;
      if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') return URL;
      return null;
    }

    function showMsg(html, isErr) {
      var out = $('img-out');
      if (!out) return;
      out.innerHTML = isErr ? '<span class="err">' + html + '</span>' : html;
    }

    function showPreviewWrap(visible) {
      var wrap = $('img-preview-wrap');
      if (!wrap) return;
      if (visible) wrap.classList.remove('hidden');
      else wrap.classList.add('hidden');
    }

    function wipePreview() {
      var preview = $('img-preview');
      if (preview && typeof preview.removeAttribute === 'function') {
        preview.removeAttribute('src');
      }
      showPreviewWrap(false);
      var urlApi = getUrlApi();
      if (previewUrl && urlApi && typeof urlApi.revokeObjectURL === 'function') {
        urlApi.revokeObjectURL(previewUrl);
      }
      previewUrl = null;
    }

    function loadFile(file) {
      var jobId = ++generation;
      wipePreview();
      origImg = null;
      origSize = 0;

      var metaCheck = validateFileMeta(file);
      if (!metaCheck.ok) {
        showMsg(metaCheck.error, true);
        return;
      }

      var urlApi = getUrlApi();
      if (!urlApi) {
        showMsg('이 브라우저는 로컬 이미지 미리보기(ObjectURL)를 지원하지 않습니다.', true);
        return;
      }

      var ImgCtor = (w && w.Image) || (typeof Image !== 'undefined' ? Image : null);
      if (!ImgCtor) {
        showMsg('이 브라우저는 이미지 디코딩을 지원하지 않습니다.', true);
        return;
      }

      var img = new ImgCtor();
      var objUrl = urlApi.createObjectURL(file);

      function abortLoad(msg) {
        if (typeof urlApi.revokeObjectURL === 'function') urlApi.revokeObjectURL(objUrl);
        if (jobId === generation) showMsg(msg, true);
      }

      img.onerror = function () {
        abortLoad('이미지를 읽지 못했습니다. 손상되지 않은 PNG/JPEG/WebP 파일인지 확인하세요.');
      };

      img.onload = function () {
        if (jobId !== generation) {
          if (typeof urlApi.revokeObjectURL === 'function') urlApi.revokeObjectURL(objUrl);
          return;
        }
        if (!isValidDimensions(img.naturalWidth, img.naturalHeight)) {
          abortLoad('원본 이미지 크기는 한 변 8192px, 전체 1600만 픽셀 이내여야 합니다.');
          return;
        }
        origImg = img;
        origSize = file.size;
        origName = sanitizeFileName(file.name);
        previewUrl = objUrl;

        var preview = $('img-preview');
        if (preview) preview.src = objUrl;
        showPreviewWrap(true);
        showMsg(
          '<div class="big">원본 준비 완료 (' + img.naturalWidth + '×' + img.naturalHeight + 'px)</div>' +
          '<div class="small">파일 크기: ' + (file.size / 1024).toFixed(1) + ' KB · 형식 및 크기를 고른 뒤 변환 버튼을 누르세요.</div>',
          false
        );
      };

      img.src = objUrl;
    }

    function readDim(id) {
      var el = $(id);
      if (!el || el.value === '') return 0;
      return Number(el.value);
    }

    function convert() {
      if (!origImg) {
        showMsg('먼저 PNG, JPEG 또는 WebP 이미지를 선택해 주세요.', true);
        return;
      }
      var src = origImg;
      var jobId = generation;
      var baseName = origName;
      var baseSize = origSize;

      var reqW = readDim('img-w');
      var reqH = readDim('img-h');
      var sizeRes = calcTargetSize(src.naturalWidth, src.naturalHeight, reqW, reqH);
      if (!sizeRes.ok) {
        showMsg(sizeRes.error, true);
        return;
      }

      var fmtEl = $('img-fmt');
      var qEl = $('img-q');
      var mime = fmtEl ? fmtEl.value : 'image/webp';
      var q = qEl ? Number(qEl.value) : 0.85;
      if (!ALLOWED_MIMES[mime] || !isFinite(q) || q < 0.1 || q > 1) {
        showMsg('출력 형식과 0.1~1.0 범위의 품질 값을 확인해 주세요.', true);
        return;
      }

      var urlApi = getUrlApi();
      try {
        var cv = d.createElement('canvas');
        cv.width = sizeRes.width;
        cv.height = sizeRes.height;
        var ctx = cv.getContext('2d');
        if (!ctx) {
          showMsg('브라우저 Canvas 2D 컨텍스트를 열 수 없습니다.', true);
          return;
        }
        if (mime === 'image/jpeg') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, sizeRes.width, sizeRes.height);
        }
        ctx.drawImage(src, 0, 0, sizeRes.width, sizeRes.height);

        cv.toBlob(function (blob) {
          if (jobId !== generation) return;
          if (!blob || !ALLOWED_MIMES[blob.type]) {
            showMsg('브라우저가 선택한 이미지 형식을 인코딩하지 못했습니다.', true);
            return;
          }
          if (urlApi && typeof urlApi.createObjectURL === 'function') {
            var dlUrl = urlApi.createObjectURL(blob);
            var a = d.createElement('a');
            a.href = dlUrl;
            a.download = buildDownloadName(baseName, sizeRes.width, sizeRes.height, blob.type);
            if (d.body && typeof d.body.appendChild === 'function') {
              d.body.appendChild(a);
              a.click();
              if (typeof a.remove === 'function') a.remove();
            } else {
              a.click();
            }
            setTimeout(function () {
              if (typeof urlApi.revokeObjectURL === 'function') urlApi.revokeObjectURL(dlUrl);
            }, 1500);
          }

          var delta = (1 - blob.size / baseSize) * 100;
          var deltaLabel = delta >= 0 ? '감소' : '증가';
          var fallbackNote = blob.type !== mime
            ? '선택한 ' + (MIME_EXT[mime] || mime).toUpperCase() + ' 미지원으로 ' + MIME_EXT[blob.type].toUpperCase() + '로 폴백 저장됨'
            : '로컬 변환 및 다운로드 요청 완료';
          showMsg(
            '<div class="big">' + sizeRes.width + '×' + sizeRes.height + 'px · ' + (blob.size / 1024).toFixed(1) + ' KB</div>' +
            '<div class="small">원본 대비 ' + Math.abs(delta).toFixed(1) + '% ' + deltaLabel + ' · ' + fallbackNote + '</div>',
            false
          );
        }, mime, q);
      } catch (e) {
        showMsg('이 크기 또는 형식의 이미지 변환을 지원하지 않는 브라우저입니다.', true);
      }
    }

    function bindEvents() {
      var fileIn = $('img-file');
      if (fileIn) {
        fileIn.addEventListener('change', function (e) {
          var files = e && e.target && e.target.files;
          loadFile(files && files[0] ? files[0] : null);
        });
      }

      var drop = $('img-drop');
      if (drop) {
        drop.addEventListener('dragover', function (e) {
          if (e && e.preventDefault) e.preventDefault();
          drop.classList.add('dragover');
        });
        drop.addEventListener('dragleave', function () {
          drop.classList.remove('dragover');
        });
        drop.addEventListener('drop', function (e) {
          if (e && e.preventDefault) e.preventDefault();
          drop.classList.remove('dragover');
          var files = e && e.dataTransfer && e.dataTransfer.files;
          if (files && files[0]) loadFile(files[0]);
        });
      }

      var presets = d.querySelectorAll('[data-img-w]');
      if (presets && presets.forEach) {
        presets.forEach(function (btn) {
          btn.addEventListener('click', function () {
            if ($('img-w')) $('img-w').value = btn.getAttribute('data-img-w');
            if ($('img-h')) $('img-h').value = btn.getAttribute('data-img-h');
          });
        });
      }

      if (w && typeof w.addEventListener === 'function') {
        w.addEventListener('pagehide', wipePreview);
      }
    }

    bindEvents();

    return {
      loadFile: loadFile,
      convert: convert,
      wipePreview: wipePreview,
      getGeneration: function () { return generation; }
    };
  }

  return {
    ALLOWED_MIMES: ALLOWED_MIMES,
    MIME_EXT: MIME_EXT,
    MAX_SIDE: MAX_SIDE,
    MAX_PIXELS: MAX_PIXELS,
    MAX_BYTES: MAX_BYTES,
    isValidDimensions: isValidDimensions,
    validateFileMeta: validateFileMeta,
    sanitizeFileName: sanitizeFileName,
    calcTargetSize: calcTargetSize,
    buildDownloadName: buildDownloadName,
    mount: mount
  };
});
