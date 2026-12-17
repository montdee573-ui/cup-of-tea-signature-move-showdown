import { useEffect, useRef, useState } from 'react';
import { beatAt, cueFor, preferences, PREF_KEY, REVIEW_AUDIO_PATH, REVIEW_BPM, BEATS_PER_WINDOW } from '../lib/rhythm-review';

function initialPreferences() {
  try {
    return preferences(window.localStorage.getItem(PREF_KEY), window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch { return preferences(null, true); }
}

export default function RhythmReview({location}:{location:string}) {
  const audio = useRef<HTMLAudioElement>(null);
  const [prefs, setPrefs] = useState(initialPreferences);
  const [playing, setPlaying] = useState(false);
  const [beat, setBeat] = useState(0);
  const [error, setError] = useState('');
  const [elapsed, setElapsed] = useState(0);
  const [duration, setDuration] = useState(0);
  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    a.muted = prefs.muted; a.volume = prefs.volume;
    try { window.localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch { /* storage optional */ }
  }, [prefs]);
  useEffect(() => {
    const a = audio.current;
    // Navigation never restarts audio. Stop before viewing a new contest page.
    a?.pause();
    setPlaying(false);
    return () => { a?.pause(); };
  }, [location]);
  useEffect(() => {
    const query=window.matchMedia('(prefers-reduced-motion: reduce)');
    function changed(e:MediaQueryListEvent){if(e.matches)setPrefs(p=>({...p,reduced:true}));}
    query.addEventListener('change',changed);
    return ()=>query.removeEventListener('change',changed);
  }, []);
  useEffect(() => {
    if (!playing || prefs.reduced) return;
    let id = 0;
    function update() {
      const a=audio.current;
      if (a) setBeat(beatAt(a.currentTime));
      id=requestAnimationFrame(update);
    }
    id=requestAnimationFrame(update);
    return ()=>cancelAnimationFrame(id);
  }, [playing,prefs.reduced]);
  async function toggle() {
    const a=audio.current;if(!a)return;
    setError('');
    if(!a.paused){a.pause();return;}
    try {await a.play();} catch {setError('Rhythm playback unavailable. Continue using the contest without music.');}
  }
  const box={margin:'12px auto',maxWidth:1120,padding:'12px 16px',border:'1px solid #586574',borderRadius:12,background:'#101a24',color:'#f5f5f5'};
  return <details data-testid="rhythm-review" style={box} onToggle={e=>{if(!e.currentTarget.open)audio.current?.pause();}}>
    <summary style={{cursor:'pointer',fontWeight:700}}>Show rhythm • review preview</summary>
    <p>{cueFor(location)}</p>
    <p>{REVIEW_BPM} BPM · 4/4 · {BEATS_PER_WINDOW} beats per four-second window. Presentation only; no change to voting or scores.</p>
    <audio ref={audio} src={import.meta.env.BASE_URL+REVIEW_AUDIO_PATH} preload="none"
      onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={()=>setPlaying(false)}
      onLoadedMetadata={e=>setDuration(Number.isFinite(e.currentTarget.duration)?e.currentTarget.duration:0)}
      onTimeUpdate={e=>{setElapsed(e.currentTarget.currentTime);setBeat(beatAt(e.currentTarget.currentTime));}}
      onError={()=>{setPlaying(false);setError('Rhythm audio unavailable. Contest navigation remains available.');}} />
    <div style={{display:'flex',gap:12,alignItems:'center',flexWrap:'wrap'}}>
      <button type="button" className="button-primary" onClick={()=>void toggle()}>{playing?'Pause rhythm':'Play rhythm'}</button>
      <label><input type="checkbox" checked={prefs.muted} onChange={e=>setPrefs(p=>({...p,muted:e.target.checked}))}/> Mute rhythm</label>
      <label>Volume <input type="range" min="0" max="1" step="0.05" value={prefs.volume} onChange={e=>setPrefs(p=>({...p,volume:Number(e.target.value)}))}/></label>
      <label><input type="checkbox" checked={prefs.reduced} onChange={e=>setPrefs(p=>({...p,reduced:e.target.checked}))}/> Reduce rhythm visuals</label>
    </div>
    <label style={{display:'block',marginTop:12}}>Seek rhythm <input type="range" min="0" max={duration||0} step="0.1" disabled={!duration} value={Math.min(elapsed,duration)} onChange={e=>{const a=audio.current;if(a){a.currentTime=Number(e.target.value);setElapsed(a.currentTime);setBeat(beatAt(a.currentTime));}}}/></label>
    <div aria-hidden="true" style={{display:'flex',flexWrap:'wrap',gap:6,marginTop:12}}>{Array.from({length:BEATS_PER_WINDOW},(_,i)=><span key={i} style={{border:'1px solid #80939e',borderRadius:6,minWidth:28,padding:'4px 8px',textAlign:'center',background:!prefs.reduced&&playing&&beat===i?'#cfe9e3':'#253947',color:!prefs.reduced&&playing&&beat===i?'#102020':'#fff'}}>{i+1}</span>)}</div>
    {error&&<p role="status">{error}</p>}
    <p style={{fontSize:12}}>Owner-approved rhythm trial. Original master provenance and release clearance remain unverified. Playback is optional; no autoplay.</p>
  </details>;
}
