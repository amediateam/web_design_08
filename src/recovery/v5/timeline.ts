// Positions observed in V5 AST. Inputs are explicit; original runtime values remain HOLD.
export type OffsetInputs={back:number;INTRO_SHIFT:number;at:number;IN:number;HOLD:number;i:number}
export function timelinePosition(line:number,method:string,p:OffsetInputs):number|'>'{
 switch(line){
 case 959:return p.back
 case 1140:return (method==='to'?4.8:5)+p.INTRO_SHIFT
 case 1258:return method==='to'?p.at+p.IN+p.HOLD:p.at
 case 1269:return p.at
 case 2747:return p.i>0?'>':0
 default:throw Error('unsupported timeline source location')
 }
}
