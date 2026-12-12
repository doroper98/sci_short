// A full-size art stage, real MMS cue timing, SDR + text-free gain from one pass.
import fs from 'node:fs';
import path from 'node:path';
import {createStage,loadTimeline,renderStills,renderVideo,drawCaptions} from '../../pipeline/render/index.mjs';
import {illustration} from './scenes.mjs';
const args=process.argv.slice(2);
function arg(n,f){let i=args.indexOf('--'+n);return i<0?f:args[i+1]}
const stage=createStage(),out=arg('out','tmp'),demo=arg('art',null);
const timeline=demo?null:loadTimeline(arg('timeline'));
if(timeline && (timeline.isDegraded()||timeline.sentences.some(s=>!s.chars?.length)))throw Error('MMS timing required');
const draw=illustration(stage,timeline);
const salt=import.meta.url.includes('salt-dissolving');
const accents=salt?/(35[.]9그램|36그램|100그램|40그램|4그램|20도|포화 용액|용해|결정|수화|나트륨 이온|염화 이온|산소 쪽|수소 쪽|평균적으로|경우의 수|농도)/:/(0[.]7그램|1만 5천 톤|63조 줄|3억 미터|사고 실험|빛의 속도|질량 차이|물체의 질량|두 번|운동 에너지|양성자|중성자|핵분열|상자 전체)/;
if(timeline) for(const q of timeline.captions) q.text=q.text.replace(accents,'**$1**');
const baseText=stage.text,boxes=[];
stage.text=(str,x,y,o={})=>{
 const width=baseText(str,x,y,o),sz=o.size||32;
 if(stage.ctx.globalAlpha>.001){
 const bx=o.align==='center'?x-width/2:o.align==='right'?x-width:x;
 boxes.push([bx-9,y-sz*.67-8,width+18,1.45*sz+16]);
 }
 return width
};
function maskText(){
 const G=stage.gain;
 if(!G?.dirty)return;
 G.ctx.save();G.ctx.setTransform(G.scale,0,0,G.scale,0,0);G.ctx.globalAlpha=1;G.ctx.fillStyle='#000000';
 G.ctx.fillRect(0,1233,1080,687);
 for(let box of boxes)G.ctx.fillRect(...box);
 G.ctx.restore()
}
function frame(t){
  boxes.length=0; const here=timeline?.sceneAt(t);
  stage.ctx.save();stage.ctx.lineCap='round'; stage.ctx.lineJoin='round';
  draw(t,here?.id||demo,here?.p??+arg('position',0.5),here?.local??t);
  stage.ctx.restore();maskText();
  if(timeline) drawCaptions(stage,timeline,t,{size:52,weight:700,lineHeight:1.29,maxWidth:826,maxChars:18,x:516,y:1380,
   color:'#fffefd',accent:salt?'#a4faff':'#ffcf7d',shadow:true,hold:.21,fade:.066});
}
if(demo||args.includes('--stills')){
 const samples=arg('times',null)?.split(',').map(Number) || [0,.5,1,2, ...timeline.scenes.flatMap(s=>[s.start,(s.start+s.end)/2])];
 const times=[...new Set(samples.map(t=>Math.ceil(t*30-1e-6)/30))].sort((a,b)=>a-b).map(t=>({t,label:timeline?.sceneAt(t).id||demo}));
 await renderStills({stage,times,frame,outDir:path.join(out,'stills'),quality:95,thumbW:316,cols:4});
}
if(args.includes('--video')){
 const start=+arg('start',0),duration=+arg('duration',timeline?.duration);
 await renderVideo({stage,frame,start,duration,out:path.join(out,'visual.mp4'),crf:+arg('crf',18),preset:'veryfast',threads:4});
}
