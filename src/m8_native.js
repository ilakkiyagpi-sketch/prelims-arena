/* ===== Android app layer (Capacitor). Active only inside the APK; the website is unchanged. =====
   Web Push does not exist in an Android WebView, so reminders here are scheduled on the phone itself
   (5:30 am, 2 pm, 10 pm) and re-planned from today's progress every time the app saves progress.
   Backups are shared through the Android share sheet (a browser-style download does not work in a WebView). */
var NATIVE=!!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform());
if(NATIVE)(function(){
  var P=Capacitor.Plugins||{},LN=P.LocalNotifications,CH="study",perm="prompt",lastKey="",busy=false,again=null;
  var REL="https://github.com/ilakkiyagpi-sketch/prelims-arena/releases/download/latest-apk/";
  function dayNo(ds){var d=pd(ds);return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)}
  function at(ds,h,m){var d=pd(ds);d.setHours(h,m,0,0);return d}
  function days(a,b){return Math.round((Date.parse(b)-Date.parse(a))/864e5)}
  function plural(n,w){return n+" "+w+(n>1?"s":"")}
  /* UPSC CSE 2027 key dates, same wording as the earlier web reminders */
  function kdText(ds){
    var applied=!!(DB.recs.kd_applied&&DB.recs.kd_applied.done&&!DB.recs.kd_applied.del);
    var dOpen=days(ds,"2027-01-13"),dLast=days(ds,"2027-02-02"),dPre=days(ds,"2027-05-23");
    if(dOpen===0)return "UPSC CSE 2027 notification is out today – applications open on upsconline.gov.in.";
    if(!applied&&dLast>=0&&dOpen<0&&(dLast<=3||dLast%5===0))return dLast===0?"Today is the LAST DAY to apply for CSE 2027.":"CSE 2027 application closes in "+plural(dLast,"day")+" (2 Feb). Tap \"I have applied\" in the app once done.";
    if(dPre>0&&dPre<=14)return plural(dPre,"day")+" to Prelims.";
    return "";
  }
  function plan(o,ds){
    var td=today(),tm=addDays(td,1),parts=[],head="";
    var kd=kdText(ds);if(kd)parts.push(kd);
    var set="",nt="",ca="",due=0,back=0;
    if(ds===td){set=o.set;nt=o.nt;ca=o.ca;due=o.due;back=o.backlog}
    else if(ds===tm){set=o.tset;nt=o.tnt;ca=o.ca;due=o.due;back=o.done?o.backlog:0}
    if(set)parts.push("Subject: "+set+".");
    if(nt)parts.push("Read the notes first ("+nt+").");
    if(ca)parts.push("Current affairs: "+ca+".");
    if(due)parts.push(plural(due,"mistake")+" due for revision.");
    if(back)parts.push("Catch-up: "+back*10+" questions behind – today's catch-up part is ready.");
    var t0=TESTS.filter(function(t){return t.date===ds})[0],t1=TESTS.filter(function(t){return t.date===addDays(ds,1)})[0];
    if(t0)parts.push("Shankar test today, 2 pm: "+t0.name+".");else if(t1)parts.push("Shankar test tomorrow: "+t1.name+". Revise its notes and mistakes today.");
    if(ds===td&&o.streak)head="Day "+(o.streak+1)+" of your streak. ";
    else if(ds===tm&&o.done&&o.streak)head="Day "+(o.streak+1)+" of your streak. ";
    else if(ds===tm&&!o.done)head="Yesterday fell short – fresh start today. ";
    return head+(parts.join(" ")||"Open the app for today's sets.");
  }
  function build(o){
    var td=today(),now=Date.now(),out=[],g=goalOf({s:o.s,c:o.c}),nothing=g.tot===0;
    for(var i=0;i<7;i++){
      var ds=addDays(td,i),n=dayNo(ds)*10,isT=i===0;
      var m=at(ds,5,30);
      if(m.getTime()>now+60000)out.push({id:n,title:"Good morning – today's 50 + 25",body:plan(o,ds),schedule:{at:m,allowWhileIdle:true},channelId:CH,extra:{go:"x"}});
      var a=at(ds,14,0);
      if(a.getTime()>now+60000&&(!isT||nothing))out.push({id:n+1,title:"Nothing done yet today",body:"One part of 10 questions takes about 10 minutes. Start one now and the day is moving.",schedule:{at:a,allowWhileIdle:true},channelId:CH,extra:{go:"b10"}});
      var z=at(ds,22,0);
      if(z.getTime()>now+60000&&(!isT||!g.done)){
        var left=75-g.tot,streak=isT?o.streak:0;
        var body=(!isT||nothing)?"Today is still open. 10 questions before bed keeps you on track"+(streak?" and protects your "+streak+"-day streak":"")+".":left+" question"+(left>1?"s":"")+" left today ("+(50-g.s)+" subject, "+(25-g.c)+" current affairs). Smallest next step: one 10-minute part.";
        out.push({id:n+2,title:(!isT||nothing)?"Last call for today":g.tot+" of 75 done – almost there",body:body,schedule:{at:z,allowWhileIdle:true},channelId:CH,extra:{go:"b10"}});
      }
    }
    return out;
  }
  function cancelOurs(){
    return LN.getPending().then(function(r){
      var ids=(r.notifications||[]).filter(function(x){return x.id>=100000}).map(function(x){return {id:x.id}});
      return ids.length?LN.cancel({notifications:ids}):null;
    });
  }
  function run(o){
    if(busy){again=o;return}
    busy=true;
    cancelOurs().then(function(){var l=build(o);return l.length?LN.schedule({notifications:l}):null})
      .catch(function(e){lastKey=""})
      .then(function(){busy=false;if(again){var x=again;again=null;run(x)}});
  }
  /* called from nudgeStatus() after every save of progress */
  window.nativeNudge=function(o){
    if(!LN||!DB.meta.natRemind||perm!=="granted")return;
    var key=JSON.stringify(o);if(key===lastKey)return;lastKey=key;run(o);
  };
  function channel(){return LN.createChannel({id:CH,name:"Study reminders",description:"5:30 am plan, 2 pm and 10 pm nudges",importance:4,visibility:1,vibration:true}).catch(function(){})}
  function exactCheck(){
    if(!LN.checkExactNotificationSetting)return;
    return LN.checkExactNotificationSetting().then(function(r){
      if(r&&r.exact_alarm&&r.exact_alarm!=="granted"){
        toast("For on-time reminders, switch on \"Alarms & reminders\" for this app on the next screen.",6000);
        setTimeout(function(){LN.changeExactNotificationSetting().catch(function(){})},2200);
      }
    }).catch(function(){});
  }
  if(LN){
    remindState=function(){if(perm==="denied")return "denied";return (perm==="granted"&&DB.meta.natRemind)?"on":"off"};
    var oldAction=remindAction;
    remindAction=function(a){
      if(a==="hide")return oldAction(a);
      if(a==="test"){
        LN.schedule({notifications:[{id:1,title:"Prelims Arena",body:sampleBody(),channelId:CH,schedule:{at:new Date(Date.now()+2000)}}]}).then(function(){toast("A sample reminder will appear in a moment.")}).catch(function(){toast("Could not show a sample.")});
        return;
      }
      if(a==="off"){
        DB.meta.natRemind=false;saveStore();
        cancelOurs().catch(function(){}).then(function(){lastKey="";render();toast("Reminders turned off on this phone.")});
        return;
      }
      LN.requestPermissions().then(function(r){
        perm=r.display;
        if(perm!=="granted"){render();toast("Notifications were not allowed.");return}
        DB.meta.natRemind=true;saveStore();
        return channel().then(function(){lastKey="";nudgeStatus();render();toast("Reminders are on. The first one comes at the next reminder time.");return exactCheck()});
      }).catch(function(e){toast("Could not turn on reminders: "+((e&&e.message)||"unknown error"))});
    };
    var oldCard=remindCard;
    remindCard=function(c){
      return oldCard(c).replace(/<p class="bad-t small">Reminders need Google Sheet sync[\s\S]*?<\/p>/,"")
        .replace("Turn this on once on each device where you want reminders. Messages use your latest synced progress, so they stay quiet once the day is done.","Messages follow your progress on this phone, so they stay quiet once the day is done.");
    };
    LN.checkPermissions().then(function(r){
      var was=perm;perm=r.display;
      if(DB.meta.natRemind&&perm==="granted")channel();
      if(was!==perm&&!QZ)try{render()}catch(e){}
    }).catch(function(){});
    LN.addListener("localNotificationActionPerformed",function(e){
      var go=e&&e.notification&&e.notification.extra&&e.notification.extra.go;
      if(go)setTimeout(function(){location.hash="#today&go="+go;try{handleGo()}catch(x){}},1500);
    });
  }
  /* backup: write a file, then open the Android share sheet (save to Drive, send on WhatsApp, and so on) */
  if(P.Filesystem&&P.Share){
    exportBackup=function(){
      var data={app:"prelims-arena",v:2,exported:new Date().toISOString(),recs:DB.recs};
      P.Filesystem.writeFile({path:"prelims-arena-backup-"+today()+".json",data:JSON.stringify(data),directory:"CACHE",encoding:"utf8"})
        .then(function(r){return P.Share.share({title:"Prelims Arena backup",url:r.uri,dialogTitle:"Save your backup"})})
        .catch(function(e){var m=String(e&&e.message||e);if(!/cancel/i.test(m))toast("Could not export the backup: "+m)});
    };
  }
  /* update check: the build workflow publishes version.json beside the APK */
  function apkBar(){
    if($("apkbar"))return;
    var b=document.createElement("div");b.id="apkbar";b.className="updbar";
    b.innerHTML='<span>A new version of the app is ready.</span><button class="btn small primary">Update</button><button class="btn small ghost">Later</button>';
    var bt=b.querySelectorAll("button");
    bt[0].onclick=function(){window.open(REL+"prelims-arena.apk","_system")};
    bt[1].onclick=function(){b.remove()};
    document.body.appendChild(b);
  }
  function checkUpdate(){
    var last=0;try{last=+localStorage.getItem("pa_upd_check")||0}catch(e){}
    if(Date.now()-last<6*36e5||!P.CapacitorHttp)return;
    fetch("native-build.json").then(function(r){return r.json()}).then(function(b){
      if(!b.build)return;
      return P.CapacitorHttp.get({url:REL+"version.json"}).then(function(r){
        var v=typeof r.data==="string"?JSON.parse(r.data):r.data;
        try{localStorage.setItem("pa_upd_check",String(Date.now()))}catch(e){}
        if(v&&v.build>b.build)apkBar();
      });
    }).catch(function(){});
  }
  setTimeout(checkUpdate,6000);
})();
