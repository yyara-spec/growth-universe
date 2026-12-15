const $=id=>document.getElementById(id);
const todayISO=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const addDays=(date,n)=>{const d=new Date(date+'T12:00:00');d.setDate(d.getDate()+n);return d.toISOString().slice(0,10)};
const defaultExams=[
 {name:'Cross-cultural Communication',date:'2027-01-05',time:'14:20'},
 {name:'Classic Philosophy',date:'2027-01-06',time:'10:15'},
 {name:'财务管理原理',date:'2027-01-07',time:'14:20'},
 {name:'英语读写一',date:'2027-01-11',time:'14:40'},
 {name:'中级财务会计',date:'2027-01-13',time:'14:40'},
 {name:'Macroeconomics',date:'2027-01-14',time:'08:40'}
];
let state=load();
function load(){try{return JSON.parse(localStorage.getItem('growthPwaState'))||{tasks:[],exams:defaultExams,ieltsDate:'',sessions:[],level:1}}catch{return {tasks:[],exams:defaultExams,ieltsDate:'',sessions:[],level:1}}}
function save(){localStorage.setItem('growthPwaState',JSON.stringify(state));render()}
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');setTimeout(()=>$('toast').classList.remove('show'),1800)}
function dayDiff(date){return Math.ceil((new Date(date+'T00:00:00')-new Date(todayISO()+'T00:00:00'))/86400000)}
function render(){
 const today=todayISO();$('todayLabel').textContent=new Date().toLocaleDateString('zh-CN',{year:'numeric',month:'long',day:'numeric',weekday:'long'});
 const todays=state.tasks.filter(t=>t.date===today),done=todays.filter(t=>t.status==='done').length;
 $('doneCount').textContent=done;$('level').textContent=1+Math.floor(state.sessions.reduce((a,s)=>a+s.minutes,0)/120);
 const upcoming=state.exams.filter(e=>e.date>=today).sort((a,b)=>a.date.localeCompare(b.date))[0];
 $('examDays').textContent=upcoming?Math.max(0,dayDiff(upcoming.date)):'—';$('nextExamName').textContent=upcoming?.name||'暂无待考科目';$('nextExamDate').textContent=upcoming?upcoming.date:'可在计划中添加考试';
 const feb=state.ieltsDate||'2027-02-15';$('ieltsDays').textContent=Math.max(0,dayDiff(feb));
 const pct=todays.length?Math.round(done/todays.length*100):0;$('progressPercent').textContent=pct+'%';$('progressFill').style.width=pct+'%';$('progressText').textContent=`完成 ${done} / ${todays.length} 项`;
 const mins=state.sessions.filter(s=>s.date===today).reduce((a,s)=>a+s.minutes,0);$('studyToday').textContent=`学习 ${mins} 分钟`;
 $('taskList').innerHTML=todays.sort((a,b)=>(a.time||'').localeCompare(b.time||'')).map(t=>`<div class="task-row ${t.status==='done'?'done':''}"><button class="task-check" data-check="${t.id}">${t.status==='done'?'✓':''}</button><div class="task-main" data-edit="${t.id}"><div class="task-title">${esc(t.name)}</div><div class="task-sub">${t.time||'时间待定'} · ${esc(t.category)}${t.note?' · '+esc(t.note):''}</div></div><span class="status-chip">${({todo:'待开始',doing:'进行中',done:'完成'})[t.status]}</span></div>`).join('');
 $('emptyTasks').style.display=todays.length?'none':'block';
}
function esc(s=''){return s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function openModal(task=null,category=null){$('taskForm').reset();$('taskId').value=task?.id||'';$('taskName').value=task?.name||'';$('taskCategory').value=task?.category||category||'日常';$('taskDate').value=task?.date||todayISO();$('taskTime').value=task?.time||'';$('taskNote').value=task?.note||'';$('taskStatus').value=task?.status||'todo';$('modalTitle').textContent=task?'编辑任务':'添加任务';$('deleteTaskBtn').style.visibility=task?'visible':'hidden';$('modalBackdrop').classList.add('show')}
function closeModal(){$('modalBackdrop').classList.remove('show')}
$('addTaskBtn').onclick=()=>openModal();$('modalClose').onclick=closeModal;$('modalBackdrop').onclick=e=>{if(e.target===$('modalBackdrop'))closeModal()};
$('taskForm').onsubmit=e=>{e.preventDefault();const id=$('taskId').value||crypto.randomUUID();const task={id,name:$('taskName').value.trim(),category:$('taskCategory').value,date:$('taskDate').value,time:$('taskTime').value,note:$('taskNote').value.trim(),status:$('taskStatus').value};const i=state.tasks.findIndex(t=>t.id===id);if(i>=0)state.tasks[i]=task;else state.tasks.push(task);closeModal();save();toast('任务已保存 ♡')};
$('deleteTaskBtn').onclick=()=>{const id=$('taskId').value;state.tasks=state.tasks.filter(t=>t.id!==id);closeModal();save();toast('任务已删除')};
$('taskList').onclick=e=>{const check=e.target.closest('[data-check]');const edit=e.target.closest('[data-edit]');if(check){const t=state.tasks.find(t=>t.id===check.dataset.check);t.status=t.status==='done'?'todo':'done';save()}else if(edit){openModal(state.tasks.find(t=>t.id===edit.dataset.edit))}};
document.querySelectorAll('.plan-link').forEach(b=>b.onclick=()=>{const cat=b.dataset.plan;openModal(null,cat)});
document.querySelectorAll('.nav-item').forEach(b=>b.onclick=()=>{document.querySelectorAll('.nav-item').forEach(x=>x.classList.remove('active'));b.classList.add('active');const tab=b.dataset.tab;if(tab==='plans'){openModal(null,'期末复习');toast('选择所属计划即可切换雅思或日常')}else if(tab==='calendar'){toast('日历视图正在准备，任务可先通过日期字段安排')}else if(tab==='stats'){const total=state.sessions.reduce((a,s)=>a+s.minutes,0);toast(`累计专注 ${total} 分钟 · 完成 ${state.tasks.filter(t=>t.status==='done').length} 项任务`)}});
let remaining=1500,interval=null,startedAt=0,pausedElapsed=0;
function showTimer(){$('timerDisplay').textContent=String(Math.floor(remaining/60)).padStart(2,'0')+':'+String(remaining%60).padStart(2,'0')}
$('timerStart').onclick=()=>{if(interval){clearInterval(interval);interval=null;$('timerStart').textContent='继续专注';pausedElapsed=Date.now()-startedAt;return}if(!startedAt){startedAt=Date.now()}else{startedAt=Date.now()-pausedElapsed}$('timerStart').textContent='暂停';interval=setInterval(()=>{remaining--;showTimer();if(remaining<=0){clearInterval(interval);interval=null;finishSession()}},1000)};
function finishSession(){const mins=Math.max(1,Math.round((1500-remaining)/60));state.sessions.push({date:todayISO(),minutes:mins,label:$('focusLabel').value||'专注学习'});save();toast('专注完成！这段努力已记录 ♡');resetTimer()}
function resetTimer(){if(interval)clearInterval(interval);interval=null;remaining=1500;startedAt=0;pausedElapsed=0;$('timerStart').textContent='开始专注';showTimer()}
$('timerReset').onclick=resetTimer;
$('settingsBtn').onclick=()=>{const val=prompt('填写 IELTS 具体考试日期（YYYY-MM-DD），留空则使用 2027-02-15 作为暂定日期：',state.ieltsDate);if(val===null)return;if(val&&!/^\d{4}-\d{2}-\d{2}$/.test(val)){toast('日期格式请使用 YYYY-MM-DD');return}state.ieltsDate=val;save();toast('目标日期已更新')};
render();showTimer();
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
