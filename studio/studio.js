const $ = selector => document.querySelector(selector)
const all = selector => [...document.querySelectorAll(selector)]
const icon = id => '<svg class="ic" aria-hidden="true"><use href="#i-'+id+'"/></svg>'
const stamp = t => '00:'+String(Math.floor(t)).padStart(2,'0')
const theme = document.documentElement
const reel = $('#reel'), player = $('#player'), film = $('#film'), concept = $('#concept')
const seek = $('#seek'), track = $('#track')
const reduced = matchMedia('(prefers-reduced-motion:reduce)')
let visible = true, paused = false
function menu(open){
  $('header').classList.toggle('expanded',open)
  $('#menu').setAttribute('aria-expanded',String(open))
}
$('#menu').onclick=()=>menu(!$('header').classList.contains('expanded'))
document.addEventListener('click',e=>{if(!e.target.closest('#menu'))menu(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)})
$('#theme').onclick=()=>{
  theme.dataset.theme=theme.dataset.theme==='light'?'dark':'light'
  try{localStorage.theme=theme.dataset.theme}catch{}
}

function schedule(){
  if(paused||document.hidden||!visible||player.open||concept.open)reel.pause()
  else reel.play().catch(()=>{if(reel.paused)updatePlayback()})
}
function updatePlayback(){
  $('#pause').innerHTML=icon(reel.paused?'play':'pause')
  $('#pause').setAttribute('aria-label',reel.paused?'Play video':'Pause video')
  $('#screen').classList.toggle('paused',reel.paused)
}
function updateSound(){
  $('#sound').innerHTML=icon(reel.muted?'mute':'sound')+(reel.muted?'Sound off':'Sound on')
  $('#sound').setAttribute('aria-pressed',String(!reel.muted))
}
function onDuration(){
  if(Number.isFinite(reel.duration)){
    seek.max=reel.duration
    $('#duration').textContent=stamp(reel.duration)
  }
}
reel.onloadedmetadata=onDuration
onDuration()
reel.onplay=reel.onpause=updatePlayback
reel.onvolumechange=updateSound
reel.ontimeupdate=()=>{
  seek.value=reel.currentTime
  $('#time').textContent=stamp(reel.currentTime)
  track.style.setProperty('--pct',100*reel.currentTime/seek.max+'%')
}
seek.oninput=()=>{reel.currentTime=Number(seek.value)}
$('#pause').onclick=()=>{paused=!reel.paused;schedule()}
$('#sound').onclick=()=>{
  reel.muted=!reel.muted
  if(!reel.muted){paused=false;schedule()}
}
function previewAt(x){
  const pos=Math.max(0,Math.min(1,x))
  const frame=Math.min(14,Math.floor(pos*15))
  track.style.setProperty('--hover',pos*100+'%')
  $('.peek div').style.backgroundPosition=(frame*100/14)+'% 0'
  $('.peek span').textContent=stamp(pos*seek.max)
  $('.peek').hidden=false
}
seek.onpointermove=e=>{
  const box=track.getBoundingClientRect()
  previewAt((e.clientX-box.left)/box.width)
}
seek.onpointerleave=seek.onblur=seek.onpointercancel=()=>{$('.peek').hidden=true}
seek.onpointerup=e=>{if(e.pointerType!=='mouse')$('.peek').hidden=true}
seek.onkeyup=()=>previewAt(seek.value/seek.max)
if(!reduced.matches)$('#screen').onpointermove=e=>{
  if(e.pointerType==='mouse')$('.backdrop').style.setProperty('--px',e.clientX/window.innerWidth*60+'%')
}
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()}).observe($('#screen'))
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)film.pause()
  schedule()
})

// The fragment selects a film. Timestamps can be shared without loading a second player.
const videos={
  'blue-hour':{title:'Blue Hour',poster:'train-cut',next:'episode-1',cta:'Watch the series'},
  'episode-1':{title:'The Hidden Heir / EP 01',file:'heir-01',poster:'heir',next:'episode-2',cta:'Episode 02',autoNext:true},
  'episode-2':{title:'The Hidden Heir / EP 02',file:'heir-02',poster:'call',next:'episode-3',cta:'Episode 03',autoNext:true},
  'episode-3':{title:'The Hidden Heir / EP 03',file:'heir-03',poster:'silk',next:'episode-4',cta:'Episode 04',autoNext:true},
  'episode-4':{title:'The Hidden Heir / EP 04',file:'heir-04',poster:'question',duration:30,next:'episode-5',cta:'Episode 05',autoNext:true},
  'episode-5':{title:'The Hidden Heir / EP 05',file:'heir-05',poster:'heir-05',next:'episode-1',cta:'Replay series'},
}
// Card order is the playlist. Only the selected ad loads its media.
for(const rail of all('.shorts')){
  const section=rail.closest('section')
  const ads=[...rail.querySelectorAll('.short')]
  ads.forEach((card,i)=>{
    const file=card.hash.slice(1)
    const autoNext=i<ads.length-1
    videos[file]={
      title:card.querySelector('strong').textContent,file,poster:file,vertical:true,
      captioned:card.hasAttribute('data-captioned'),
      duration:Number(card.querySelector('time').getAttribute('datetime').slice(2,-1)),
      next:ads[(i+1)%ads.length].hash.slice(1),autoNext,
      cta:autoNext?'Next ad':'Replay ads',position:i+1,total:ads.length,section:section.id
    }
  })
  function railPage(){
    const step=ads[1].offsetLeft-ads[0].offsetLeft
    const gap=step-ads[0].offsetWidth
    const count=Math.max(1,Math.floor((rail.clientWidth+gap+2)/step))
    return {step,count}
  }
  function updateRail(){
    const {step,count}=railPage()
    if(!step)return
    const atEnd=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-2
    const start=atEnd?Math.max(0,ads.length-count):Math.max(0,Math.round(rail.scrollLeft/step))
    section.querySelector('[id$=range]').textContent=(start+1)+(count>1?'–'+Math.min(ads.length,start+count):'')+' / '+ads.length
    section.querySelector('[id$=prev]').disabled=rail.scrollLeft<2
    section.querySelector('[id$=next]').disabled=atEnd
  }
  function moveRail(direction){
    const {step,count}=railPage()
    rail.scrollBy({left:direction*step*count,behavior:reduced.matches?'instant':'smooth'})
  }
  section.querySelector('[id$=prev]').onclick=()=>moveRail(-1)
  section.querySelector('[id$=next]').onclick=()=>moveRail(1)
  rail.addEventListener('scroll',updateRail,{passive:true})
  window.addEventListener('resize',updateRail)
  updateRail()
}
const fragment=(id,t)=>'#'+id+(t>0?'?t='+Math.floor(t):'')
let returnTo='', focusTarget, activeFilm, startAt=0
function show(id,t=0){
  if(!player.open&&!concept.open){
    returnTo=location.pathname+location.search+location.hash
    focusTarget=document.activeElement
    history.pushState({studio:true},'',fragment(id,t))
  }else history.replaceState({studio:true},'',fragment(id,t))
  route()
}
function release(){
  film.pause()
  film.removeAttribute('src')
  film.replaceChildren()
  film.load()
  activeFilm=null
}
function screenFilm(id,t){
  const v=videos[id]
  if(activeFilm)release()
  activeFilm=id
  startAt=t
  $('#playing').textContent=v.title
  player.classList.toggle('vertical',!!v.vertical)
  $('#playNote').textContent=v.vertical?v.position+' / '+v.total+(v.captioned?' · AI spec ad':' · English CC'):v.file?'Indonesian · English CC':'AI showreel · 00:45'
  $('#next').innerHTML=v.cta+' '+icon('right')
  film.poster=v.poster+'.webp'
  if(v.file&&!v.captioned){
    const sub=document.createElement('track')
    sub.kind=v.vertical?'captions':'subtitles'
    sub.label='English'
    sub.srclang='en'
    sub.default=true
    sub.src=v.file+'.vtt'
    film.append(sub)
  }
  film.src=v.file?v.file+'.mp4':(reel.currentSrc||'blue-hour.mp4?v=2')
  film.currentTime=t
  if(!player.open)player.showModal()
  schedule()
  film.play().catch(()=>{})
}
film.onended=()=>{
  const current=videos[activeFilm]
  if(current?.autoNext)show(current.next)
  else $('#next').focus()
}
film.onerror=()=>{if(activeFilm)$('#playNote').textContent='Playback failed. Please reopen the film.'}
$('#next').onclick=()=>show(videos[activeFilm].next)
$('#watch').onclick=()=>show('blue-hour')
$('#expand').onclick=()=>show('blue-hour',reel.currentTime)
for(const cue of all('.cues button'))cue.onclick=()=>show('blue-hour',Number(cue.dataset.start))
function linkFilm(a){
  a.addEventListener('click',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return
    e.preventDefault()
    show(a.getAttribute('href').slice(1))
  })
}
for(const link of all('#play-series,.episode,#ugc a,#commercials a,.contact a[href^="#"]'))linkFilm(link)
// Pointer previews use compressed contact sheets. Only an explicit play loads the MP4.
for(const [index,row] of all('.episode').entries()){
  const poster=row.querySelector('.poster')
  row.onpointermove=event=>{
    if(event.pointerType!=='mouse')return
    const rect=row.getBoundingClientRect()
    const progress=Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width))
    poster.style.backgroundImage='url(ep'+(index+1)+'-preview.webp)'
    poster.style.backgroundPosition=(Math.min(14,Math.floor(progress*15))*100/14)+'% 50%'
    row.style.setProperty('--hover',progress*100+'%')
    row.classList.add('previewing')
  }
  row.onpointerleave=()=>row.classList.remove('previewing')
}
function route(){
  const [id,query]=location.hash.slice(1).split('?')
  const t=Number(new URLSearchParams(query).get('t'))
  const match=films.find(f=>f.id===id)
  if(activeFilm&&!Object.hasOwn(videos,id))release()
  if(player.open&&!Object.hasOwn(videos,id))player.close()
  if(concept.open&&!match)concept.close()
  all('.share').forEach(b=>b.innerHTML=icon('link')+' Copy link')
  if(Object.hasOwn(videos,id)){
    const start=Number.isFinite(t)&&t>=0&&t<(videos[id].duration??45.5)?t:0
    if(activeFilm!==id||startAt!==start||!player.open)screenFilm(id,start)
  }else if(match)openConcept(match)
  else{
    if(focusTarget)focusTarget.focus({preventScroll:true})
    focusTarget=null
    returnTo=''
    schedule()
  }
}
function closeFilm(){
  if(history.state?.studio&&returnTo)history.back()
  else{
    const dest=activeFilm==='blue-hour'?'screen':videos[activeFilm]?.vertical?videos[activeFilm].section:activeFilm?'films':'process'
    history.replaceState(null,'',location.pathname+location.search+'#'+dest)
    route()
    $('#'+dest).scrollIntoView({behavior:'instant'})
  }
}
for(const dialog of [concept,player]){
  dialog.oncancel=e=>{e.preventDefault();closeFilm()}
  dialog.onclick=e=>{if(e.target===dialog)closeFilm()}
  dialog.querySelector('.close').onclick=closeFilm
}
for(const btn of all('.share'))btn.onclick=async()=>{
  try{await navigator.clipboard.writeText(location.href);btn.textContent='Link copied'}
  catch{prompt('Copy link',location.href)}
}
window.addEventListener('hashchange',route)

// Portrait selection is independent from playback, including on touch devices.
const cast=[
 'Novan has learned to stay quiet. This time he looks Rena in the eye.',
 'Rena runs the hallway. She checks who’s laughing before she smiles.',
 'Novan’s older stepsister hides her concern behind a sharp tongue.',
 'Rena’s father can silence a whole corridor with one phone call.'
]
const portraits=all('.portraits button')
let selected=2
function choose(i){
  selected=i
  portraits.forEach((b,n)=>b.setAttribute('aria-pressed',String(i===n)))
  $('.bio strong').textContent=portraits[i].dataset.full
  $('.bio p').textContent=cast[i]
}
portraits.forEach((b,i)=>{
  b.onclick=()=>choose(i)
  b.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return
    e.preventDefault()
    const n=(i+(e.key==='ArrowLeft'?3:1))%4
    portraits[n].focus()
    choose(n)
  }
})
$('#moment').onclick=()=>{
  const {ep,time}=portraits[selected].dataset
  show('episode-'+ep,Number(time))
}

const comparisons=[
  ['Last Train','train','train-cut',0,'Drag across the window to see how the portrait became a moving shot. The rain stays in focus just long enough to delay the first look at her face.'],
  ['Lune','rouge','lune-cut',23,'The moon becomes a silver crescent on the bottle. In the final frame, I bring the perfume to the center and use the light to trace its fluted edges.']
]
const split=$('#split')
split.oninput=()=>$('.wipe').style.setProperty('--split',split.value+'%')
let cut=0
const switches=all('.switch button')
switches.forEach((b,i)=>b.onclick=()=>{
  cut=i
  const [title,ref,frame,,note]=comparisons[i]
  switches.forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)))
  $('.before').src=ref+'800.webp'
  $('.after').src=frame+'.webp'
  $('.compare-copy h3').textContent=title
  $('.compare-copy p').textContent=note
  split.value=48
  split.oninput()
})
$('#viewCut').onclick=()=>show('blue-hour',comparisons[cut][3])

for(const f of films){
  const card=document.createElement('a')
  card.href='#'+f.id
  card.dataset.category=f.category
  card.innerHTML='<img loading="lazy" src="'+(f.poster||videos[f.play]?.poster||f.id+'800')+'.webp" alt=""><small class="label">'+f.category+' / '+f.status+'</small><h3>'+f.title+'</h3>'+icon('arrow')
  $('#grid').append(card)
  linkFilm(card)
}
for(const label of ['All',...new Set(films.map(f=>f.category))]){
  const button=document.createElement('button')
  button.textContent=label
  button.setAttribute('aria-pressed',String(label==='All'))
  button.onclick=()=>{
    for(const item of $('#filters').children)item.setAttribute('aria-pressed',String(item===button))
    for(const card of $('#grid').children)card.hidden=label!=='All'&&card.dataset.category!==label
  }
  $('#filters').append(button)
}
function openConcept(f){
  const media=document.createElement('img')
  media.alt=f.title
  media.src=(videos[f.play]?.poster||f.id+'1672')+'.webp'
  $('#media').replaceChildren(media)
  const play=$('#play-project')
  play.hidden=!f.play
  play.onclick=f.play?()=>show(f.play,f.start||0):null
  play.innerHTML=icon('play')+(f.play==='blue-hour'?'Watch scene':f.category==='Drama'?'Play series':'Watch ad')
  $('#meta').textContent=[f.category,f.format,f.status].join(' / ')
  $('#title').textContent=f.title
  $('#brief').textContent=f.description
  $('#notes').textContent=f.edit
  $('ol').replaceChildren(...f.shots.map(text=>{const li=document.createElement('li');li.textContent=text;return li}))
  if(!concept.open)concept.showModal()
  concept.scrollTop=0
  schedule()
}
concept.onclose=()=>$('#media').replaceChildren()
if(!reduced.matches){
  const enter=new IntersectionObserver(entries=>{
    for(const e of entries)if(e.isIntersecting){
      e.target.classList.add('in')
      enter.unobserve(e.target)
    }
  },{rootMargin:'0px 0px 40px'})
  for(const el of all('.series-info,.cast,.ugc-layout,.compare-layout,.intro,.skills>div,.cues')){
    el.classList.add('reveal')
    enter.observe(el)
  }
}
route()
