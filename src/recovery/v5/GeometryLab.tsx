import {useState} from 'react'
import {Link} from 'react-router-dom'
import {compareV5} from './compare'
export default function GeometryLab(){
 const [report]=useState(compareV5)
 return <main className="shell section"><Link to="/__recovery/oracle">V4 laboratory</Link><h1>V5 geometry and state guard laboratory</h1><p>Static AST samples and controlled numerical inputs. No original media, runtime camera pose, or full phone state machine.</p><pre data-testid="v5-report" style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{JSON.stringify(report,null,2)}</pre></main>
}
