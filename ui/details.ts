import {Camera, hash} from "./terrain"

/** Decorative sampling is stable in map coordinates. For exact quantities use
 * the cell inspector. No observer drawing consumes the world's RNG. */
type G=CanvasRenderingContext2D
function polygon(g:G,color:string,...xy:number[]){
 g.beginPath();g.moveTo(xy[0],xy[1])
 for(let i=2;i<xy.length;i+=2)g.lineTo(xy[i],xy[i+1])
 g.closePath();g.fillStyle=color;g.fill()
}
function oval(g:G,x:number,y:number,w:number,h:number,fill:string){
 g.fillStyle=fill;g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill()
}
function tree(g:G,x:number,y:number,r:number,pine:boolean,frost:boolean,tint:number){
 oval(g,x+r*.23,y+r*.24,r*.5,r*.18,"#102d3455")
 g.fillStyle="#684938";g.fillRect(x-r*.055,y,r*.11,r*.3)
 if(pine){
   for(let i=0;i<2;i++){
    const w=r*(.42-i*.11),bottom=y+r*(.08-i*.31),top=y-r*(.59+i*.31)
    polygon(g,tint>.5?"#18473d":"#205442",x,top,x+w,bottom,x,bottom+.06*r,x-w,bottom)
    polygon(g,frost&&i===1?"#c4ddcb":tint>.5?"#529265":"#74a968",x,top,x-w,bottom,x-w*.44,bottom-.085*r,x,bottom)
    polygon(g,"#397450",x,top,x+.17*r,bottom-.085*r,x,bottom)
   }
 }else{
   const w=r*.43,z=y-r*.26
   oval(g,x,z,w,w,"#265b42")
   oval(g,x-w*.21,z-w*.23,w*.88,w*.86,tint>.38?"#5c954e":"#4d8850")
   oval(g,x-w*.46,z-w*.49,w*.54,w*.47,frost?"#c2dcc8":tint>.38?"#98b659":"#7ba258")
 }
}
function berries(g:G,x:number,y:number,r:number,t:number){
 oval(g,x,y+r*.23,r*1.14,r*.66,"#49593261")
 oval(g,x-r*.34,y,r*.72,r*.78,"#53763b")
 oval(g,x+r*.45,y+r*.16,r*.69,r*.68,"#385f39")
 oval(g,x+r*.11,y-r*.56,r*.64,r*.54,"#6f9845")
 oval(g,x-r*.45,y-r*.35,r*.45,r*.45,"#ffd063")
 oval(g,x+r*.46,y+r*.05,r*.36,r*.36,"#ec9141")
 if(t>.55)oval(g,x+r*.3,y-r*.7,r*.3,r*.3,"#ffe384")
}
function stones(g:G,x:number,y:number,s:number){
 oval(g,x,y+s*.12,s*.48,s*.18,"#473f334d")
 polygon(g,"#575857",x-s*.47,y+s*.15,x-s*.23,y-s*.28,x+s*.06,y-s*.19,x+s*.23,y+s*.2)
 polygon(g,"#d1cebb",x-s*.47,y+s*.15,x-s*.23,y-s*.28,x+s*.06,y-s*.19,x-s*.18,y+s*.04)
 polygon(g,"#80847a",x-s*.08,y+s*.21,x+s*.14,y-s*.14,x+s*.36,y-s*.11,x+s*.49,y+s*.19)
 polygon(g,"#e3dac6",x-s*.08,y+s*.21,x+s*.14,y-s*.14,x+s*.36,y-s*.11,x+s*.18,y+.04*s)
}

export function paintDetails(g:G,c:Camera,raw:Uint8Array,season:number,climate:number){
 const n=c.n,s=c.scale
 const x0=Math.max(0,Math.floor(c.px(0))-1),x1=Math.min(n,Math.ceil(c.px(c.width))+1)
 const y0=Math.max(0,Math.floor(c.py(0))-1),y1=Math.min(n,Math.ceil(c.py(c.height))+1)
 for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
   const p=y*n+x,i=p*8,b=raw[i]
   const a=hash(7*p+13),e=hash(7*p+14),t=hash(7*p+15),f=hash(7*p+16)
   const left=c.sx(x),top=c.sy(y)
   const u=left+(.2+a*.6)*s,v=top+(.28+e*.54)*s
   if(b<=2){
     const foam=Math.max(.85,s*.065)
     g.fillStyle="#dbffeb66"
     if(x&&raw[i-8]>2)g.fillRect(left,top,foam,s+.4)
     if(x<n-1&&raw[i+8]>2)g.fillRect(left+s-foam,top,foam,s+.4)
     if(y&&raw[i-n*8]>2)g.fillRect(left,top,s+.4,foam)
     if(y<n-1&&raw[i+n*8]>2)g.fillRect(left,top+s-foam,s+.4,foam)
     if(f<.25){
       const w=s*(.12+t*.24)
       g.fillStyle="#cefcf63d";g.fillRect(u-w/2,v,w,Math.max(1,s*.026))
       if(s>19)g.fillRect(u-w*.34,v+s*.09,w*.55,1)
     }
     continue
   }
   const food=raw[i+5],wood=raw[i+6],stone=raw[i+7]
   const frost=(raw[i+4]<<24>>24)+season*10+climate<1
   const forest=wood>=45&&t<Math.min(.94,wood/160)
   if(forest){
     tree(g,u,v,s*(.59+.42*f),raw[i+1]>130||a>.46,frost,e)
   }else if(stone>=25&&f<Math.min(.78,stone/85)){
     stones(g,u,v,s*(.42+t*.43))
   }else if(t<.42&&s>=11&&b!==8){
     const h=s*(.08+.085*f)
     polygon(g,frost?"#ebebdb8a":a>.5?"#4a733c80":"#cfdf897d",u-h,v-h*.64,u-h*.25,v-h*.31,u-h*.14,v-h*1.56,u+h*.23,v-h*.34,u+h*.94,v-h*.82,u+h*.39,v,u-h*.29,v)
   }
   if(s>=12&&food>8&&hash(p*7+17)<Math.min(.91,food/(s>26?165:315))){
     const tx=left+(.19+hash(p*7+18)*.62)*s,ty=top+(.24+hash(p*7+19)*.57)*s
     berries(g,tx,forest?top+.8*s:ty,s*(.083+Math.min(food,150)/1900),f)
   }
 }
}
