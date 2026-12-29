'use strict';
const KEY='rollquest-web-mvp-v1', VERSION=1, DAY=86400000;
const dateKey=(d=new Date())=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);
const today=()=>dateKey();
const isoDay=s=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00+09:00'))&&dateKey(new Date(s+'T00:00:00+09:00'))===s;
const daysUntil=(s,now=today())=>isoDay(s)&&isoDay(now)?Math.round((Date.parse(s+'T00:00:00+09:00')-Date.parse(now+'T00:00:00+09:00'))/DAY):null;
const plusDays=(n,d=new Date())=>dateKey(new Date(d.getTime()+DAY*n));
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const num=(n,min=0,max=1e9)=>Math.min(max,Math.max(min,Math.round(Number(n)||0)));
const str=(v,max=120)=>String(v??'').trim().slice(0,max);
const freshGame=()=>({missions:[],pass:null,records:[],visits:[]});
const freshAccount=(name='내 계정')=>({id:uid(),name,games:{LoL:freshGame(),TFT:freshGame()}});
function fresh(){const a=freshAccount();return {version:VERSION,accounts:[a],active:a.id,game:'LoL'};}
function pace(p,now=today()){
 if(!p)return null;
 const days=daysUntil(p.deadline,now),remaining=Math.max(0,p.target-p.current),progress=Math.min(100,Math.round(p.current/p.target*100));
 const avg=p.avg>0?p.avg:null;
 const total=avg?Math.ceil(remaining/avg):null;
 return {days,remaining,progress,total,daily:remaining===0?0:days!==null&&days>=0&&total!==null?Math.ceil(total/(days+1)):null};
}
function clean(s){
 if(!s||s.version!==VERSION||!Array.isArray(s.accounts)||s.accounts.length<1||s.accounts.length>30)throw Error('지원하지 않는 백업 형식입니다.');
 const seen=new Set();
 const accounts=s.accounts.map(a=>{
   if(!a||typeof a!=='object'||!str(a.name,40)||typeof a.id!=='string'||a.id!==str(a.id,80)||!a.id||seen.has(a.id))throw Error('계정 정보가 올바르지 않습니다.');
   seen.add(a.id);
   const games={}; for(const g of ['LoL','TFT']){
     const x=a.games?.[g]; if(!x||!Array.isArray(x.missions)||!Array.isArray(x.records)||!Array.isArray(x.visits))throw Error('게임 정보가 올바르지 않습니다.');
     if(x.missions.length>1000||x.records.length>20000||x.visits.length>5000)throw Error('백업 데이터가 너무 큽니다.');
     const ids=new Set(); const missions=x.missions.map(m=>{
       if(!m||typeof m.id!=='string'||m.id!==str(m.id,80)||!m.id||ids.has(m.id)||!str(m.title,100)||!['daily','weekly','event'].includes(m.kind)||!isoDay(m.deadline)||!Number.isInteger(m.target)||m.target<1||m.target>1000000||!Number.isInteger(m.current)||m.current<0||m.current>m.target)throw Error('미션 데이터가 올바르지 않습니다.');
       ids.add(m.id);return {id:str(m.id,80),title:str(m.title,100),kind:m.kind,deadline:m.deadline,target:m.target,current:m.current,reward:str(m.reward,60),condition:str(m.condition,180)};
     });
     let pass=null;if(x.pass!==null){const p=x.pass;if(!p||!isoDay(p.deadline)||!Number.isInteger(p.target)||p.target<1||p.target>1e9||!Number.isInteger(p.current)||p.current<0||p.current>p.target||!Number.isInteger(p.avg)||p.avg<0||p.avg>1e9)throw Error('패스 정보가 올바르지 않습니다.');pass={deadline:p.deadline,target:p.target,current:p.current,avg:p.avg};}
     const records=x.records.map(r=>{if(!r||!isoDay(r.date)||!str(r.text,240)||!['mission','pass','account'].includes(r.type))throw Error('기록 정보가 올바르지 않습니다.');return {date:r.date,text:str(r.text,240),type:r.type};});
     if(x.visits.some(v=>!isoDay(v)))throw Error('방문일이 올바르지 않습니다.');
     games[g]={missions,pass,records,visits:[...new Set(x.visits)]};
   }return {id:str(a.id,80),name:str(a.name,40),games};
 });
 if(!accounts.some(a=>a.id===s.active)||!['LoL','TFT'].includes(s.game))throw Error('선택 정보가 올바르지 않습니다.');
 return {version:VERSION,accounts,active:s.active,game:s.game};
}
if(typeof module!=='undefined')module.exports={pace,daysUntil,isoDay,clean,fresh,plusDays};
if(typeof document!=='undefined'){
let state,storageOK=true,loadError=false;
try{const saved=localStorage.getItem(KEY);state=saved?clean(JSON.parse(saved)):fresh();}catch(e){state=fresh();storageOK=false;loadError=true;}
let page='today',modalHandler=null,noticeTimer;
const $=id=>document.getElementById(id),screen=$('screen'),modal=$('modal');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const acc=()=>state.accounts.find(a=>a.id===state.active), data=()=>acc().games[state.game];
function notify(msg,ok=false){if(modal.open&&!ok){$('modalError').textContent=msg;$('modalError').hidden=false;return;}$('notice').className='notice'+(ok?' success':'');$('notice').textContent=msg;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>{if(storageOK){$('notice').className='';$('notice').textContent='';}},5500);}
const track=(name,p)=>window.RollQuestAnalytics?.track(name,p);
function save(){if(loadError)return false;try{localStorage.setItem(KEY,JSON.stringify(state));storageOK=true;return true;}catch(e){storageOK=false;notify('브라우저 저장이 차단되어 있습니다. 백업 파일을 내려받아 보관하세요.');return false;}}
function visit(){const v=data().visits,d=today();if(!v.includes(d)){v.push(d);save();}}
function log(type,text){data().records.unshift({date:today(),text,type});data().records=data().records.slice(0,20000);}
const types={daily:'일일',weekly:'주간',event:'이벤트'};
const icons={daily:'✦',weekly:'!',event:'◇'};
const nav=[['today','오늘','today'],['missions','미션','missions'],['records','기록','record'],['deadline','마감','deadline']];
const status=m=>m.current>=m.target?'완료':daysUntil(m.deadline)<0?'만료':m.current>0?'진행 중':'미완료';
const deadlineText=d=>{const days=daysUntil(d);return days<0?'마감 지남':days===0?'오늘 마감':'D-'+days};
function btn(action,label,cls='outline',id=''){return '<button type="button" class="'+cls+'" data-action="'+action+'"'+(id?' data-id="'+esc(id)+'"':'')+'>'+label+'</button>';}
function heading(title,sub){return '<h1 class="title">'+title+'</h1><p class="subtitle">'+sub+'</p>';}
function gameTabs(){return '<div class="tabs" role="group" aria-label="게임 선택">'+['LoL','TFT'].map(g=>'<button data-action="game" data-id="'+g+'" class="'+(state.game===g?'active':'')+'" aria-pressed="'+(state.game===g)+'">'+g+'</button>').join('')+'</div>';}
function missionCard(m){
 const st=status(m),completed=st==='완료',expired=st==='만료',pct=Math.round(m.current/m.target*100);
 return '<article class="mission '+(completed?'done':expired?'expired':'')+'"><span class="kind '+m.kind+'" aria-hidden="true">'+(completed?'✓':icons[m.kind])+'</span><div class="info"><div class="between"><h3>'+esc(m.title)+'</h3><span class="badge '+(expired||(!completed&&daysUntil(m.deadline)<=1)?'warning':'')+'">'+st+'</span></div><p>'+types[m.kind]+' · '+m.current+' / '+m.target+' · '+esc(deadlineText(m.deadline))+'</p>'+(m.condition?'<p>'+esc(m.condition)+'</p>':'')+(m.reward?'<p class="reward">보상 '+esc(m.reward)+'</p>':'')+'<div class="track" role="progressbar" aria-label="미션 진행률" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+pct+'"><i style="width:'+pct+'%"></i></div><div class="actions">'+
 '<button data-action="minus" data-id="'+esc(m.id)+'" '+(m.current===0||expired?'disabled':'')+' aria-label="진행량 1 감소">−1</button><button data-action="plus" data-id="'+esc(m.id)+'" '+(completed||expired?'disabled':'')+' aria-label="진행량 1 증가">+1</button><button data-action="complete" data-id="'+esc(m.id)+'" '+(completed||expired?'disabled':'')+'>완료</button>'+btn('edit','상세·수정','',m.id)+'</div></div></article>';
}
function empty(text){return '<div class="panel empty"><img alt="" src="assets/questmong.svg"><h3>'+text+'</h3><p>게임 클라이언트에서 확인한 미션을 직접 등록하세요.</p>'+btn('add-mission','+ 미션 추가','primary')+'</div>';}
function isFresh(){const a=acc(),g=a.games;return state.accounts.length===1&&a.name==='내 계정'&&['LoL','TFT'].every(k=>!g[k].missions.length&&!g[k].pass&&!g[k].records.length);}
function todayStats(g,active){const done=g.missions.filter(m=>status(m)==='완료').length,soon=active.filter(m=>daysUntil(m.deadline)<=1).length;return '<div class="stats today-stats" aria-label="오늘 요약"><div class="stat"><strong>'+active.length+'</strong><span>진행 중</span></div><div class="stat"><strong>'+done+'</strong><span>완료</span></div><div class="stat"><strong>'+soon+'</strong><span>마감 임박</span></div></div>';}
function welcomePanel(){return '<div class="panel welcome"><img src="assets/questmong.svg" alt="퀘몽"><div><h2>처음 오셨나요?</h2><p class="tiny">계정 별칭을 정하고, 게임 클라이언트에서 확인한 미션을 직접 추가하거나 스크린샷 OCR로 등록해 보세요. 기록은 이 브라우저에만 저장됩니다.</p><div class="controls"><button type="button" class="primary" data-action="rename-account">계정 별칭 정하기</button><button type="button" class="outline" data-action="add-mission">첫 미션 추가</button></div></div></div>';}
function todayView(){
 const g=data(),p=pace(g.pass),active=g.missions.filter(m=>!['완료','만료'].includes(status(m))).sort((a,b)=>a.deadline.localeCompare(b.deadline));
 const v=new Set(g.visits),week=Array.from({length:7},(_,i)=>plusDays(i-6)),streak=(()=>{let i=0;while(v.has(plusDays(-i)))i++;return i;})();
 let hero=p?(p.remaining===0?'목표 달성!':p.daily===null?(p.days<0?'패스 마감':'평균 XP 입력'):'오늘 '+p.daily+'판'):'목표 설정';
 return heading('오늘 1분','수동 추적 · '+esc(today())+' · '+esc(acc().name))+'<div class="layout"><div class="column">'+gameTabs()+todayStats(g,active)+(isFresh()?welcomePanel():'')+'<a class="outline ocr-link" href="ocr.html">스크린샷 OCR로 미션 등록 →</a>'+
 '<button class="hero" data-action="edit-pass"><span class="badge '+(p&&p.days<=1?'warning':'')+'">'+(p?deadlineText(g.pass.deadline):'패스 목표')+'</span><div class="hero-main"><div class="hero-copy"><strong>'+hero+'</strong><p>'+(p?'입력한 패스 목표 기준의 추정치':'패스 진행률과 플레이 계획을 계산해요')+'</p></div><img class="mascot" alt="퀘몽" src="assets/questmong.svg"></div><div class="track"><i style="width:'+(p?p.progress:0)+'%"></i></div><span class="tiny">'+(p?g.pass.current.toLocaleString()+' / '+g.pass.target.toLocaleString()+' XP · '+p.progress+'%':'패스 목표 설정하기 →')+'</span></button>'+
 '<div class="panel"><div class="between"><h2 style="margin:0">'+(streak?'연속 '+streak+'일째 확인했어요':'오늘부터 확인해 보세요')+'</h2><span class="badge">'+week.filter(d=>v.has(d)).length+' / 7일</span></div><div class="days">'+week.map(d=>'<div class="day"><span>'+new Intl.DateTimeFormat('ko-KR',{weekday:'short',timeZone:'Asia/Seoul'}).format(new Date(d+'T12:00:00+09:00'))+'</span><span class="daymark '+(v.has(d)?'done':'')+'">'+(v.has(d)?'✓':'·')+'</span></div>').join('')+'</div></div><div class="panel"><h3>내 기기에만 저장</h3><p class="tiny">Riot 계정 로그인·자동 연동 없이 기록합니다. 다른 브라우저로 옮기려면 JSON 백업을 사용하세요.</p>'+btn('export','백업 다운로드','outline')+'</div></div><div class="column"><div class="toolbar"><h2>오늘 미션 '+active.length+'개</h2>'+btn('add-mission','+ 추가','primary')+'</div>'+(active.length?active.slice(0,5).map(missionCard).join(''):empty('등록된 진행 미션이 없어요'))+(active.length>5?btn('go','전체 미션 보기','outline','missions'):'')+'</div></div>';
}
function missionsView(){
 const g=data(),sorted=[...g.missions].sort((a,b)=>a.deadline.localeCompare(b.deadline));
 return heading('미션','LoL·TFT의 미션과 보상을 OCR 또는 직접 입력으로 관리하세요.')+'<div class="layout"><div class="column">'+gameTabs()+'<a class="outline ocr-link" href="ocr.html">스크린샷 OCR로 미션 등록 →</a><div class="panel"><h3>진행 현황</h3><div class="stats"><div class="stat"><strong>'+sorted.filter(m=>!['완료','만료'].includes(status(m))).length+'</strong><span>진행 대상</span></div><div class="stat"><strong>'+sorted.filter(m=>status(m)==='완료').length+'</strong><span>완료</span></div><div class="stat"><strong>'+sorted.filter(m=>status(m)==='만료').length+'</strong><span>만료</span></div></div></div></div><div class="column"><div class="toolbar"><h2>전체 미션 '+sorted.length+'개</h2>'+btn('add-mission','+ 미션 추가','primary')+'</div>'+(sorted.length?sorted.map(missionCard).join(''):empty('아직 미션이 없어요'))+'</div></div>';
}
function recordsView(){const g=data();return heading('기록','이 계정과 게임의 수동 기록 · 기기 내 저장')+'<div class="layout"><div class="column">'+gameTabs()+'<div class="panel"><h3>사용 기록</h3><div class="stats"><div class="stat"><strong>'+g.visits.length+'</strong><span>방문일</span></div><div class="stat"><strong>'+g.records.length+'</strong><span>기록 이벤트</span></div><div class="stat"><strong>'+g.missions.filter(m=>status(m)==='완료').length+'</strong><span>현재 완료</span></div></div><p class="tiny">이 브라우저 기록이며 전체 이용자 지표가 아닙니다.</p><div class="controls">'+btn('export','백업 내보내기','primary')+btn('import','백업 가져오기')+'</div></div></div><div class="column"><div class="panel"><h2>최근 활동</h2>'+(g.records.length?g.records.slice(0,100).map(r=>'<div class="record"><div><strong>'+esc(r.text)+'</strong><small>'+esc(r.date)+'</small></div><span class="badge">'+({mission:'미션',pass:'패스',account:'계정'}[r.type])+'</span></div>').join(''):'<p class="tiny">아직 변경 기록이 없습니다.</p>')+'</div></div></div>';}
function deadlineView(){const g=data(),p=pace(g.pass),upcoming=[...g.missions].filter(m=>status(m)!=='완료').sort((a,b)=>a.deadline.localeCompare(b.deadline));return heading('마감','마감일과 목표 달성에 필요한 플레이 수를 확인하세요.')+'<div class="layout"><div class="column">'+gameTabs()+'<div class="panel"><div class="between"><h2>패스 계산기</h2>'+btn('edit-pass',p?'수정':'설정','primary')+'</div>'+(p?'<p class="tiny">마감 '+esc(g.pass.deadline)+' · '+deadlineText(g.pass.deadline)+'</p><div class="track"><i style="width:'+p.progress+'%"></i></div><p>'+g.pass.current.toLocaleString()+' / '+g.pass.target.toLocaleString()+' XP · '+p.progress+'%</p><div class="stats"><div class="stat"><strong>'+p.remaining.toLocaleString()+'</strong><span>남은 XP</span></div><div class="stat"><strong>'+(p.total===null?'—':p.total)+'</strong><span>총 예상 판수</span></div><div class="stat"><strong>'+(p.daily===null?'—':p.daily)+'</strong><span>하루 예상 판수</span></div></div><p class="tiny">입력한 평균 XP 기준. 오늘과 마감일을 포함한 달력 일수로 계산하며 실제 경험치는 다를 수 있습니다.</p>':'<p class="tiny">현재 XP, 목표 XP, 마감일을 입력하면 계산할 수 있어요.</p>')+'</div></div><div class="column"><h2 class="section-title">미완료 미션 마감순</h2>'+(upcoming.length?upcoming.map(missionCard).join(''):empty('예정된 미션이 없어요'))+'</div></div>'}
function render(){const active=acc();$('accountButton').textContent=active.name+' ▾';screen.innerHTML=({today:todayView,missions:missionsView,records:recordsView,deadline:deadlineView}[page])();$('nav').innerHTML=nav.map(([id,label,img])=>'<button data-action="go" data-id="'+id+'" '+(page===id?'aria-current="page" class="active"':'')+'><img src="assets/'+img+'.svg" alt="">'+label+'</button>').join('');document.title='RollQuest — '+nav.find(n=>n[0]===page)[1];}
function openModal(title,html,handler,saveLabel='저장'){if(modal.open)modal.close();$('modalTitle').textContent=title;$('modalError').hidden=true;$('modalError').textContent='';$('modalBody').innerHTML=html;modalHandler=handler;$('modalSave').hidden=!handler;$('modalSave').textContent=saveLabel;modal.showModal();}
function field(label,name,value,type='text',extra='',wide=false){return '<label class="field '+(wide?'wide':'')+'">'+label+'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+extra+'></label>';}
function editMission(m){const existing=!!m;m=m||{title:'',kind:'daily',current:0,target:1,deadline:today(),reward:'',condition:''};
 openModal(existing?'미션 상세·수정':'미션 추가','<div class="form-grid">'+field('미션 이름','title',m.title,'text','required maxlength="100"',true)+'<label class="field">유형<select name="kind">'+Object.entries(types).map(([k,v])=>'<option value="'+k+'" '+(m.kind===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'+field('마감일 (한국 날짜)','deadline',m.deadline,'date','required')+field('현재 진행량','current',m.current,'number','required min="0" max="1000000" step="1"')+field('목표 진행량','target',m.target,'number','required min="1" max="1000000" step="1"')+field('실제 완료 조건 (선택)','condition',m.condition,'text','maxlength="180"',true)+field('보상 (선택)','reward',m.reward,'text','maxlength="60"',true)+'</div>'+(existing?'<div class="controls">'+btn('delete-mission','미션 삭제','danger',m.id)+'</div>':''),
 f=>{const title=str(f.get('title'),100),target=Number(f.get('target')),current=Number(f.get('current')),deadline=f.get('deadline');if(!title||!isoDay(deadline)||current>target){notify('이름과 날짜, 진행량을 확인해 주세요.');return false;}const n={id:existing?m.id:uid(),title,kind:f.get('kind'),target,current,deadline,reward:str(f.get('reward'),60),condition:str(f.get('condition'),180)};if(existing){Object.assign(m,n);log('mission',title+' · 수정 '+current+'/'+target);}else{data().missions.push(n);log('mission',title+' · 등록');}if(save())track('rq_mission_saved',{game:state.game});return true;});
}
function editPass(){const p=data().pass||{current:0,target:0,avg:0,deadline:today()};openModal('패스 목표 설정','<p class="tiny">게임에서 확인한 실제 누적 XP와 목표 XP를 같은 단위로 입력하세요. 평균 XP는 직접 측정한 값이며 0은 미측정입니다.</p><div class="form-grid">'+field('현재 누적 XP','current',p.current,'number','required min="0" max="1000000000" step="1"')+field('목표 누적 XP','target',p.target||'','number','required min="1" max="1000000000" step="1"')+field('최근 판당 평균 XP','avg',p.avg,'number','required min="0" max="1000000000" step="1"')+field('마감일 (한국 날짜)','deadline',p.deadline,'date','required')+'</div>',f=>{const current=Number(f.get('current')),target=Number(f.get('target')),avg=Number(f.get('avg')),deadline=f.get('deadline');if(current>target||!isoDay(deadline)){notify('진행량과 마감일을 확인해 주세요.');return false;}data().pass={current,target,avg,deadline};log('pass','패스 목표 '+current.toLocaleString()+' / '+target.toLocaleString()+' XP로 기록');if(save())track('rq_pass_saved',{game:state.game});return true;});}
function accountModal(){openModal('내 계정 관리','<p class="tiny">Riot ID나 비밀번호를 입력하지 않아도 됩니다. 자신만 알아볼 별칭으로 계정을 구분하세요.</p><div class="account-list">'+state.accounts.map(a=>btn('switch-account',esc(a.name)+(a.id===state.active?' · 사용 중':''),a.id===state.active?'selected':'',a.id)).join('')+'</div><div class="controls">'+btn('add-account','+ 계정 추가','primary')+btn('rename-account','현재 별칭 수정')+'</div><p class="source">브라우저 저장 데이터를 다른 기기로 옮길 때는 기록 메뉴의 백업을 이용하세요.</p>',null);}
function accountEdit(rename){openModal(rename?'계정 별칭 수정':'계정 추가',field('계정 별칭','name',rename?acc().name:'','text','required maxlength="40"',true),f=>{const name=str(f.get('name'),40);if(!name){notify('별칭을 입력하세요.');return false;}if(rename)acc().name=name;else{if(state.accounts.length>=30){notify('최대 30개까지 등록할 수 있습니다.');return false;}const a=freshAccount(name);state.accounts.push(a);state.active=a.id;visit();}log('account',name+' · '+(rename?'별칭 수정':'계정 추가'));return true;});}
function exportBackup(){const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='rollquest-backup-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('importFile').addEventListener('change',async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;try{if(file.size>10*1024*1024)throw Error('10MB 이하의 백업만 지원합니다.');const backup=clean(JSON.parse(await file.text()));openModal('백업 가져오기','<p>이 백업의 계정 '+backup.accounts.length+'개로 현재 브라우저 데이터를 교체합니다. 먼저 현재 데이터를 내보낼 수 있습니다.</p><div class="controls">'+btn('export','현재 데이터 백업')+'</div>',()=>{state=backup;loadError=false;visit();page='today';return true;},'교체');}catch(e){notify('가져오기 실패: '+e.message);}});
$('modalForm').addEventListener('submit',e=>{e.preventDefault();if(e.submitter?.value==='cancel'){modal.close();return;}if(modalHandler&&modalHandler(new FormData(e.currentTarget))){modal.close();const ok=save();render();if(ok)notify('내 기기에 저장했습니다.',true);}});
function changeMission(m,action){if(!m||status(m)==='만료')return;const before=m.current;m.current=action==='complete'?m.target:Math.max(0,Math.min(m.target,m.current+(action==='plus'?1:-1)));if(before!==m.current){log('mission',m.title+' · '+before+' → '+m.current+'/'+m.target+(m.current===m.target?' 완료':''));const ok=save();render();if(ok){track('rq_mission_progress',{game:state.game});if(m.current===m.target&&before<m.target)track('rq_mission_completed',{game:state.game});notify(m.current===m.target&&before<m.target?'미션 완료! 퀘몽이 축하해요 🎉':'진행량을 저장했습니다.',true);}}}
document.addEventListener('click',e=>{let b=e.target.closest('[data-action]');if(!b||b.disabled)return;const a=b.dataset.action,id=b.dataset.id,m=data().missions.find(m=>m.id===id);switch(a){case 'go':page=id;visit();render();track('rq_screen',{screen:page});window.scrollTo(0,0);break;case 'game':state.game=id;visit();save();render();break;case 'add-mission':editMission();break;case 'edit':if(m)editMission(m);break;case 'plus':case 'minus':case 'complete':changeMission(m,a);break;case 'edit-pass':editPass();break;case 'switch-account':state.active=id;visit();save();modal.close();render();break;case 'add-account':accountEdit(false);break;case 'rename-account':accountEdit(true);break;case 'export':exportBackup();break;case 'import':$('importFile').click();break;case 'delete-mission':if(m)openModal('미션 삭제','<p><b>'+esc(m.title)+'</b>을 삭제할까요? 진행 기록은 남으며 미션은 지워집니다.</p>',()=>{data().missions=data().missions.filter(x=>x.id!==m.id);log('mission',m.title+' · 삭제');return true;},'삭제');break;}});

function processPendingOCR(){
 const key='rq-ocr-pending-v1';let raw;try{raw=sessionStorage.getItem(key);}catch{return;}if(!raw)return;
 try{
  const p=JSON.parse(raw),target=state.accounts.find(a=>a.id===p.accountId);
  if(p.version!==1||!target||!['LoL','TFT'].includes(p.game)||!Number.isFinite(p.createdAt)||p.createdAt>Date.now()+1000||Date.now()-p.createdAt>30*60*1000)throw Error('가져오기 요청이 만료되었거나 계정이 없습니다. 다시 인식해 주세요.');
  const rows=RollQuestOCR.validateCandidates(p.rows),preview=RollQuestOCR.applyImport(target.games[p.game].missions,rows,uid);let committed=false;
  openModal('OCR 미션 가져오기','<p>저장 위치: <b>'+esc(target.name)+' · '+esc(p.game)+'</b></p><p>신규 '+preview.added+'개 · 진행 업데이트 '+preview.updated+'개 · 중복 제외 '+preview.skipped+'개</p><p class="tiny">기존 진행량은 감소시키지 않습니다. 선택한 계정과 게임에만 저장합니다.</p>',()=>{
    const old=state;
    try{
      // Re-read the latest browser state to avoid overwriting other-tab changes.
      const latest=clean(JSON.parse(localStorage.getItem(KEY))),a=latest.accounts.find(x=>x.id===p.accountId);
      if(!a)throw Error('선택한 계정이 더 이상 없습니다.');
      const g=a.games[p.game],result=RollQuestOCR.applyImport(g.missions,rows,uid);
      if(result.added!==preview.added||result.updated!==preview.updated||result.skipped!==preview.skipped)throw Error('다른 탭에서 미션이 변경되었습니다. 취소 후 다시 인식해 주세요.');
      g.missions=result.missions;latest.active=p.accountId;latest.game=p.game;
      if(result.added||result.updated)g.records=[{date:today(),type:'mission',text:'OCR 가져오기 · 신규 '+result.added+'개 · 업데이트 '+result.updated+'개'},...g.records].slice(0,20000);
      if(!g.visits.includes(today()))g.visits.push(today());
      state=latest;if(!save()){state=old;return false;}committed=true;page='missions';try{sessionStorage.removeItem(key)}catch{}
      track('rq_ocr_imported',{game:p.game,added:result.added,updated:result.updated,skipped:result.skipped});return true;
    }catch(e){state=old;notify(e.message);return false;}
  },'가져오기');
  modal.addEventListener('close',()=>{if(!committed)try{sessionStorage.removeItem(key)}catch{}},{once:true});
 }catch(e){try{sessionStorage.removeItem(key)}catch{}notify(e.message);}
}

$('modalClose').addEventListener('click',()=>modal.close());$('accountButton').addEventListener('click',accountModal);visit();render();if(!loadError)processPendingOCR();if(loadError)notify('기존 저장 데이터에 오류가 있거나 브라우저 저장이 차단되었습니다. 원본은 덮어쓰지 않습니다. 유효한 백업을 가져올 수 있습니다.');
}
