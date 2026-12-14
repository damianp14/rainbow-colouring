// The ink layer stays untouched. Only the white layer underneath is painted.
const W=1080, H=1440, N=W*H
export const paint=document.querySelector('#paint'), ink=document.querySelector('#ink')
const ctx=paint.getContext('2d',{willReadFrequently:true})
const lines=ink.getContext('2d',{willReadFrequently:true})
const backup=document.createElement('canvas')
backup.width=W; backup.height=H
const before=backup.getContext('2d')
const groups=new Int32Array(N), queue=new Int32Array(N)
const bounds=[]
let active=null, sequence=0, snapshots=[]
const pixel=(x,y)=>Math.min(H-1,Math.max(0,y))*W+Math.min(W-1,Math.max(0,x))
function white(c){c.fillStyle='#fff';c.fillRect(0,0,W,H)}

export function loadPage(image,actions){
  white(lines); white(ctx)
  if(image) lines.drawImage(image,0,0,W,H)
  const data=lines.getImageData(0,0,W,H).data
  for(let i=0;i<N;i++) groups[i]=data[i*4]<85?-1:0
  sequence=0; snapshots=[]; bounds.length=0
  replay(actions)
}

// Label connected white regions lazily. Keep a small gap from each dark line's
// centre so the antialiased edges overlap the paint without white fringes.
function region(x,y){
  let start=pixel(x,y)
  if(groups[start]===-1){
    for(let r=1;r<=11 && groups[start]===-1;r++){
      for(const [dx,dy] of [[r,0],[-r,0],[0,r],[0,-r]]){
        const p=pixel(x+dx,y+dy)
        if(groups[p]!==-1){start=p;break}
      }
    }
  }
  if(groups[start]!==0) return groups[start]
  const id=++sequence
  let left=W,top=H,right=0,bottom=0
  let end=0
  function add(p){if(groups[p]===0){groups[p]=id;queue[end++]=p}}
  add(start)
  for(let i=0;i<end;i++){
    const p=queue[i]
    const col=p%W,row=(p-col)/W
    if(col<left)left=col
    if(col>right)right=col
    if(row<top)top=row
    if(row>bottom)bottom=row
    if(col) add(p-1)
    if(col!==W-1) add(p+1)
    if(p>=W) add(p-W)
    if(p<N-W) add(p+W)
  }
  bounds[id]={left,top,width:right-left+1,height:bottom-top+1}
  return id
}

function fill(action){
  const [x,y]=action.points
  const id=region(x,y)
  if(id<0)return false
  // A detailed page may have hundreds of fills to replay. Work only inside
  // the rectangle enclosing this region instead of copying the whole canvas.
  const {left,top,width,height}=bounds[id]
  const frame=ctx.getImageData(left,top,width,height)
  const data=new Uint32Array(frame.data.buffer)
  const rgba=new Uint8Array([...action.colour.slice(1).match(/../g).map(c=>parseInt(c,16)),255])
  const target=new Uint32Array(rgba.buffer)[0]
  let changed=false
  if(action.blank){
    // The child's own lines become boundaries on drawing paper.
    const start=pixel(x,y), source=data[start]
    if(target===source)return false
    let end=0
    function add(p){if(data[p]===source){data[p]=target;queue[end++]=p}}
    add(start)
    for(let i=0;i<end;i++){
      const p=queue[i]
      if(p%W) add(p-1)
      if(p%W!==W-1) add(p+1)
      if(p>=W) add(p-W)
      if(p<N-W) add(p+W)
    }
    changed=true
  }else{
    for(let row=0;row<height;row++){
      const offset=(top+row)*W+left
      for(let col=0,i=row*width;col<width;col++,i++){
        if(groups[offset+col]===id && data[i]!==target){data[i]=target;changed=true}
      }
    }
  }
  if(changed)ctx.putImageData(frame,left,top)
  return changed
}

// Clip to rows of pixels in the starting region. Only build paths for the
// affected section of the stroke, so even large areas stay responsive.
function segment(x,y){
  const a=active.action, radius=a.size/2
  const {px,py,id}=active
  // A quick swipe can deliver widely spaced points. Interpolate the hue too.
  if(a.tool==='rainbow' && Math.hypot(x-px,y-py)>10){
    segment((px+x)/2,(py+y)/2)
    segment(x,y)
    return
  }
  if(id>0){
    ctx.save();ctx.beginPath()
    const x0=Math.max(0,Math.floor(Math.min(px,x)-radius-1)), x1=Math.min(W,Math.ceil(Math.max(px,x)+radius+1))
    const y0=Math.max(0,Math.floor(Math.min(py,y)-radius-1)), y1=Math.min(H,Math.ceil(Math.max(py,y)+radius+1))
    for(let j=y0;j<y1;j++){
      let i=x0
      while(i<x1){
        while(i<x1 && groups[j*W+i]!==id)i++
        let start=i
        while(i<x1 && groups[j*W+i]===id)i++
        if(i>start)ctx.rect(start,j,i-start,1)
      }
    }
    ctx.clip()
  }
  active.length+=Math.hypot(x-px,y-py)
  const colour=a.tool==='rainbow'?'hsl('+((a.hue+active.length*.48)%360)+' 92% 63%)':a.tool==='erase'?'#ffffff':a.colour
  ctx.lineWidth=a.size;ctx.lineCap='round';ctx.fillStyle=ctx.strokeStyle=colour
  ctx.beginPath()
  if(px===x && py===y){ctx.arc(x,y,radius,0,2*Math.PI);ctx.fill()}
  else{ctx.moveTo(px,py);ctx.lineTo(x,y);ctx.stroke()}
  if(id>0)ctx.restore()
  active.px=x;active.py=y
}

function render(a){
  if(a.tool==='clear'){white(ctx);return true}
  if(a.tool==='fill')return fill(a)
  const [px,py]=a.points, id=a.lock?region(px,py):0
  if(id<0)return false
  active={action:a,px,py,id,length:0}
  for(let i=0;i<a.points.length;i+=2)segment(a.points[i],a.points[i+1])
  return true
}

export function begin(action){
  before.drawImage(paint,0,0)
  return render(action)
}
export function extend(x,y){
  if(!active||active.px===x&&active.py===y)return
  active.action.points.push(x,y)
  segment(x,y)
}
export function finish(cancel){
  active=null
  if(cancel)ctx.drawImage(backup,0,0)
}
export function checkpoint(actions){
  if(actions.length%12!==0)return
  snapshots.push({index:actions.length,frame:ctx.getImageData(0,0,W,H)})
  if(snapshots.length>3)snapshots.shift()
}
export function replay(actions){
  snapshots=snapshots.filter(s=>s.index<=actions.length)
  const last=snapshots.at(-1)
  if(last)ctx.putImageData(last.frame,0,0)
  else white(ctx)
  for(let i=last?.index||0;i<actions.length;i++){
    render(actions[i])
    if(i+1===actions.length-actions.length%12)checkpoint(actions.slice(0,i+1))
  }
  active=null
}
export function picture(width=W){
  const result=document.createElement('canvas')
  result.width=width;result.height=width*4/3
  const c=result.getContext('2d')
  c.drawImage(paint,0,0,width,result.height)
  c.globalCompositeOperation='multiply'
  c.drawImage(ink,0,0,width,result.height)
  return result
}
