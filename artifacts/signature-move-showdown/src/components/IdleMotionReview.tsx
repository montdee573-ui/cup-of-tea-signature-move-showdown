import {useEffect,useRef,useState} from 'react';
import {canAnimate,idleCue,IDLE_PREF_KEY} from '../lib/idle-review';
import './IdleMotionReview.css';

const enabled=import.meta.env.VITE_SIGDUEL_IDLE_REVIEW==='true';
const QUIET_MS=3000;
function readPaused(){try{return localStorage.getItem(IDLE_PREF_KEY)==='true';}catch{return true;}}
function readReduced(){return typeof window==='undefined'||window.matchMedia('(prefers-reduced-motion: reduce)').matches;}
export default function IdleMotionReview({location}:{location:string}){
 const cue=idleCue(location);
 const panel=useRef<HTMLElement>(null);
 const [paused,setPaused]=useState(readPaused);
 const [reduced,setReduced]=useState(readReduced);
 const [visible,setVisible]=useState(false);
 const [inView,setInView]=useState(false);
 const [busy,setBusy]=useState(true);
 useEffect(()=>{
  if(!enabled||!cue)return;
  const media=window.matchMedia('(prefers-reduced-motion: reduce)');
  const visibility=()=>setVisible(!document.hidden);
  const preference=()=>setReduced(media.matches);
  const importantFocus=()=>!!document.activeElement?.closest('a[href],input,textarea,select,button,[tabindex]:not([tabindex="-1"]),[contenteditable="true"],[role="button"],[role="dialog"],[aria-modal="true"]');
  const hasModal=()=>!!document.querySelector('[aria-modal="true"],dialog[open]');
  let timer:number|undefined;
  const quiet=()=>{setBusy(true);window.clearTimeout(timer);timer=window.setTimeout(()=>setBusy(importantFocus()||hasModal()),QUIET_MS);};
  visibility();preference();setInView(false);quiet();
  let lastModal=hasModal();
  const modalObserver=new MutationObserver(()=>{const current=hasModal();if(current!==lastModal){lastModal=current;quiet();}});
  modalObserver.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open','aria-modal']});
  const drag=(event:PointerEvent)=>{if(event.buttons)quiet();};
  document.addEventListener('pointermove',drag,{passive:true});
  const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(([entry])=>setInView(!!entry?.isIntersecting&&entry.intersectionRatio>=0.25),{threshold:0.25});
  if(panel.current)observer?.observe(panel.current);
  media.addEventListener('change',preference);document.addEventListener('visibilitychange',visibility);
  for(const name of ['pointerdown','pointerup','keydown','focusin','focusout','input','scroll','wheel','touchmove'] as const)document.addEventListener(name,quiet,{passive:true,capture:true});
  return()=>{observer?.disconnect();modalObserver.disconnect();document.removeEventListener('pointermove',drag);window.clearTimeout(timer);media.removeEventListener('change',preference);document.removeEventListener('visibilitychange',visibility);for(const name of ['pointerdown','pointerup','keydown','focusin','focusout','input','scroll','wheel','touchmove'] as const)document.removeEventListener(name,quiet,true);};
 },[cue,location]);
 if(!enabled||!cue)return null;
 const moving=canAnimate({enabled,paused,reduced,visible,inView,busy});
 const change=()=>{setPaused(p=>{const next=!p;try{localStorage.setItem(IDLE_PREF_KEY,String(next));}catch{/* optional */}return next;});};
 return <aside ref={panel} className="idle-review" data-testid="idle-motion-review" data-cue={cue} data-motion={moving?'running':'paused'} aria-label="Character presentation review">
  <div className="idle-review-stage" aria-hidden="true">
   <span className="idle-review-light"/>
   <img className="idle-review-riff" src={import.meta.env.BASE_URL+'images/lil-riff-profile-review.webp'} width={480} height={480} alt="" decoding="async" loading="lazy"/>
   <img className="idle-review-host" src={import.meta.env.BASE_URL+'images/lil-darrl-card.png'} width={96} height={96} alt="" decoding="async" loading="lazy"/>
  </div>
  <div className="idle-review-controls">
   <strong>Lil Riff &amp; Lil Darrl</strong>
   <span>Silent idle-motion review • original motion sequences pending</span>
   <button type="button" onClick={change}>{paused?'Resume idle motion':'Pause idle motion'}</button>
   {reduced&&<span>Reduced motion is enabled.</span>}
  </div>
 </aside>;
}
