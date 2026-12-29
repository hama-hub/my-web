import {BasicCaptions} from './basic-captions.element';
import {Audio} from '@remotion/media';
import {starburst} from '@remotion/effects';
import React from 'react';
import {z} from 'zod';
import {
 AbsoluteFill,
 Composition,
 staticFile,
 useCurrentFrame,
 Sequence,
 Interactive,
 Solid,
 interpolate,
} from 'remotion';
const words=['신림동에 눈이 내려요.','외출 전, 미끄러운 길을 조심하세요.'];
export const forecastSchema=z.object({
 answer:z.boolean(),
});


const SKATER_START=107;
function Skater({f}:{f:number}){
 const local=f-SKATER_START;
 const x=interpolate(local,[0,133],[-90,600],{extrapolateLeft:'clamp',extrapolateRight:'clamp'});
 const opacity=interpolate(local,[0,10],[0,1],{extrapolateLeft:'clamp',extrapolateRight:'clamp'});
 const glide=Math.sin(local/7);
 const lean=8+glide*5;
 const bob=Math.abs(Math.sin(local/7))*-6;
 const scarf=Math.sin(local/3)*6;
 const jacket='#ef6b4f', pants='#2b3f6b', mitten='#ffd25a';
 return <g opacity={opacity}>
  <ellipse cx="360" cy="990" rx="320" ry="30" fill="#bfe3ff" opacity=".85"/>
  <path d="M120 984H330M400 996H600M210 1004H330" stroke="white" strokeWidth="4" strokeLinecap="round" opacity=".8"/>
  <g transform={'translate('+x+' '+(992+bob)+')'}>
   {[0,1,2,3].map(i=><circle key={i} cx={-30-i*22} cy={-4-((local+i*5)%10)} r={4-i*0.8} fill="white" opacity={0.9-i*0.2}/>)}
   <ellipse cx="0" cy="2" rx="46" ry="6" fill="#7ea6d6" opacity=".35"/>
   <g transform={'rotate('+lean+' 0 0)'}>
    <path d={'M-6 -62Q-30 -40 -58 '+(-30+glide*4)} stroke={pants} strokeWidth="15" strokeLinecap="round" fill="none"/>
    <g transform={'translate(-60 '+(-30+glide*4)+') rotate(-28)'}>
     <rect x="-12" y="-9" width="24" height="13" rx="5" fill="white"/>
     <path d="M-14 7H14" stroke="#9fb3cc" strokeWidth="3" strokeLinecap="round"/>
    </g>
    <path d="M2 -62Q18 -36 6 -12" stroke={pants} strokeWidth="15" strokeLinecap="round" fill="none"/>
    <rect x="-8" y="-17" width="28" height="14" rx="5" fill="white"/>
    <path d="M-10 -1H26" stroke="#9fb3cc" strokeWidth="3" strokeLinecap="round"/>
    <path d={'M4 -114Q-30 '+(-118+scarf)+' -54 '+(-104+scarf)} stroke={mitten} strokeWidth="10" strokeLinecap="round" fill="none"/>
    <path d="M-8 -108Q-40 -90 -46 -70" stroke={jacket} strokeWidth="13" strokeLinecap="round" fill="none"/>
    <circle cx="-47" cy="-66" r="8" fill={mitten}/>
    <rect x="-20" y="-124" width="42" height="70" rx="20" fill={jacket}/>
    <path d="M1 -120V-60" stroke="#d1553c" strokeWidth="3"/>
    <path d="M12 -110Q44 -104 60 -122" stroke={jacket} strokeWidth="13" strokeLinecap="round" fill="none"/>
    <circle cx="63" cy="-125" r="8" fill={mitten}/>
    <rect x="-14" y="-122" width="32" height="12" rx="6" fill={mitten}/>
    <circle cx="8" cy="-146" r="22" fill="#ffd9b8"/>
    <path d="M-15 -150A23 23 0 0 1 31 -150Z" fill="#3d6fd6"/>
    <rect x="-17" y="-154" width="50" height="9" rx="4" fill="#2c57b3"/>
    <circle cx="8" cy="-172" r="7" fill="white"/>
    <circle cx="13" cy="-140" r="2.6" fill="#2b2b3a"/>
    <circle cx="24" cy="-140" r="2.6" fill="#2b2b3a"/>
    <circle cx="27" cy="-132" r="4" fill="#ff9c9c" opacity=".7"/>
    <path d="M14 -131Q19 -127 23 -131" stroke="#2b2b3a" strokeWidth="2" fill="none" strokeLinecap="round"/>
   </g>
  </g>
 </g>;
}

function Forecast({answer=false}:z.infer<typeof forecastSchema>){
 const f=useCurrentFrame(), t=f/30;
 const caption=t>=1.22&&t<3.1?words[0]:t>=3.64&&t<6.49?words[1]:'';
 return <AbsoluteFill style={{background:'linear-gradient(#122859,#487bc1 61%,#cde6ff)',color:'white',fontFamily:'Malgun Gothic, Apple SD Gothic Neo,sans-serif',textAlign:'center'}}>
 <div style={{marginTop:100,fontSize:27,letterSpacing:4,color:'#bbdbff'}}>서울  /  신림동</div>
 <div style={{position:'relative',marginTop:20,fontSize:76,fontWeight:900,letterSpacing:-4}}>
  {t<3.55&&<Solid width={560} height={560} effects={[starburst({rays:24,colors:['#ffffff','#9fd0ff'],rotation:(f*1.5)%360,smoothness:0.15})]} style={{position:'absolute',left:'50%',top:'50%',transform:'translate(-50%,-50%) scale('+interpolate(f,[0,15],[0.4,1],{extrapolateRight:'clamp'})+')',opacity:interpolate(f,[0,15,95,106],[0,0.85,0.85,0],{extrapolateLeft:'clamp',extrapolateRight:'clamp'}),WebkitMaskImage:'radial-gradient(circle, black 15%, transparent 68%)',maskImage:'radial-gradient(circle, black 15%, transparent 68%)',pointerEvents:'none'}}/>}
  <span style={{position:'relative',textShadow:t<3.55?'0 4px 18px rgba(18,40,89,.75)':'none'}}>{t<3.55?'오늘은 눈':'빙판길 주의'}</span>
 </div>
 <div style={{fontSize:28,color:'#d2edff',marginTop:16}}>{t<3.55?'하얗게 물드는 거리':'천천히 걸어가세요'}</div>
 <svg viewBox="0 0 720 1280" style={{position:'absolute',inset:0}}>
 <circle cx="518" cy="460" r="84" fill="#fff1bd"/>
 <path d="M0 650L165 490L390 710L530 596L720 742V1280H0Z" fill="#628dc9"/>
 <path d="M0 747Q250 600 720 800V1280H0" fill="#e4f1ff"/>
 {Array.from({length:16},(_,i)=><g transform={'translate('+((i*171)%750)+' '+(665+i*14)+') scale('+(0.48+i*.036)+')'} key={i}>
 <path d="M-6 0V-60H6V0" fill="#1a3560"/><path d="M0-180L-69-32H69Z" fill="#183c65"/><path d="M0-186L-42-98L-6-117L20-98L43-98Z" fill="white"/></g>)}
 <path d="M0 880Q300 790 720 920V1280H0" fill="#f8fbff"/>
 {f>=SKATER_START&&<Skater f={f}/>}
 {Array.from({length:125},(_,i)=><circle key={i} cx={(i*173)%720+Math.sin(i+f/36)*16} cy={(i*251+f*(1+i%4))%940} r={1+i%5} fill="white" opacity=".76"/>)}</svg>
 <div style={{position:'absolute',bottom:78,width:'100%',fontSize:22,color:'#395789'}}>날씨 릴스 실습용 가상 예보</div>
 <Sequence from={30} name="내레이션"><CaptionedAudio /></Sequence>
 {answer&&caption&&<div style={{position:'absolute',bottom:215,width:'100%',fontSize:34,fontWeight:700}}><span style={{background:'#112849',padding:'16px 23px',borderRadius:12}}>{caption}</span></div>}
 </AbsoluteFill>
}
export const Root=()=><>
 <Composition
  id="Practice"
  component={Forecast}
  schema={forecastSchema}
  defaultProps={{answer: false}}
  durationInFrames={240}
  fps={30}
  width={720}
  height={1280}
 />
 <Composition
  id="Answer"
  component={Forecast}
  schema={forecastSchema}
  defaultProps={{answer: true}}
  durationInFrames={240}
  fps={30}
  width={720}
  height={1280}
 />
 <Composition
  id="CaptionedAudio"
  component={CaptionedAudio}
  durationInFrames={182}
  fps={30}
  width={720}
  height={1280}
 />
 <Composition
  id="CaptionedAudio2"
  component={CaptionedAudio2}
  durationInFrames={182}
  fps={30}
  width={720}
  height={1280}
 />
 <Composition
  id="CaptionedAudio3"
  component={CaptionedAudio3}
  durationInFrames={182}
  fps={30}
  width={720}
  height={1280}
 />
</>;

const CaptionedAudioInner = () => {
 return (
  <>
   <CaptionedAudio2 />
   <BasicCaptions
    combineTokensWithinMilliseconds={0}
    captions={[
     {
      text: '신림동에',
      startMs: 380,
      endMs: 1000,
      timestampMs: 690,
      confidence: null,
     },
     {
      text: ' 눈이',
      startMs: 1000,
      endMs: 1280,
      timestampMs: 1140,
      confidence: null,
     },
     {
      text: ' 내려요.',
      startMs: 1280,
      endMs: 2420,
      timestampMs: 1850,
      confidence: null,
     },
     {
      text: ' 외출전',
      startMs: 2780,
      endMs: 3760,
      timestampMs: 3270,
      confidence: null,
     },
     {
      text: ' 미끄러운',
      startMs: 3760,
      endMs: 4320,
      timestampMs: 4040,
      confidence: null,
     },
     {
      text: ' 길을',
      startMs: 4320,
      endMs: 4680,
      timestampMs: 4500,
      confidence: null,
     },
     {
      text: ' 조심하세요.',
      startMs: 4680,
      endMs: 6048,
      timestampMs: 5364,
      confidence: null,
     },
    ]}
   />
  </>
 );
};

export const CaptionedAudio = Interactive.create({
 Component: CaptionedAudioInner,
 layout: 'absolute-fill',
});

const CaptionedAudio2Inner = () => {
 return (
  <>
   <CaptionedAudio3 />
   <BasicCaptions
    combineTokensWithinMilliseconds={0}
    captions={[
     {
      text: '신림동에',
      startMs: 380,
      endMs: 1000,
      timestampMs: 690,
      confidence: null,
     },
     {
      text: ' 눈이',
      startMs: 1000,
      endMs: 1280,
      timestampMs: 1140,
      confidence: null,
     },
     {
      text: ' 내려요.',
      startMs: 1280,
      endMs: 2420,
      timestampMs: 1850,
      confidence: null,
     },
     {
      text: ' 외출전',
      startMs: 2780,
      endMs: 3760,
      timestampMs: 3270,
      confidence: null,
     },
     {
      text: ' 미끄러운',
      startMs: 3760,
      endMs: 4320,
      timestampMs: 4040,
      confidence: null,
     },
     {
      text: ' 길을',
      startMs: 4320,
      endMs: 4680,
      timestampMs: 4500,
      confidence: null,
     },
     {
      text: ' 조심하세요.',
      startMs: 4680,
      endMs: 6048,
      timestampMs: 5364,
      confidence: null,
     },
    ]}
   />
  </>
 );
};

export const CaptionedAudio2 = Interactive.create({
 Component: CaptionedAudio2Inner,
 layout: 'absolute-fill',
});

const CaptionedAudio3Inner = () => {
 return (
  <>
   <Audio src={staticFile('voice.mp3')} />
   <BasicCaptions
    combineTokensWithinMilliseconds={0}
    captions={[
     {
      text: '신림동에',
      startMs: 380,
      endMs: 1000,
      timestampMs: 690,
      confidence: null,
     },
     {
      text: ' 눈이',
      startMs: 1000,
      endMs: 1280,
      timestampMs: 1140,
      confidence: null,
     },
     {
      text: ' 내려요.',
      startMs: 1280,
      endMs: 2420,
      timestampMs: 1850,
      confidence: null,
     },
     {
      text: ' 외출전',
      startMs: 2780,
      endMs: 3760,
      timestampMs: 3270,
      confidence: null,
     },
     {
      text: ' 미끄러운',
      startMs: 3760,
      endMs: 4320,
      timestampMs: 4040,
      confidence: null,
     },
     {
      text: ' 길을',
      startMs: 4320,
      endMs: 4680,
      timestampMs: 4500,
      confidence: null,
     },
     {
      text: ' 조심하세요.',
      startMs: 4680,
      endMs: 6048,
      timestampMs: 5364,
      confidence: null,
     },
    ]}
   />
  </>
 );
};

export const CaptionedAudio3 = Interactive.create({
 Component: CaptionedAudio3Inner,
 layout: 'absolute-fill',
});
