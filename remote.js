import {upgrade,login,boot,advancedShell,driveAccess} from './station.js'
import {toolsUI} from './tools-ui.js'
import {network,shell,reboot,chat,closeCase} from './shift.js'
import {check,access,server} from './forest.js'
export function remote(s,{e,btn,field,pick,box,form,save,draw,complete,go,table}){
 upgrade(s)
 let history={},draft=null,folder='Documents',share='',logs={},index=0,connected=false,start=false,windows=[],result={},file='',z=1
 const list=['This PC','PowerShell','Settings','Task Manager','Control Panel','Services','Device Manager','Windows Update','Security','Event Viewer','Registry Editor','Notepad','Intranet','Command Prompt']
 const icons=['▤','>_','⚙','▥','▦','⚒','▧','⟳','◈','☷','▦','▤','◉','C:']
 function open(title){
 let w=windows.find(x=>x.title===title)
 if(!w){w={title,x:Math.min(90+windows.length%4*17,Math.max(0,(document.querySelector(".screen")?.clientWidth||0)-500)),y:20+windows.length%5*20};windows.push(w)}
 w.min=false;w.z=++z;start=false;draw()
 }
 function screen(){
 const t=s.cases[index],m=s.devices[t.host]
 const commit=()=>{save();draw()}
 const event=msg=>{m.events.unshift(msg);m.events.length=Math.min(80,m.events.length);commit()}
 const respond=(intent,msg)=>{t.start??=s.time;chat(s,t,intent,msg);commit()}
 const chatbox=`<section class="conversation"><b>${e(t.user)} · ${e(t.host)}</b><div class="chatstream">${t.chat.map(x=>`<p class="${x.startsWith('You ·')?'mine':''}">${e(x)}</p>`).join('')}</div>${t.closed?'Closed · '+t.score+'/100':[['identity','Verify callback'],['scope','Ask for details'],['consent','Request remote access'],['retest','Request retest']].map(([a,b])=>btn(b,()=>respond(a,b))).join('')+form('Send',field('Message','message'),f=>respond('message',f.message))}</section>`
 function button(label,fn){return btn(label,()=>{const text=fn()||label;event(text)})}
 function power(action){
 windows=[];start=false;result={};logs={};history={};draft=null;file='';folder='Documents';share=''
 if(action==='off'){m.power='off';m.processes={}}
 if(action==='lock')m.power='login'
 if(action==='boot'){boot(m);reboot(m)}
 event(action==='boot'?'Windows started · waiting for employee':action==='off'?'Shutdown':'Workstation locked')
 }
 function signScreen(){
 return '<div class="screen signin">'+(m.power==='off'?'<h2>Powered off</h2>'+btn('Power on',()=>power('boot')):'<div class="avatar">'+e(t.user[0].toUpperCase())+'</div><h2>CORP\\'+e(t.user)+'</h2><span>Windows sign-in · simulated employee</span>'+btn('Ask employee to sign in',()=>{let answer=login(s,m);t.chat.push('You · Please sign back in.',answer);event(answer)})+btn('Shut down',()=>power('off')))+'</div>'
 }
 function edit(name,networkShare=''){
 draft=null
 share=networkShare;folder=share?'':m.location||'Documents';file=name;open('Notepad')
 }
 function app(title){
 const tools=toolsUI(title,s,m,{btn,button,form,field,pick,box,table,e,event,open,edit,result})
 if(tools!==undefined)return tools
 const dc=network(m)&&server(s,m.ip,m.dns)
 switch(title){
 case 'Command Prompt':
 case 'PowerShell':{
 const cmd=title==='Command Prompt',k=cmd?'cmd':'command'
 return '<pre class="terminal '+(cmd?'cmd':'')+'">'+title+' · Type help for lab commands\n'+e(logs[title]||'')+'</pre>'+form('Run',field((cmd?'':'PS ')+(m.cwd||'Documents')+'>',k),f=>{
 const line=f[k].trim();history[k]=[line,...history[k]||[]].slice(0,50)
 let out
 try{out=advancedShell(s,m,line,shell)}catch(err){out=err.message}
 logs[title]=line.toLowerCase()==='cls'?'':((logs[title]||'')+'\n> '+line+'\n'+out).slice(-3000)
 event(title+' · '+line.split(' ')[0]);document.querySelector('.ops [name='+k+']')?.focus()
 })}
 case 'Settings':return '<h3>Ethernet · IPv4</h3>'+e(m.ip)+' · '+(dc?'Domain network via '+dc.name:'No domain connectivity')+form('Apply adapter settings',box('Obtain IP automatically','dhcp',m.dhcp)+field('Static IP','ip',m.ip)+field('DNS server or auto','dns',m.dns),f=>{
 const valid=x=>/^(?:\d{1,3}\.){3}\d{1,3}$/.test(x)&&x.split('.').every(x=>+x<256)
 check((f.dhcp||valid(f.ip))&&(f.dns==='auto'||valid(f.dns)),'Invalid IPv4 settings')
 Object.assign(m,{dhcp:!!f.dhcp,ip:f.dhcp?m.lease:f.ip,dns:f.dns});event('Ethernet configuration updated')
 })+'<p>Device · '+e(m.host)+' · '+(s.computers.find(c=>c.name===m.host)?.joined?'corp.local':'WORKGROUP')+'</p>'
 case 'Windows Update':return (m.patched?'Up to date':m.pending?'Restart required':button('Install KB-LAB-12',()=>{if(m.updates&&dc){m.pending=true;return 'Update staged'}m.history.unshift('Installation failed · check network and services');return m.history[0]}))+'<h3>Update history</h3>'+m.history.map(e).join('<br>')
 case 'Security':return form('Save firewall policy',box('Firewall enabled','enabled',m.firewall)+pick('Payroll outbound HTTPS','rule',['Allow','Block'],m.rule),f=>{m.firewall=!!f.enabled;m.rule=f.rule;event('Firewall rule updated')})
 case 'Event Viewer':return m.events.map(e).join('<hr>')
 case 'Registry Editor':return '<p>HKCU\\Software\\Academy</p>'+form('Write DWORD',pick('Name','key',Object.keys(m.reg))+pick('Value','value',['0','1']),f=>{m.reg[f.key]=f.value;m.startup=m.reg.StartEditor==='1';event('Updated '+f.key)})+table('Name|DWORD',Object.entries(m.reg))
 case 'Notepad':{
 if(share&&!driveAccess(s,m,share))return 'Network location unavailable'
 const files=share?s.sharedFiles[share]:m.folders[folder]
 return form('Save file',e(share||folder)+field('Filename','file',draft?.name??(file||'Note.txt'))+'<textarea name="text">'+e(draft?.text??files[file]??'')+'</textarea>',f=>{
 check(/^[\w .-]+\.txt$/i.test(f.file)&&f.text.length<5000,'Use a .txt file under 5000 characters')
 check(f.file===file||!Object.hasOwn(files,f.file),'File already exists')
 draft=null;file=f.file;files[file]=f.text;event('Saved '+file)
 })}
 case 'Intranet':return !m.processes.Browser||m.hung?'Browser unavailable · check Task Manager':button('Open payroll portal',()=>result[title]=(m.portal=!!dc&&(!m.firewall||m.rule==='Allow'))?'Payroll · dashboard loaded':'Connection blocked')
 }
 }
 const desk=()=>m.power!=='desktop'?signScreen():`<div class="screen"><div class="shortcuts">${[0,1,2,4,12].map(i=>btn(icons[i]+' '+list[i],()=>open(list[i]))).join('')}</div>${windows.map((w,i)=>w.min?'':`<section class="pane ${w.max?'wide':''}" data-index="${i}" style="left:${w.x}px;top:${w.y}px;z-index:${w.z};width:${w.width||490}px;height:${w.height||339}px"><div class="grip"><b>${w.title}</b>${btn('–',()=>{w.min=true;draw()})}${btn('□',()=>{w.max=!w.max;draw()})}${btn('×',()=>{windows.splice(i,1);draw()})}</div><div class="inside">${app(w.title)}<p>${e(result[w.title])}</p></div></section>`).join('')}${start?`<div class="startlist"><input type="search" aria-label="Windows search" placeholder="Search apps and files"><div class="apphits">${list.map((x,i)=>btn(icons[i]+' '+x,()=>open(x))).join('')}${Object.entries(m.folders).flatMap(([name,files])=>Object.keys(files).filter(k=>!k.startsWith('.')||m.reg.ShowHidden==='1').map(k=>btn(name+' / '+k,()=>{m.location=name;edit(k)}))).join('')}</div><div class="powerbar">${btn('Lock',()=>power('lock'))}${btn('Restart PC',()=>power('boot'))}${btn('Shut down',()=>power('off'))}</div></div>`:''}<div class="task">${btn('⊞ Start',()=>{start=!start;draw()})}${btn('⌕ Search',()=>{start=true;draw()})}${windows.map(w=>btn(w.title,()=>open(w.title))).join('')}${btn('Notifications',()=>open('Event Viewer'))}</div></div>`
 const select=form('Open ticket',pick('Shift queue','ticket',s.cases.map((x,i)=>'#'+(4101+i)+' · '+x.title+(x.closed?' ✓':'')),'#'+(4101+index)+' · '+t.title+(t.closed?' ✓':'')),f=>{index=Number(f.ticket.slice(1,5))-4101;connected=false;windows=[];start=false;result={};file='';logs={};history={};draft=null;folder='Documents';share='';draw()})
 const connection=connected?btn('Disconnect',()=>{connected=false;t.consent=false;commit()}):form('Connect',field('Computer name or IP','host'),f=>{check(t.consent,'Obtain permission in chat first');check([t.host,m.ip].includes(f.host.trim().toUpperCase()),'Host does not match this ticket');connected=true;t.remote=true;event('Remote assistance via management channel')})
 return select+`<div class="deskgrid"><div><h3>${e(t.title)}</h3><small>${e(t.host)} · ${e(m.ip)} · SLA 120 lab minutes · ${s.time-(t.start??s.time)} elapsed</small>${t.closed?'<p>'+e(t.notes)+'</p>':connection+(connected?desk():'<p>Verify the employee, gather details and request permission. Use the management channel even if the employee network is down. Directory changes are made through RSAT.</p>'+btn('Open directory',()=>go('Directory')))+form('Resolve ticket','<textarea placeholder="Cause, change and verification" name="notes">'+e(t.notes)+'</textarea>'+btn('Save notes',()=>{t.notes=document.querySelector('.ops [name=notes]').value;commit()}),f=>{const record=closeCase(s,t,f.notes);connected=false;save();complete(record);draw()})}</div>${chatbox}</div>`
 }
 function wire(parent){
 for(const terminal of parent.querySelectorAll('.terminal'))terminal.scrollTop=terminal.scrollHeight
 const search=parent.querySelector('.startlist input')
 if(search){
 const items=[...parent.querySelectorAll('.apphits button')]
 search.focus({preventScroll:true})
 search.oninput=()=>items.forEach((b,i)=>{const q=search.value.toLowerCase().trim();b.hidden=!(b.textContent+' '+(['explorer files','powershell','network dns','taskmgr','printers sound','services.msc','devmgmt.msc','updates','firewall','eventvwr','regedit','text','browser','cmd'][i]||'')).toLowerCase().includes(q)})
 search.onkeydown=ev=>{if(ev.key==='Enter')items.find(b=>!b.hidden)?.click();if(ev.key==='Escape'){start=false;draw()}}
 }
 const editor=parent.querySelector('[name=text]')
 if(editor)editor.oninput=parent.querySelector('[name=file]').oninput=()=>{draft={name:parent.querySelector('[name=file]').value,text:editor.value}}
 for(const k of ['cmd','command']){
 const input=parent.querySelector('[name='+k+']')
 let position=-1
 if(input)input.onkeydown=ev=>{
 if(!['ArrowUp','ArrowDown'].includes(ev.key))return
 ev.preventDefault()
 position=Math.max(-1,Math.min((history[k]?.length||0)-1,position+(ev.key==='ArrowUp'?1:-1)))
 input.value=history[k]?.[position]||''
 }
 }
 const notes=parent.querySelector('[name=notes]')
 if(notes)notes.oninput=()=>{s.cases[index].notes=notes.value}
 const stream=parent.querySelector('.chatstream')
 if(stream)stream.scrollTop=stream.scrollHeight
 for(const pane of parent.querySelectorAll('.pane')){
 const w=windows[pane.dataset.index],grip=pane.querySelector('.grip')
 pane.onpointerdown=()=>{pane.style.zIndex=w.z=++z}
 pane.onpointerup=()=>{if(!w.max){w.width=pane.offsetWidth;w.height=pane.offsetHeight}}
 grip.onpointerdown=ev=>{
 if(w.max||ev.target.closest('button'))return
 const x=ev.clientX-w.x,y=ev.clientY-w.y
 grip.setPointerCapture(ev.pointerId)
 grip.onpointermove=ev=>{w.x=Math.max(0,Math.min(parent.querySelector('.screen').clientWidth-pane.offsetWidth,ev.clientX-x));w.y=Math.max(0,Math.min(397,ev.clientY-y));pane.style.left=w.x+'px';pane.style.top=w.y+'px'}
 grip.onpointerup=()=>grip.onpointermove=null
 }
 }
 }
 return {screen,wire}
}
