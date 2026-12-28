import {solved} from './station.js'
import {access,probe,server,check,protocolTest} from './forest.js'
export const catalog=[
 ['Finance drive denied','The Finance folder vanished after I transferred. I need the budget file.','Finance access is approved by the controller. My other drives open.','share'],
 ['Cannot sign in','I tried my password a few times. Now Windows rejects every attempt.','The sign-in screen says my account is locked out.','lock'],
 ['Internal sites unavailable','I can reach our router but none of the company names work.','This started after I tried a manual DNS setting.','dns'],
 ['Print jobs stalled','My reports never print.','Other people can print. My print queue will not open.','print'],
 ['Blank camera','The camera is missing in my calls.','The meeting app cannot detect a camera.','camera'],
 ['Update keeps failing','My computer keeps asking me to update.','I see 0x8024001E. I have time to reboot.','update'],
 ['Laptop slow after restart','My computer freezes every morning.','The video editor keeps starting on its own.','cpu'],
 ['Address conflict','I lost network access after moving desks.','My old static address is still configured. This floor uses DHCP.','ip'],
 ['Portal blocked','Only the payroll site is blocked.','The firewall reports a denied outbound HTTPS request.','firewall'],
 ['Password forgotten','I forgot my sign-in password.','I can use a temporary password and change it on first sign-in.','password'],
 ['Workgroup after rebuild','My login stopped working after the laptop was rebuilt.','System properties show WORKGROUP.','join'],
 ['Legacy name resolution','Security flagged a workstation policy exception.','Please check LLMNR on this machine. A legacy exception was linked.','policy']
]
export function seedShift(s){
 if(s.cases.length)return
 catalog.forEach(([title,issue,detail,type],i)=>{
 const user=s.users[i===0?1:i===1?0:i].name,host='WS-'+String(i+1).padStart(3,'0')
 const m=s.devices[host]={host,user,ip:'192.168.50.'+(100+i),lease:'192.168.50.'+(100+i),dns:'auto',dhcp:true,spooler:true,camera:true,updates:true,patched:true,pending:false,firewall:true,rule:'Allow',processes:{explorer:4,Browser:12},startup:false,files:{'.support.txt':'Internal workstation inventory · '+host,'Welcome.txt':'Service Desk • corp.local\nReport your hostname and exact error when opening a ticket.'},events:['Interactive logon · '+user],history:[],reg:{ShowHidden:'0',StartEditor:'0'}}
 if(type==='dns')m.dns='192.168.50.99'
 if(type==='ip'){m.ip='192.168.44.19';m.dhcp=false}
 if(type==='print')m.spooler=false
 if(type==='camera')m.camera=false
 if(type==='update'){m.updates=false;m.patched=false;m.history.push('KB-LAB-12 · failed 0x8024001E')}
 if(type==='cpu'){m.startup=true;m.reg.StartEditor='1';m.processes.Editor=85}
 if(type==='firewall')m.rule='Block'
 if(type==='join')s.computers[i].joined=false
 if(type==='policy'){
 s.ous.push('Legacy Clients');s.ouParents['Legacy Clients']='Workstations';s.ouProtection['Legacy Clients']=true;s.computers[i].ou='Legacy Clients'
 s.policies.push({name:'GPO-Legacy',filter:'',settings:{LLMNR:'Allow'}})
 s.links.push({name:'GPO-Legacy',ou:'Legacy Clients'})
 }
 s.cases.push({title,issue,detail,type,user,host,chat:[issue],notes:'',attempts:0})
 })
}
export const network=m=>m.ethernet!==false&&m.ip.startsWith('192.168.50.')&&+m.ip.split('.')[3]>1&&+m.ip.split('.')[3]<255
export function status(s,t){
 const m=s.devices[t.host],u=s.users.find(u=>u.name===t.user)
 if(!m||!u||!network(m)||m.power&&m.power!=='desktop')return false
 if(!probe(s,t.user,m.ip,m.dns,'Kerberos',false,t.host).startsWith('Ready'))return false
 const extra=solved(s,t,m);if(extra!==undefined)return !!extra
 return {share:access(s,t.user,'Finance',m.ip,m.dns,t.host),lock:!u.locked,dns:!!server(s,m.ip,m.dns),print:m.spooler&&m.printed,camera:m.camera&&m.tested,update:m.patched&&!m.pending,cpu:!m.startup&&!m.processes.Editor&&m.reboots>0,ip:m.dhcp&&m.ip===m.lease,firewall:m.firewall&&m.rule==='Allow'&&m.portal,password:u.resets>0&&u.changedAfterReset===u.resets&&!u.mustChange,join:s.computers.some(c=>c.name===t.host&&c.joined),policy:protocolTest(s,t.host,'LLMNR',m.ip,m.dns)==='Blocked by Group Policy'}[t.type]||false
}
export function chat(s,t,intent,message){
 check(!t.closed)
 let reply=''
 if(intent==='identity'){t.verified=true;reply='Callback verified through the training directory. Account '+t.user+' on '+t.host+'.'}
 if(intent==='scope'){t.scope=true;reply=t.detail}
 if(intent==='consent'){check(t.verified,'Verify identity by callback first');t.consent=true;reply='Yes, you can connect to '+t.host+' now.'}
 if(intent==='retest'){t.retested=!!status(s,t);if(!t.retested)t.attempts++;reply=t.retested?'It works now. Thanks for checking!':'I still have the problem.'}
 if(intent==='message'){
 check(message.trim(),'Write a message')
 const m=s.devices[t.host]
 if(/(send|tell|share|give).*(password|passcode|mfa|code)/i.test(message))reply='I won’t share credentials in chat. Please use the verified reset process.'
 else if(/restart|reboot|shut down/i.test(message))reply=t.type==='memory'?'Please keep my PC running. I have unsaved work in other programs.':'I saved my work. Go ahead and restart if needed.'
 else if(/can i connect|permission|remote access|remote in/i.test(message)){t.consent=!!t.verified;reply=t.verified?'You have my permission to connect to '+t.host+'.':'Please verify my identity by callback first.'}
 else if(/host|asset|computer name|ip address/i.test(message))reply=t.verified?'My device is '+t.host+' at '+m.ip+'.':'Please call me back to verify first.'
 else if(/try again|retest|working now|test again/i.test(message)){t.retested=!!status(s,t);if(!t.retested)t.attempts++;reply=t.retested?'That worked. You can close the ticket.':m.power==='off'?'The PC is off.':m.power==='login'?'I’m at the sign-in screen.':'Still failing. '+t.detail}
 else if(/when|start|error|detail|other|scope|happen|what|since|affect|symptom/i.test(message)){t.scope=true;reply=t.detail}
 else reply=t.retested?'Everything is working again. Thanks!':t.consent?'Thanks. Let me know when I should test again.':'Thanks. I’m available for a callback.'
 }
 t.chat.push('You · '+message,reply)
}
export function closeCase(s,t,notes){
 check(!t.closed&&t.verified&&t.scope&&t.retested&&status(s,t),'Verify identity, gather details and have the employee retest a working solution.')
 check(t.remote||['password','join','policy','lock'].includes(t.type),'Connect and verify this workstation first.')
 check(notes.trim().length>=24,'Document the cause, change and test (24+ characters).')
 t.notes=notes;t.closed=true;t.consent=false
 t.score=Math.max(50,100-(t.type==='memory'&&s.devices[t.host].reboots?20:0)-5*t.attempts-(s.time-t.start>120?10:0))
 return {id:'enterprise-'+t.type,title:t.title,mode:'Enterprise shift',score:t.score,fixed:true,date:new Date().toISOString()}
}
export function reboot(m){
 m.reboots=(m.reboots||0)+1
 if(m.pending){m.patched=true;m.pending=false;m.history.unshift('KB-LAB-12 · installed')}
 if(m.startup)m.processes.Editor=85;else delete m.processes.Editor
 m.processes.explorer=4;m.processes.Browser=12
 m.events.unshift('System restart '+m.reboots)
}
export function shell(s,m,input){
 const cmd=input.trim().toLowerCase(),dc=network(m)&&server(s,m.ip,m.dns)
 if(cmd==='help')return 'hostname, whoami, ipconfig /all, ipconfig /renew, nslookup files.corp.local, ping HOST, gpresult /r, tasklist, Get-Service, Start-Service Spooler, dir, type FILE'
 if(cmd==='hostname')return m.host
 if(cmd==='whoami')return 'CORP\\'+m.user
 if(cmd==='ipconfig /renew'){if(!m.dhcp)return 'DHCP disabled';m.ip=m.lease;return m.ip}
 if(/^ipconfig( \/all)?$/.test(cmd))return 'IPv4 '+m.ip+'\nGateway 192.168.50.1\nDHCP '+m.dhcp+'\nDNS '+(m.dns==='auto'?'192.168.50.10, 192.168.50.11':m.dns)
 if(/^(nslookup|ping) /.test(cmd)){
 const x=cmd.split(' ')[1],ip=dc&&s.replicas[dc.version].records[x]
 if(cmd.startsWith('nslookup'))return ip||'No response or unknown host'
 return network(m)&&[...s.dc.nodes.filter(n=>n.online).map(n=>n.ip),'192.168.50.1','192.168.50.20'].includes(ip||x)?'Reply from '+(ip||x):'Request timed out'
 }
 if(cmd==='gpresult /r')return ['SMBv1','NetBIOS','LLMNR'].map(k=>k+' '+protocolTest(s,m.host,k,m.ip,m.dns)).join('\n')
 if(cmd==='tasklist')return Object.entries(m.processes).map(x=>x.join(' ')).join('\n')
 if(cmd==='get-service')return 'Spooler '+(m.spooler?'Running':'Stopped')+'\nwuauserv '+(m.updates?'Running':'Stopped')
 if(/^(start|stop)-service (spooler|wuauserv)$/.test(cmd)){m[cmd.endsWith('spooler')?'spooler':'updates']=cmd.startsWith('start');return shell(s,m,'get-service')}
 if(cmd==='dir')return Object.keys(m.files).join('\n')
 if(cmd.startsWith('type '))return m.files[Object.keys(m.files).find(x=>x.toLowerCase()===cmd.slice(5))]||'File not found'
 return 'Unknown lab command. Type help.'
}
