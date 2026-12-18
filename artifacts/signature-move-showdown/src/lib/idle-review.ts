export const IDLE_PREF_KEY='sigduel.idle-review.paused.v1';
export type IdleCue='home'|'create'|'vote'|'championship'|'archive'|'promoter';
export function idleCue(path:string):IdleCue|null {
 const p=path.split(/[?#]/,1)[0];
 switch(p){case '/': return 'home';case '/create':return 'create';case '/gallery':return 'vote';case '/championship':case '/final-showdown':return 'championship';case '/archive':case '/pro-athlete-cards':return 'archive';case '/promoter':return 'promoter';default:return null;}
}
export function canAnimate(s:{enabled:boolean;paused:boolean;reduced:boolean;visible:boolean;inView:boolean;busy:boolean}):boolean {
 return s.enabled&&!s.paused&&!s.reduced&&s.visible&&s.inView&&!s.busy;
}
