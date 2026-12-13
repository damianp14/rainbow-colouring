import * as art from './paint.js'
const $=id=>document.getElementById(id)
const originals={snow:'Snow day',unicorn:'Magic rainbow',sea:'Under the sea',cat:'Teacup kitten',castle:'Royal castle',dino:'Dino garden',balloon:'Up and away',blank:'Free drawing'}
const christmas={"santa":"Hello Santa","tree":"Christmas tree","ginger":"Gingerbread house","penguin":"Penguin post","koala":"Christmas koala","snowman":"Snowy friend","stocking":"Surprise stocking","beach":"Beach Christmas","puppy":"Puppy present","elf":"Elf workshop","owl":"Winter owl","wreath":"Bunny wreath","train":"Christmas train","globe":"Snow globe","cocoa":"Cosy cocoa","fairy":"Christmas fairy","sleigh":"Santa’s sleigh","catmas":"Tinsel kitten","bells":"Jingle bells","roo":"Kangaroo Christmas"}
const pages={...originals,...christmas}
const titleInput=$('bookTitle')
function showTitle(){
  const title=titleInput.value.trim()||'My Colours'
  document.title=title
  const split=title.lastIndexOf(' ')+1
  const accent=document.createElement('b')
  accent.textContent=title.slice(split)
  $('titleText').replaceChildren(title.slice(0,split),accent)
  $('titleText').style.fontSize=title.length>17?Math.max(.58,17/title.length)+'em':''
}
try{titleInput.value=localStorage.getItem('colouring-title')||''}catch{}
showTitle()
titleInput.oninput=()=>{
  showTitle()
  try{localStorage.setItem('colouring-title',titleInput.value.trim())}catch{tell('Unable to save this title.')}
}
titleInput.onkeydown=e=>{if(e.key==='Enter')$('menu').close()}
const colours={
  Pink:'#ff5d99',Red:'#fa454c',Orange:'#ff913d',Yellow:'#ffd236',Lime:'#94d949',Green:'#34bf77',
  Turquoise:'#25c9bf','Sky blue':'#46baff',Blue:'#4277f5',Purple:'#9259ed',Peach:'#ffba90',Brown:'#a66949',Black:'#302d3a'
}
let current='', tool='fill', colour=colours.Pink, actions=[], undone=[], loaded=false, notice
const books=new Map()
function tell(message,duration=2400){
  clearTimeout(notice)
  $('message').textContent=message;$('message').hidden=false
  notice=setTimeout(()=>$('message').hidden=true,duration)
}
function warn(){
  $('saved').textContent='Unable to save here. Download your picture to keep it.'
  tell($('saved').textContent,5000)
}
const db=new Promise(resolve=>{
  try{
    const open=indexedDB.open('colouring-book',1)
    open.onupgradeneeded=()=>open.result.createObjectStore('pages')
    open.onsuccess=()=>resolve(open.result)
    open.onerror=open.onblocked=()=>resolve(null)
  }catch{resolve(null)}
})
async function read(key){
  if(books.has(key))return books.get(key)
  const storage=await db
  if(!storage)return
  return new Promise((resolve,reject)=>{
    const request=storage.transaction('pages').objectStore('pages').get(key)
    request.onsuccess=()=>{books.set(key,request.result);resolve(request.result)}
    request.onerror=()=>reject(request.error)
  })
}
function updateHistory(){
  $('undo').disabled=!loaded||!actions.length
  $('redo').disabled=!loaded||!undone.length
  $('clear').disabled=!loaded||!actions.length||actions.at(-1)?.tool==='clear'
}
async function save(){
  updateHistory()
  const key=current
  const entry={actions:actions.slice(),thumb:actions.length?art.picture(180).toDataURL('image/jpeg',.85):null}
  books.set(key,entry)
  try{
    const storage=await db
    if(!storage)throw Error('Storage unavailable')
    const tx=storage.transaction('pages','readwrite')
    tx.onabort=warn
    tx.objectStore('pages').put(entry,key)
  }catch{warn()}
}
function record(action){
  actions.push(action);undone=[];art.checkpoint(actions);save()
}
$('undo').onclick=()=>{
  if(!actions.length||drawing)return
  undone.push(actions.pop());art.replay(actions);save()
}
$('redo').onclick=()=>{
  if(!undone.length||drawing)return
  actions.push(undone.pop());art.replay(actions);save()
}
$('clear').onclick=()=>{$('menu').close();$('confirmClear').showModal()}
$('reset').onclick=()=>{
  $('confirmClear').close()
  const a={tool:'clear'}
  art.begin(a);art.finish(false);record(a)
}
function selectTool(next){
  tool=next
  document.querySelectorAll('[data-tool]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tool===next))
  $('sizeBox').hidden=next==='fill'
  updateSize()
}
function updateSize(){
  const size=$('size').value*$('sheet').getBoundingClientRect().width/1080
  Object.assign($('sample').style,{width:size+'px',height:size+'px',background:tool==='erase'?'white':colour})
}
$('size').oninput=updateSize
document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>selectTool(b.dataset.tool))
function choose(value){
  colour=value
  for(const b of $('swatches').children)b.setAttribute('aria-pressed',b.dataset.value===value)
  if(tool==='erase'||tool==='rainbow')selectTool('brush')
  updateSize()
}
function swatch(name,value){
  const b=document.createElement('button')
  b.title=name;b.setAttribute('aria-label',name);b.style.setProperty('--c',value);b.dataset.value=value
  b.innerHTML='<img src="assets/check.svg" alt="">'
  if(['Yellow','Peach','Lime'].includes(name))b.className='light'
  b.onclick=()=>choose(value)
  $('swatches').append(b)
  return b
}
for(const [name,value] of Object.entries(colours))swatch(name,value)
let extra
$('custom').oninput=()=>{
  extra?.remove()
  const value=$('custom').value
  if(!Object.values(colours).includes(value))extra=swatch('My colour',value)
  choose(value)
  $('swatches').scrollLeft=$('swatches').scrollWidth
}

async function openPage(key){
  if(!pages[key]||!loaded&&current)return
  if(key===current){$('gallery').close();return}
  loaded=false;updateHistory()
  const image=key==='blank'?null:new Image()
  try{
    if(image){image.src='pages/'+key+'.png';await image.decode()}
    const entry=await read(key)
    actions=entry?.actions?.slice()||[];undone=[]
    art.loadPage(image,actions)
    current=key
    sheet.classList.toggle('blank',key==='blank')
    try{localStorage.setItem('last-page',key)}catch{}
    $('paint').setAttribute('aria-label',pages[key]+' colouring page')
    fit()
    if(key==='blank'&&tool==='fill')selectTool('brush')
    if(key!=='blank'&&tool==='brush')selectTool('fill')
    $('gallery').close()
  }catch{tell('Could not open this page. Please try again.',5000)}
  loaded=!!current;updateHistory()
}
let galleryVersion=0
async function showCollection(collection){
  const version=++galleryVersion
  $('originals').setAttribute('aria-pressed',collection===originals)
  $('christmas').setAttribute('aria-pressed',collection===christmas)
  $('cards').replaceChildren()
  $('cards').scrollTop=0
  for(const [key,title] of Object.entries(collection)){
    const card=document.createElement('button'), img=new Image()
    img.alt=''
    const thumb=(await read(key).catch(warn))?.thumb
    if(version!==galleryVersion)return
    if(thumb)img.src=thumb
    else if(key==='blank'){img.src='assets/pencil-simple.svg';img.className='empty'}
    else img.src='thumbs/'+key+'.png'
    card.append(img,title)
    card.setAttribute('aria-current',current===key)
    card.onclick=()=>openPage(key)
    $('cards').append(card)
  }
  const selected=$('cards').querySelector('[aria-current=true]')
  if(selected)$('cards').scrollTop=selected.offsetTop-$('cards').offsetTop
}
$('originals').onclick=()=>showCollection(originals)
$('christmas').onclick=()=>showCollection(christmas)
$('pictures').onclick=()=>{
  if(!loaded||drawing||$('gallery').open)return
  $('gallery').showModal()
  showCollection(Object.hasOwn(christmas,current)?christmas:originals)
}
$('more').onclick=()=>{if(!drawing)$('menu').showModal()}
document.querySelectorAll('dialog').forEach(d=>{
  d.querySelector('.close').onclick=()=>d.close()
  d.onclick=e=>{
    const box=d.getBoundingClientRect()
    if(e.target===d && (e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom))d.close()
  }
})
async function exportImage(share){
  if(!loaded||drawing)return
  const fileName=pages[current]+'.png'
  const canvas=art.picture()
  if(share && navigator.share){
    const blob=await new Promise(resolve=>canvas.toBlob(resolve))
    const files=[new File([blob],fileName,{type:'image/png'})]
    if(navigator.canShare?.({files})){
      try{await navigator.share({files});return}catch(err){if(err.name==='AbortError')return}
    }
  }
  const link=document.createElement('a')
  link.href=canvas.toDataURL();link.download=fileName;link.click()
}
$('share').onclick=()=>exportImage(true)
$('download').onclick=()=>{$('menu').close();exportImage(false)}

let zoom=1,dx=0,dy=0,drawing=null,gesture=null
const touched=new Map(), stage=$('stage'), sheet=$('sheet'), paper=$('paper')
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
function transform(){
  const maxX=paper.offsetWidth*(zoom-1)/2,maxY=paper.offsetHeight*(zoom-1)/2
  dx=clamp(dx,-maxX,maxX);dy=clamp(dy,-maxY,maxY)
  paper.style.transform='translate('+dx+'px,'+dy+'px) scale('+zoom+')'
  $('larger').disabled=zoom>=5
  $('smaller').disabled=zoom<=1
  $('pan').hidden=zoom<=1
  if(zoom<=1)setMove(false)
  stage.style.clipPath=zoom>1?'inset(-5px 0 -5px)':'none'
}
function fit(){zoom=1;dx=dy=0;transform()}
function setMove(on){
  $('pan').setAttribute('aria-pressed',on)
  stage.classList.toggle('moving',on)
}
$('pan').onclick=()=>setMove(!stage.classList.contains('moving'))
document.querySelectorAll('[data-tool], footer').forEach(el=>el.addEventListener('click',()=>setMove(false)))
$('larger').onclick=()=>{zoom=Math.min(5,zoom*1.5);transform()}
$('smaller').onclick=()=>{zoom=Math.max(1,zoom/1.5);transform()}
$('fit').onclick=fit
window.addEventListener('resize',fit)
function point(event){
  const b=sheet.getBoundingClientRect()
  return [Math.round(1080*(event.clientX-b.left)/b.width),Math.round(1440*(event.clientY-b.top)/b.height)]
}
function fingers(){
  const [a,b]=touched.values()
  return {x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2,d:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))}
}
function stopDrawing(cancel){
  if(!drawing)return
  art.finish(cancel)
  if(!cancel)record(drawing)
  drawing=null
}
stage.onpointerdown=e=>{
  if(!loaded||e.button!==0||touched.size>=2)return
  if(touched.size&&[...touched.values()][0].pointerType==='pen')return
  stage.setPointerCapture(e.pointerId);touched.set(e.pointerId,e)
  if(touched.size===2){
    stopDrawing(true)
    const b=paper.getBoundingClientRect()
    gesture={...fingers(),zoom,dx,dy,cx:b.left+b.width/2,cy:b.top+b.height/2}
    return
  }
  if(stage.classList.contains('moving'))return
  const [x,y]=point(e)
  if(x<0||x>=1080||y<0||y>=1440)return
  const action={tool,points:[x,y],size:Number($('size').value),colour,hue:330,blank:current==='blank',lock:current!=='blank'&&$('lock').checked}
  if(art.begin(action))drawing=action
}
stage.onpointermove=e=>{
  if(!touched.has(e.pointerId))return
  const prev=touched.get(e.pointerId)
  touched.set(e.pointerId,e)
  if(gesture&&touched.size===2){
    const p=fingers(),g=gesture
    zoom=clamp(g.zoom*p.d/g.d,1,5)
    dx=g.dx+p.x-g.x+(1-zoom/g.zoom)*(g.x-g.cx)
    dy=g.dy+p.y-g.y+(1-zoom/g.zoom)*(g.y-g.cy)
    transform()
  }else if(!gesture&&stage.classList.contains('moving')){
    dx+=e.clientX-prev.clientX;dy+=e.clientY-prev.clientY;transform()
  }else if(drawing&&drawing.tool!=='fill'){
    const events=e.getCoalescedEvents?.()
    for(const sample of events?.length?events:[e])art.extend(...point(sample))
  }
}
function release(e){
  if(!touched.delete(e.pointerId))return
  if(!touched.size)gesture=null
  stopDrawing(e.type!=='pointerup')
}
stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=release
stage.oncontextmenu=e=>e.preventDefault()
document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')||!loaded)return
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){
    e.preventDefault();$(e.shiftKey?'redo':'undo').click()
  }
})
async function offline(){
  try{
    const reg=await navigator.serviceWorker.register('sw.js')
    if(!reg.active){
      const worker=reg.installing
      worker?.addEventListener('statechange',()=>{
        if(worker.state==='redundant')$('offline').textContent='Offline setup failed. Reopen while connected to the internet.'
      })
    }
    const status=await navigator.serviceWorker.ready
    if(status.active)$('offline').textContent='Ready offline'
    if(reg.waiting)tell('An update is ready. Close and reopen the app.')
  }catch{$('offline').textContent='Offline setup unavailable. Reopen online over HTTPS.'}
}
selectTool('fill');choose(colours.Pink)
let initial='snow'
try{initial=localStorage.getItem('last-page')||initial}catch{}
openPage(Object.hasOwn(pages,initial)?initial:'snow')
db.then(storage=>{if(!storage)warn()})
offline()
