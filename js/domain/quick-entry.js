// Registro rápido: tira data, horário e duração de uma frase como "dentista sexta às 14h por 1h30"
// e deixa só o nome. As expressões rodam sobre o texto sem acentos (n) e cortam os mesmos trechos do original (s).
import { addDays, parseYmd, today } from './dates.js';

export function parseQuickEntry(text,t=today()){
 const FOLD={'á':'a','à':'a','â':'a','ã':'a','é':'e','ê':'e','í':'i','ó':'o','ô':'o','õ':'o','ú':'u','ç':'c'};
 let s=' '+text.replace(/\s+/g,' ')+' ',n=s.toLowerCase().replace(/[áàâãéêíóôõúç]/g,c=>FOLD[c]);
 let day=null,start=null,dur=null,m;
 const take=re=>{const r=re.exec(n);if(!r)return null;s=s.slice(0,r.index)+' '+s.slice(r.index+r[0].length);n=n.slice(0,r.index)+' '+n.slice(r.index+r[0].length);return r};
 const tm=(h,mi)=>+h<24&&+(mi||0)<60?+h*60+ +(mi||0):null;
 const H='(?:h|hs|hrs?|horas?)';
 // das 6h até as 18h
 if(m=take(new RegExp(`[\\s,](?:d[ao]s?|a partir d[ao]s?)\\s+(\\d{1,2})(?:[:h](\\d{2}))?\\s*${H}?\\s+(?:ate|as|a)\\s+(?:as\\s+)?(\\d{1,2})(?:[:h](\\d{2}))?\\s*${H}?(?=[\\s,.])`))){const a=tm(m[1],m[2]),b=tm(m[3],m[4]);if(a!=null&&b!=null){start=a;dur=b>a?b-a:b+1440-a}}
 // dura 12 horas / com duração de 1h30 / por 45 min
 if(m=take(new RegExp(`[\\s,](?:com\\s+)?(?:(?:uma\\s+)?duracao\\s+de|dura(?:ndo)?|leva|durante|por)\\s+(\\d+(?:[.,]\\d+)?)\\s*(${H}|min|minutos?)(?:\\s*e?\\s*(\\d{1,2})\\s*(?:min|minutos?)?)?(?=[\\s,.])`))){const v=parseFloat(m[1].replace(',','.'));dur=/^m/.test(m[2])?Math.round(v):Math.round(v*60)+(+m[3]||0)}
 // datas
 const MES=['janeiro','fevereiro','marco','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
 const ymdOf=(dd,mm,yy)=>{let y=yy?(+yy<100?2000+ +yy:+yy):+t.slice(0,4);let d=`${y}-${String(mm).padStart(2,'0')}-${String(dd).padStart(2,'0')}`;if(!yy&&d<t)d=`${y+1}${d.slice(4)}`;return d};
 if(take(/[\s,](?:no\s+|para\s+)?depois\s+de\s+amanha(?=[\s,.])/))day=addDays(t,2);
 else if(take(/[\s,](?:para\s+)?amanha(?=[\s,.])/))day=addDays(t,1);
 else if(take(/[\s,](?:para\s+)?hoje(?=[\s,.])/))day=t;
 if(!day){const W=['domingo','segunda','terca','quarta','quinta','sexta','sabado'];
  for(let i=0;i<7&&!day;i++)if(take(new RegExp(`[\\s,](?:(?:n[ao]|para\\s+(?:a|o)|proxim[ao]|n[ao]\\s+proxim[ao])\\s+)?${W[i]}(?:-feira)?(?=[\\s,.])`)))day=addDays(t,(i-parseYmd(t).getDay()+7)%7||7)}
 if(!day&&(m=take(/[\s,](?:(?:n?o\s+|para\s+o\s+)?dia\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?=[\s,.])/)))day=ymdOf(m[1],m[2],m[3]);
 if(!day&&(m=take(new RegExp(`[\\s,](?:(?:n?o\\s+|para\\s+o\\s+)?dia\\s+)?(\\d{1,2})\\s+de\\s+(${MES.join('|')})(?:\\s+de\\s+(\\d{4}))?(?=[\\s,.])`))))day=ymdOf(m[1],MES.indexOf(m[2])+1,m[3]);
 if(!day&&(m=take(/[\s,](?:n?o\s+|para\s+o\s+)?dia\s+(\d{1,2})(?=[\s,.])/))){let y=+t.slice(0,4),mo=+t.slice(5,7);if(+m[1]<+t.slice(8,10)){mo++;if(mo>12){mo=1;y++}}day=`${y}-${String(mo).padStart(2,'0')}-${String(m[1]).padStart(2,'0')}`}
 // horário: às 14h, 9:30, 14 horas
 if(start==null&&(m=take(new RegExp(`[\\s,](?:(?:a|as|ao|pelas?)\\s+)?(\\d{1,2})(?::(\\d{2})|h(\\d{2})?|\\s*horas?)(?=[\\s,.])`)))){const v=tm(m[1],m[2]||m[3]);if(v!=null)start=v}
 if(start!=null&&!day)day=t;
 if(dur!=null&&start==null)start=480;
 let title=s.replace(/\s+([,.;])/g,'$1').replace(/([,.;])(\s*[,.;])+/g,'$1').replace(/\s+/g,' ').trim();
 for(let k=0;k<3;k++)title=title.replace(/^[,.;\s]+|[,.;\s]+$/g,'').replace(/\s+(com|no|na|em|para|pro|pra|e|de|as|às|a|o|dia)$/i,'');
 title=title.replace(/^./,c=>c.toUpperCase());
 return{title,day,start,dur};
}
