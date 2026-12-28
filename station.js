import {check,access,probe,server} from './forest.js'
export const incidents=[
 ['drive','Finance drive missing','I transferred to Finance and my F: drive is gone.','My manager approved Finance access. I need F: mapped to \\\\files\\Finance and available after I sign in again.'],
 ['sound','No meeting audio','My headset stopped playing sound.','Windows says the audio service is unavailable. Please check that it works after a restart too.'],
 ['driver','Display stuck at low resolution','The screen looks stretched after yesterday’s driver change.','Device Manager showed Code 10 after the new display driver. I need 1920 × 1080 again.'],
 ['restore','Deleted handover notes','I deleted Handover.txt by accident.','It was in Documents. I need the original notes, including the shift reference.'],
 ['move','Report in the wrong folder','Our import tool cannot find the report.','The file Report.txt is in Downloads. Move the original into Documents and rename it Intake.txt.'],
 ['scanner','Scanner unavailable','Windows cannot find the office scanner.','I saw Code 22. The scanning application also says the image acquisition service is stopped.'],
 ['queue','Stuck print queue','An old draft blocks every print job.','You have my approval to cancel Draft.pdf. Please keep Invoice.pdf and send a test page.'],
 ['memory','Browser unresponsive','The browser freezes when I open my timesheet.','Other programs work. I saved my tabs. Please reopen the browser without restarting the PC.'],
 ['ethernet','Ethernet disconnected','The office network disappeared.','I disabled an adapter trying to fix my VPN. We use automatic IP and DNS settings here.'],
 ['printboot','Printer fails every morning','I can print until the next reboot.','It happened again after signing in today. Please restart and print a test page afterward.']
]
export const services={spooler:'Print Spooler',updates:'Windows Update',audio:'Windows Audio',image:'Windows Image Acquisition',rpc:'Remote Procedure Call'}
export function upgrade(s){
 for(const [i,[type,title,issue,detail]] of incidents.entries()){
 if(s.cases.some(t=>t.type===type))continue
 const host='WS-'+String(i+13).padStart(3,'0'),user=['riley.013','jamie.014','jordan.015','taylor.016','morgan.017','casey.018','avery.019','riley.020','jamie.021','jordan.022'][i]
 const account=s.users.find(u=>u.name.endsWith('.'+String(i+13).padStart(3,'0')))?.name||user
 const ip='192.168.50.'+(112+i)
 s.devices[host]={host,user:account,ip,lease:ip,dns:'auto',dhcp:true,spooler:true,camera:true,updates:true,patched:true,firewall:true,rule:'Allow',processes:{explorer:4,Browser:12},startup:false,files:{'Welcome.txt':'Welcome to corp.local'},events:['Interactive logon · '+account,issue],history:[],reg:{ShowHidden:'0',StartEditor:'0'}}
 s.cases.push({title,issue,detail,type,user:account,host,chat:[issue],notes:'',attempts:0})
 }
 s.sharedFiles??={Finance:{'Budget.txt':'FY27 • Department budget\nQuarterly review pending.'}}
 for(const t of s.cases){
 const m=s.devices[t.host]
 if(!m||m.stationVersion)continue
 Object.assign(m,{stationVersion:1,power:'desktop',audio:true,image:true,rpc:true,scanner:true,ethernet:true,display:'Stable',queue:[],modes:Object.fromEntries(Object.keys(services).map(k=>[k,'Automatic'])),drives:{},folders:{Documents:m.files,Downloads:{},Desktop:{}},bin:[]})
 if(t.type==='sound'){m.audio=false;m.modes.audio='Disabled'}
 if(t.type==='driver')m.display='Faulty'
 if(t.type==='restore')m.bin.push({folder:'Documents',name:'Handover.txt',content:'Shift A • REF-712'})
 if(t.type==='move')m.folders.Downloads['Report.txt']='Batch 512 • monthly report'
 if(t.type==='scanner'){m.image=false;m.scanner=false}
 if(t.type==='queue')m.queue=['Draft.pdf','Invoice.pdf']
 if(t.type==='memory'){m.hung=true;m.processes.Browser=97}
 if(t.type==='ethernet'){m.ethernet=false;m.dns='192.168.50.99'}
 if(t.type==='printboot'){m.modes.spooler='Manual';m.spooler=false}
 }
 for(const m of Object.values(s.devices))if(m.folders)m.folders.Documents=m.files
}
export function driveAccess(s,m,share){
 return m.ethernet&&m.ip.startsWith('192.168.50.')&&+m.ip.split('.')[3]>1&&+m.ip.split('.')[3]<255&&access(s,m.user,share,m.ip,m.dns,m.host)
}
export function mapDrive(s,m,letter,path,persist){
 letter=letter.toUpperCase().replace(/:$/,'')
 check(/^[D-Z]$/.test(letter)&&!m.drives[letter],'Select a free letter D through Z')
 const share=Object.keys(s.resourceACL).find(x=>('\\\\files\\'+x).toLowerCase()===path.trim().toLowerCase())
 check(share&&driveAccess(s,m,share),'Check the UNC path, DNS and effective share permissions.')
 m.drives[letter]={share,persist:!!persist};s.sharedFiles[share]??={}
 return 'Mapped '+letter+': to '+path
}
export function service(m,k,verb){
 check(Object.hasOwn(services,k),'Unknown service')
 check(k!=='rpc','RPC is required by the management channel')
 if(verb!=='stop')check(m.modes[k]!=='Disabled'&&m.rpc,'Service disabled or dependency unavailable')
 if(verb==='restart')m.events.unshift(services[k]+' stopped')
 m[k]=verb!=='stop'
 return services[k]+(m[k]?' running':' stopped')
}
export function process(m,name,run){
 const key=['Browser','Editor','explorer'].find(x=>x.toLowerCase()===name.toLowerCase().replace(/\.exe$/,''))
 check(key,'Available tasks: Browser, Editor, explorer')
 if(run){check(!m.processes[key],'Process already running');m.processes[key]={Browser:12,Editor:15,explorer:4}[key]}
 else{check(m.processes[key],'Process not running');delete m.processes[key];if(key==='Browser')m.hung=false}
 return key+(run?' started':' ended')
}
export function fileOp(m,folder,name,op,destination=folder,next=name){
 const src=m.folders[folder],dest=m.folders[destination]
 check(Object.hasOwn(m.folders,folder)&&Object.hasOwn(m.folders,destination)&&Object.hasOwn(src,name),'File not found')
 if(op==='delete'){m.bin.unshift({folder,name,content:src[name]});delete src[name];return 'Moved to Recycle Bin'}
 check(/^[\w .-]+\.txt$/i.test(next)&&!Object.hasOwn(dest,next),'Choose an unused .txt filename')
 dest[next]=src[name];if(op!=='copy')delete src[name]
 return op+' · '+next
}
export function restoreFile(m,i){
 const x=m.bin[i];check(x&&!Object.hasOwn(m.folders[x.folder],x.name),'File exists')
 m.folders[x.folder][x.name]=x.content;m.bin.splice(i,1);return 'Restored '+x.name
}
export function boot(m){
 m.power='login'
 for(const k of Object.keys(services))m[k]=m.modes[k]==='Automatic'
 if(m.nextDriver){m.display=m.nextDriver;delete m.nextDriver}
 for(const k of Object.keys(m.drives))if(!m.drives[k].persist)delete m.drives[k]
 m.processes={explorer:4,Browser:12};m.hung=false;m.printed=false;m.tested=false
}
export function login(s,m){
 check(m.power==='login','Start the computer first')
 const result=probe(s,m.user,m.ip,m.dns,'Kerberos',false,m.host)
 check(result.startsWith('Ready')||result==='DNS or controller unavailable',result)
 m.power='desktop'
 return result.startsWith('Ready')?'Employee signed in · '+result:'Cached employee session · offline'
}
export function solved(s,t,m){
 switch(t.type){
 case 'drive':return m.drives.F?.share==='Finance'&&m.drives.F.persist&&driveAccess(s,m,'Finance')
 case 'sound':return m.audio&&m.modes.audio==='Automatic'&&m.soundTest===m.reboots&&m.reboots>0
 case 'driver':return m.display==='Stable'&&!m.nextDriver&&m.reboots>0
 case 'restore':return m.files['Handover.txt']==='Shift A • REF-712'
 case 'move':return m.files['Intake.txt']==='Batch 512 • monthly report'&&!m.folders.Downloads['Report.txt']
 case 'scanner':return m.image&&m.scanner&&m.scanTest
 case 'queue':return m.spooler&&m.printed&&!m.queue.includes('Draft.pdf')&&m.queue.includes('Invoice.pdf')
 case 'memory':return !m.hung&&m.processes.Browser===12 
 case 'ethernet':return m.ethernet&&m.dhcp&&m.dns==='auto'
 case 'printboot':return m.spooler&&m.modes.spooler==='Automatic'&&m.printed&&m.reboots>0
 }
}
export function advancedShell(s,m,line,old){
 const [cmd='',a='',b='',c='']=line.trim().split(/\s+/),op=cmd.toLowerCase(),key=Object.keys(services).find(k=>k===a.toLowerCase()||({wuauserv:'updates',audiosrv:'audio',stisvc:'image'})[a.toLowerCase()]===k)
 if(op==='help')return old(s,m,'help')+'\ncd Documents | Downloads | Desktop, pwd, copy FILE FOLDER, move FILE FOLDER, ren FILE NAME, del FILE, net use, net use F: \\\\files\\Finance /persistent:yes, net use F: /delete, sc query, Restart-Service NAME, net start NAME, net stop NAME, Get-Process, taskkill /IM NAME, start NAME, Get-NetAdapter, Get-DnsClientServerAddress, Resolve-DnsName HOST, Test-Connection HOST, systeminfo, cls'
 if(op==='get-netadapter')return 'Ethernet · '+(m.ethernet?'Up':'Disabled')
 if(op==='get-dnsclientserveraddress')return m.dns==='auto'?'192.168.50.10, 192.168.50.11':m.dns
 if(op==='ipconfig'&&!m.ethernet)return 'Ethernet · Media disconnected'
 if(op==='systeminfo')return m.host+' · Windows 10 (simulated) · '+(s.computers.find(x=>x.name===m.host)?.joined?'corp.local':'WORKGROUP')+' · 8 GB RAM'
 if(op==='get-process')return old(s,m,'tasklist')
 if(op==='taskkill'&&a.toLowerCase()==='/im')return process(m,b,false)
 if(op==='start')return process(m,a,true)
 if(op==='net'&&a.toLowerCase()==='use'){
 if(!b)return Object.entries(m.drives).map(([k,v])=>k+': \\\\files\\'+v.share).join('\n')||'No mapped drives'
 if(c.toLowerCase()==='/delete'){const k=b[0].toUpperCase();check(m.drives[k],'Drive not found');delete m.drives[k];return 'Disconnected'}
 return mapDrive(s,m,b,c,/\/persistent:yes/i.test(line))
 }
 if(op==='net'&&/^(start|stop)$/i.test(a))return advancedShell(s,m,a+'-Service '+b,old)
 if(op==='sc'&&a.toLowerCase()==='query'||op==='get-service')return Object.keys(services).filter(k=>!key||key===k).map(k=>k+' · '+(m[k]?'Running':'Stopped')+' · '+m.modes[k]).join('\n')
 if(/^(start|stop|restart)-service$/.test(op))return service(m,key,op.split('-')[0])
 if(op==='resolve-dnsname'||op==='test-connection')return old(s,m,(op==='resolve-dnsname'?'nslookup ':'ping ')+a)
 if(op==='cd'&&a){const target=Object.keys(m.folders).find(x=>x.toLowerCase()===a.toLowerCase());check(target,'Unknown profile folder');m.cwd=target}
 const folder=m.cwd||'Documents',files=m.folders[folder]
 if(['cd','pwd','get-location'].includes(op))return 'C:\\Users\\'+m.user+'\\'+folder
 if(['dir','ls','get-childitem'].includes(op))return Object.keys(files).join('\n')||'(empty)'
 const name=Object.keys(files).find(x=>x.toLowerCase()===a.toLowerCase())
 if(['type','cat','get-content'].includes(op))return files[name]??'File not found'
 if(op==='del')return fileOp(m,folder,name,'delete')
 if(op==='ren')return fileOp(m,folder,name,'rename',folder,b)
 if(op==='move'||op==='copy')return fileOp(m,folder,name,op,Object.keys(m.folders).find(k=>k.toLowerCase()===b.toLowerCase())||'')
 return old(s,m,line)
}
