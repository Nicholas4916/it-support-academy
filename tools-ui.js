import {check} from './forest.js'
import {fileOp,restoreFile,mapDrive,driveAccess,services,service,process} from './station.js'
export function toolsUI(title,s,m,ui){
 const {btn,button,form,field,pick,box,table,e,event,open,edit,result}=ui
 const feedback=x=>result[title]=x
 if(title==='This PC'){
 const folder=m.location||'Documents'
 const nav=[...Object.keys(m.folders),'Recycle Bin',...Object.keys(m.drives).map(k=>k+':')].map(x=>btn(x,()=>{m.location=x;feedback('');open(title)},x===folder)).join('')
 let content=''
 if(folder==='Recycle Bin')content=m.bin.map((x,i)=>button('Restore '+x.name,()=>restoreFile(m,i))).join('')||'Recycle Bin is empty.'
 else if(folder.endsWith(':')){
 const d=m.drives[folder[0]]
 if(!d){m.location='Documents';content='Disconnected'}
 else content=button('Disconnect '+folder,()=>{delete m.drives[folder[0]];m.location='Documents'})+
 (driveAccess(s,m,d.share)?Object.keys(s.sharedFiles[d.share]).map(n=>btn(n,()=>edit(n,d.share))).join(''):'Access denied')
 }else{
 const names=Object.keys(m.folders[folder]).filter(n=>!n.startsWith('.')||m.reg.ShowHidden==='1')
 content=names.map(n=>btn(n,()=>edit(n))).join('')+btn('+ New text file',()=>edit(''))+
 (names.length?form('Apply file action',pick('File','name',names)+pick('Action','op',['copy','move','rename','delete'])+pick('Destination','dest',Object.keys(m.folders),folder)+field('New name (rename only)','next'),f=>{
 event(feedback(fileOp(m,folder,f.name,f.op,['rename','delete'].includes(f.op)?folder:f.dest,f.op==='rename'?f.next:f.name)))
 }):'')
 }
 return nav+form('Create folder',field('Profile folder','folder'),f=>{
 const name=f.folder.trim()
 check(/^[a-z0-9][a-z0-9 _-]{0,30}$/i.test(name)&&!(name in Object.prototype)&&![...Object.keys(m.folders),'Recycle Bin'].some(x=>x.toLowerCase()===name.toLowerCase()),'Choose an unused folder name')
 m.folders[name]={};m.location=name;event('Created '+name)
 })+'<h3>'+e(folder)+'</h3>'+content+'<h3>Network locations</h3>'+Object.keys(s.resourceACL).map(k=>button('\\\\files\\'+k,()=>feedback(driveAccess(s,m,k)?'Access granted · '+Object.keys(s.sharedFiles[k]||{}).join(', '):'Access denied or server unavailable'))).join('')+form('Map network drive',field('Letter','letter','F')+field('Folder','path','\\\\files\\')+box('Reconnect at sign-in','persist',true),f=>{const msg=mapDrive(s,m,f.letter,f.path,f.persist);m.location=f.letter.toUpperCase()[0]+':';event(feedback(msg))})
 }
 if(title==='Services')return '<small>All listed services depend on RPC. Changes to startup type apply at boot.</small>'+table('Service|State|Actions',Object.entries(services).map(([k,n])=>[e(n)+'<br><small>'+k+'</small>',(m[k]?'Running':'Stopped')+' · '+m.modes[k],k==='rpc'?'Required':button((m[k]?'Stop ':'Start ')+n,()=>service(m,k,m[k]?'stop':'start'))+(m[k]?button('Restart '+n,()=>service(m,k,'restart')):'')]))+form('Apply startup type',pick('Service','service',Object.keys(services).filter(x=>x!=='rpc'))+pick('Startup','mode',['Automatic','Manual','Disabled']),f=>{m.modes[f.service]=f.mode;event(f.service+' startup · '+f.mode)})
 if(title==='Task Manager')return '<h3>CPU · '+Math.min(100,Object.values(m.processes).reduce((a,b)=>a+b,0))+'%</h3>'+table('Process|CPU|Status|',Object.entries(m.processes).map(([k,v])=>[e(k),v+'%',k==='Browser'&&m.hung?'Not responding':'Running',button('End '+k,()=>process(m,k,false))]))+form('Run new task',pick('Process','task',['Browser','Editor','explorer']),f=>event(process(m,f.task,true)))+'<h3>Startup</h3>'+button((m.startup?'Disable':'Enable')+' Editor',()=>{m.startup=!m.startup;m.reg.StartEditor=m.startup?'1':'0'})
 if(title==='Device Manager')return '<h3>Cameras</h3>Integrated camera · '+(m.camera?'Working':'Disabled · Code 22')+button(m.camera?'Disable device':'Enable device',()=>{m.camera=!m.camera;m.tested=false})+button('Test camera',()=>feedback((m.tested=m.camera)?'Test pattern received':'No device'))+
 '<h3>Network adapters</h3>Ethernet · '+button(m.ethernet?'Disable Ethernet':'Enable Ethernet',()=>{m.ethernet=!m.ethernet})+
 '<h3>Imaging devices</h3>USB Scanner · '+(m.scanner?'Ready':'Code 22')+button(m.scanner?'Disable scanner':'Enable scanner',()=>{m.scanner=!m.scanner;m.scanTest=false})+button('Test scan',()=>feedback((m.scanTest=m.scanner&&m.image)?'Scan successful':'Check scanner and image acquisition service'))+
 '<h3>Display adapters</h3>'+(m.display==='Faulty'?'Code 10 · 800 × 600':'Working · 1920 × 1080')+(m.nextDriver?' · Restart pending':'')+form('Install driver',pick('Version','driver',['Stable','Faulty'],m.display),f=>{m.nextDriver=f.driver;event('Display driver staged · restart required')})
 if(title==='Control Panel')return btn('Network and Sharing Center',()=>open('Settings'))+btn('Administrative Tools',()=>open('Services'))+btn('Hardware',()=>open('Device Manager'))+'<h3>Sound</h3>'+button('Test audio',()=>{m.soundTest=m.audio?m.reboots:-1;return feedback(m.audio?'Test tone successful':'Audio service unavailable')})+'<h3>Devices and printers</h3>Office Laser · '+(m.spooler?'Ready':'Offline')+m.queue.map(n=>button('Cancel '+n,()=>{m.queue=m.queue.filter(k=>k!==n)})).join('')+button('Print test page',()=>feedback((m.printed=m.spooler&&!m.queue.includes('Draft.pdf'))?'Test page printed':'Spooler unavailable or queue blocked'))
}
