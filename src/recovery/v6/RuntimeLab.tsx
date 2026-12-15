import {useEffect,useState} from 'react'
import {Link} from 'react-router-dom'
import {compareV6,compareMedia} from './compare'
export default function RuntimeLab(){
 const [report]=useState(compareV6),[media,setMedia]=useState<{mediaChecks:number}|null>(null),[error,setError]=useState('')
 useEffect(()=>{let active=true;compareMedia().then(r=>{if(active)setMedia(r)}).catch(e=>{if(active)setError(String(e))});return ()=>{active=false}},[])
 return <main className="shell section"><Link to="/__recovery/geometry">V5 geometry laboratory</Link><h1>V6 transform and media fixture laboratory</h1><p>Local controlled transforms and lifecycle checks. Not an original renderer.</p>{error?<p role="alert">{error}</p>:media?<pre data-testid="v6-report" style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{JSON.stringify({...report,...media},null,2)}</pre>:<p role="status">Checking fixtures</p>}</main>
}
