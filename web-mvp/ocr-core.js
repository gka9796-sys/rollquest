'use strict';
(function(root){
  var TYPE_LABEL = { daily: '일일', weekly: '주간', event: '이벤트' };
  var SECTION_WORDS = [
    { re: /일일\s*(임무|목표|미션)/, type: 'daily' },
    { re: /주간\s*(임무|목표|미션)/, type: 'weekly' },
    { re: /(이벤트|액트|패스|업적|명예|숙련도)\s*(임무|목표|미션)?/, type: 'event' }
  ];
  var STOP_LINE = /^(보상|남은\s*시간|수령|완료|진행\s*중|임무|미션|목표|주간|일일|이벤트|닫기|확인)$/;


  /* ---------- 규칙 기반 파서 ---------- */
  function normalize(text) {
    return String(text || '')
      .replace(/\u00a0/g, ' ')
      .replace(/[｜|]/g, ' ')
      .replace(/[“”"'`]/g, '')
      .replace(/\s+/g, ' ');
  }

  var META_RE = /^(보상|bxp|경험치|남은\s*시간|마감|종료|수령)/i;

  function extractProgress(s) {
    var m = s.match(/(?<!\d)(\d{1,7})\s*\/\s*(\d{1,7})(?!\d)/);
    if (!m) return null;
    var d = parseInt(m[1], 10), t = parseInt(m[2], 10);
    if (!isFinite(d) || !isFinite(t) || t <= 0 || t > 1000000 || d > t) return null;
    return { done: d, total: t };
  }
  function extractBxp(s) {
    var m = s.match(/(\d{1,3}(?:,\d{3})+|\d{1,5})\s*(?:BXP|bxp|XP|xp|경험치)/);
    return m ? (parseInt(m[1].replace(/,/g, ''), 10) || 0) : 0;
  }
  function extractDeadline(s) {
    var d = s.match(/D\s*-\s*(\d{1,3})/i);
    if (d) return 'D-' + d[1];
    var m = s.match(/(\d{1,3})\s*일(?:\s*(\d{1,2})\s*시간)?/);
    if (m && parseInt(m[1], 10) <= 60) return parseInt(m[1], 10) + '일' + (m[2] ? ' ' + m[2] + '시간' : '') + ' 남음';
    return '';
  }

  function parseText(raw) {
    var lines = String(raw || '').split(/\r?\n/);
    var out = [];
    var currentType = null;

    function last() { return out.length ? out[out.length - 1] : null; }

    lines.forEach(function (line) {
      var s = normalize(line).trim();
      if (!s) return;
      var compact = s.replace(/\s/g, '');
      if (compact.length < 2) return;
      if (STOP_LINE.test(compact)) return;
      if (/^[\d\/\.\,\s%:]+$/.test(compact)) {var only=extractProgress(s),p=last();if(only&&p&&!p.progress){p.progress=only;p.done=only.done>=only.total;}return;}

      var hasDigit = /\d/.test(s);
      var progress = extractProgress(s);
      var bxp = extractBxp(s);
      var deadline = extractDeadline(s);

      /* 1) 보상·남은 시간 같은 부가 정보 줄 → 직전 미션에 붙인다 */
      if (META_RE.test(compact) && !progress) {
        var prev = last();
        if (prev) {
          if (bxp && !prev.bxp) prev.bxp = bxp;
          if (deadline && !prev.deadline) prev.deadline = deadline;
          if (bxp || deadline) prev.attached = true;
        }
        return;
      }

      /* 2) 숫자가 없는 짧은 섹션 제목 → 이후 줄의 유형만 정한다 */
      var isHeader = false;
      if (!hasDigit && compact.length <= 12) {
        for (var i = 0; i < SECTION_WORDS.length; i++) {
          if (SECTION_WORDS[i].re.test(s)) { currentType = SECTION_WORDS[i].type; isHeader = true; break; }
        }
      }
      if (isHeader) return;

      /* 3) 제목 정리 */
      /* 3-0) 줄 앞의 유형 머리말("주간 미션", "이벤트 임무:")은 유형 정보로만 쓰고,
         뒤에 제목이 남을 때만 제목 계산에서 뺀다 */
      var sBody = s;
      var typeHead = /^(주간|일일|이벤트)\s*(?:미션|임무|목표|퀘스트)\s*[:：]?\s*/.exec(s);
      if (typeHead) {
        var headRest = s.slice(typeHead[0].length).trim();
        if ((headRest.match(/[가-힣]/g) || []).length >= 3 || /[A-Za-z]{2}/.test(headRest)) sBody = headRest;
      }

      function cleanTitle(text) {
        return text
          .replace(/(?<!\d)(\d{1,7})\s*\/\s*(\d{1,7})(?!\d)/g, ' ')
          .replace(/(\d{1,3}(?:,\d{3})+|\d{1,5})\s*(?:BXP|bxp|XP|xp|경험치)/g, ' ')
          .replace(/(남은\s*시간|보상|미션|임무|목표|달성)\s*[:：]/g, ' ')
          .replace(/\bD\s*-\s*\d{1,3}\b/gi, ' ')
          .replace(/\d{1,3}\s*일(?:\s*\d{1,2}\s*시간)?/g, ' ')
          .replace(/^[\-•·\u2022\*]+\s*/, '')
          .replace(/^\d{1,2}\s*[.)\]]\s+/, '')
          .replace(/\s*(완료|달성)\s*$/, '')
          .replace(/\s{2,}/g, ' ')
          .trim();
      }
      function usableTitle(t) {
        return t.length >= 2 && ((t.match(/[가-힣]/g) || []).length >= 2 || /[A-Za-z]{2}/.test(t));
      }

      var title = cleanTitle(sBody);
      if (!usableTitle(title)) title = cleanTitle(s);
      if (!usableTitle(title)) {
        /* 제목이 안 남으면(진행도만 있는 줄 등) 직전 미션에 진행도를 붙인다 */
        var p = last();
        if (progress && p && !p.progress) p.progress = progress;
        return;
      }

      /* 3-2) "미션: 이름" 줄이 앞의 "주간 목표 3 / 5" 같은 머리줄에 이어지는 경우,
         진행도만 있는 머리줄을 새 미션으로 만들지 않고 제목만 넘겨받는다 */
      var prevItem = last();
      if (prevItem && /^(미션|임무|퀘스트)\s*[:：]/.test(s) &&
          !prevItem.bxp && (!prevItem.title || /^(주간|일일|이벤트)?\s*목표$/.test(prevItem.title.replace(/\s+/g, ' ').trim()))) {
        prevItem.title = title.slice(0, 80);
        prevItem.raw = (prevItem.raw + ' / ' + s).slice(0, 120);
        if (bxp && !prevItem.bxp) prevItem.bxp = bxp;
        if (deadline && !prevItem.deadline) prevItem.deadline = deadline;
        prevItem.attached = true;
        return;
      }

      var type = typeHead ? ({일일:'daily',주간:'weekly',이벤트:'event'}[typeHead[1]]) : currentType;
      if (!type) {
        if (/일일/.test(s)) type = 'daily';
        else if (/주간/.test(s)) type = 'weekly';
        else if (/(이벤트|액트|패스|업적|명예|숙련도|보상)/.test(s)) type = 'event';
        else type = 'weekly';
      }

      var doneFlag = false;
      if (progress) doneFlag = progress.total > 0 && progress.done >= progress.total;
      else if (/완료/.test(s)) doneFlag = true;

      out.push({
        id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        type: type,
        title: title.slice(0, 80),
        bxp: bxp,
        done: doneFlag,
        include: true,
        conf: 'low',
        progress: progress,
        deadline: deadline,
        attached: false,
        raw: s.slice(0, 120),
        note: ''
      });
    });

    /* 부가 정보가 뒤에서 붙은 항목은 표시를 갱신하고, 확신도를 다시 계산한다 */
    out.forEach(function (m) {
      var note = [];
      if (m.progress) note.push('진행 ' + m.progress.done + ' / ' + m.progress.total);
      if (m.deadline) note.push(m.deadline);
      note.push('스크린샷 인식');
      m.note = note.join(' · ');

      var sig = 0;
      if (m.progress) sig++;
      if (m.bxp) sig++;
      if (m.deadline) sig++;
      if (((m.title.match(/[가-힣]/g) || []).length) >= 4) sig++;
      m.conf = sig >= 3 ? 'high' : (sig === 2 ? 'mid' : 'low');
    });

    /* 같은 제목 중복 제거 */
    var seen = Object.create(null);
    var deduped = out.filter(function (m) {
      var k = m.type+'|'+m.title.replace(/\s/g, '')+'|'+(m.deadline||'')+'|'+(m.progress?m.progress.total:'');
      if (seen[k]) {var old=seen[k];if(m.progress&&old.progress&&m.progress.done>old.progress.done){old.progress=m.progress;old.done=m.done;}if(!old.bxp)old.bxp=m.bxp;return false;}
      seen[k] = m;
      return true;
    });

    /* OCR 잡음 제거: 진행도·보상·마감 표시가 없고, 한글·숫자 없이 한 단어뿐인 짧은 라틴 문자열(예: "oT", "ola")은 버린다 */
    return deduped.filter(function (m) {
      if (m.progress || m.bxp || m.deadline) return true;
      if (/[가-힣]/.test(m.title) || /\d/.test(m.title)) return true;
      var t = m.title.trim();
      return /\s/.test(t) || t.length > 4;
    });
  }


  const iso=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s+'T00:00:00+09:00'))&&dateKey(new Date(s+'T00:00:00+09:00'))===s;
  function dateKey(d=new Date()){return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);}
  function suggestedDate(hint,now=new Date()){if(!hint)return '';const m=String(hint).match(/^D-(\d+)$/i);if(m)return dateKey(new Date(now.getTime()+Number(m[1])*86400000));const r=String(hint).match(/^(\d+)일(?:\s+(\d+)시간)?\s*남음$/);return r?dateKey(new Date(now.getTime()+Number(r[1])*86400000+Number(r[2]||0)*3600000)):'';}
  function normalizeKey(m){return [m.kind,m.title.replace(/\s+/g,'').toLocaleLowerCase('ko-KR'),m.deadline,m.target].join('|');}
  function validateCandidates(rows){if(!Array.isArray(rows)||rows.length<1||rows.length>40)throw Error('선택한 미션은 1~40개여야 합니다.');return rows.map(m=>{if(!m||typeof m.title!=='string'||!m.title.trim()||m.title.trim().length>100||!['daily','weekly','event'].includes(m.kind)||!iso(m.deadline)||!Number.isInteger(m.current)||!Number.isInteger(m.target)||m.target<1||m.target>1000000||m.current<0||m.current>m.target||typeof m.reward!=='string'||m.reward.length>60)throw Error('선택한 항목의 이름, 진행량, 목표량, 마감일, 보상을 확인하세요.');return {title:m.title.trim(),kind:m.kind,current:m.current,target:m.target,deadline:m.deadline,reward:m.reward.trim(),condition:''};});}
  function applyImport(existing,rows,idFactory){const results=validateCandidates(rows),out=existing.map(m=>({...m})),keys=new Map(out.map((m,i)=>[normalizeKey(m),i]));let added=0,updated=0,skipped=0;for(const m of results){const k=normalizeKey(m),i=keys.get(k);if(i!==undefined){const old=out[i],next=Math.max(old.current,m.current),reward=old.reward||m.reward;if(next!==old.current||reward!==old.reward){old.current=next;old.reward=reward;updated++;}else skipped++;}else{if(out.length>=1000)throw Error('미션 최대 등록 수를 초과했습니다.');keys.set(k,out.length);out.push({...m,id:idFactory()});added++;}}return {missions:out,added,updated,skipped};}
  const api={parseText,suggestedDate,validateCandidates,applyImport,normalizeKey};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RollQuestOCR=api;
})(typeof globalThis!=='undefined'?globalThis:this);

