// Independent local lifecycle guard. Original cleanup parity not claimed.
export class DisposalScope{
 private cleanups:Array<()=>void>=[]
 private closed=false
 add(cleanup:()=>void){if(this.closed){cleanup();return}this.cleanups.push(cleanup)}
 dispose(){if(this.closed)return;this.closed=true;const errors:unknown[]=[];for(const fn of this.cleanups.reverse()){try{fn()}catch(e){errors.push(e)}}this.cleanups=[];if(errors.length)throw new AggregateError(errors,'scene cleanup')}
}
