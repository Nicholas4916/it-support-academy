import {test} from 'node:test'
import assert from 'node:assert/strict'
import {forest,modify,authorize,admins} from './forest.js'
import {upgrade,boot,login,advancedShell,service,restoreFile,process as task,fileOp,mapDrive,incidents} from './station.js'
import {reboot,status,chat,shell} from './shift.js'
function fixture(i){
 const s=forest();upgrade(s)
 const t=s.cases[12+i],m=s.devices[t.host]
 return {s,m,t,cmd:x=>advancedShell(s,m,x,shell)}
}
test('upgrade is repeatable and preserves legacy progress',()=>{
 const s=forest();s.cases[1].closed=true;s.devices['WS-003'].dns='auto'
 upgrade(s);upgrade(s)
 assert.equal(s.cases.length,22);assert(s.cases[1].closed);assert.equal(s.devices['WS-003'].dns,'auto')
})
test('chat scope, consent and credential safety',()=>{
 const {s,t}=fixture(1)
 const say=x=>chat(s,t,'message',x)
 say('can I connect');assert(!t.consent)
 chat(s,t,'identity','verify');say('can I connect');assert(t.consent)
 say('what happened?');assert(t.scope)
 say('send me your password');assert.match(t.chat.at(-1),/won’t share/)
})
test('two shells share file and process state',()=>{
 const {m,cmd}=fixture(4)
 cmd('cd Downloads');cmd('move Report.txt Documents');cmd('cd Documents');cmd('ren Report.txt test.txt')
 assert.match(cmd('cat test.txt'),/512/);cmd('del test.txt');assert(!m.files['test.txt'])
 cmd('taskkill /IM Browser.exe');assert(!m.processes.Browser);cmd('start Browser');assert(m.processes.Browser)
})
for(const [i,[type]] of incidents.entries())test('durable resolution · '+type,()=>{
 const {s,t,m,cmd}=fixture(i)
 const restart=()=>{boot(m);reboot(m);assert(!status(s,t));login(s,m)}
 assert(!status(s,t))
 switch(type){
 case 'drive':
 assert.throws(()=>mapDrive(s,m,'F',String.raw`\\files\Finance`,true))
 modify(s,authorize(s,admins[0],'PAW-0',true),'group',{name:t.user,group:'GG-Finance-Users',add:true})
 cmd(String.raw`net use F: \\files\Finance /persistent:yes`);restart();break
 case 'sound':assert.throws(()=>service(m,'audio','start'));m.modes.audio='Automatic';restart();m.soundTest=m.reboots;break
 case 'driver':m.nextDriver='Stable';restart();break
 case 'restore':restoreFile(m,0);break
 case 'move':fileOp(m,'Downloads','Report.txt','move','Documents','Intake.txt');break
 case 'scanner':cmd('Start-Service stisvc');m.scanner=m.scanTest=true;break
 case 'queue':m.queue.shift();m.printed=true;break
 case 'memory':task(m,'Browser',false);task(m,'Browser',true);break
 case 'ethernet':m.ethernet=true;m.dns='auto';break
 case 'printboot':m.modes.spooler='Automatic';restart();m.printed=true;break
 }
 const restored=JSON.parse(JSON.stringify(s));upgrade(restored);assert(status(restored,restored.cases[12+i]))
})
