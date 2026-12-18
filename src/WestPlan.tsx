import geo from './data/west.json';

const line=(points:number[][])=>'M'+points.map(p=>p.join(',')).join('L');
const paths=(narrow:boolean)=>(geo.paths as [string,number[][]][])
 .filter(([kind])=>['footway','steps','path','cycleway','pedestrian'].includes(kind)===narrow)
 .map(([,p])=>line(p)).join('');
const streets=paths(false),walks=paths(true);
const roofs=(geo.buildings as [string,number,number[][]][]).map(([,,p])=>line(p)+'Z').join('');
const labels:[string,number,number,number,number][]=[
 ['Duke Chapel',-78,-190,-313,-308],['Perkins',38,-247,128,-346],
 ['Bryan Center',-180,-102,-347,-24],['Main quad',32,-125,119,-6],
 ['Cameron Indoor',-295,280,-344,387],['Card Gym',-221,288,-88,247]
];
export function WestPlan(){
 return <svg viewBox="-390 -414 744 856" role="img" aria-label="West Campus street map with Duke Chapel, Perkins, Bryan Center, main quad, Cameron Indoor and Card Gym" style={{display:'block',width:'100%',maxHeight:'62vh',margin:'12px auto'}}>
 <rect x="-390" y="-414" width="744" height="856" fill="#d9e3ce"/>
 <path d={streets} stroke="#b2b9ae" strokeWidth="9" fill="none"/>
 <path d={walks} stroke="#fff9ee" strokeWidth="3" fill="none"/>
 <path d={roofs} stroke="#385263" strokeWidth="1.5" fill="#78909a" fillRule="evenodd"/>
 {labels.map(([name,x,y,a,b])=><g key={name}>
 <path d={`M${x},${y}L${a+46},${b}`} stroke="#112c50" strokeWidth="3"/>
 <circle cx={x} cy={y} r="8" fill="#ffcc72" stroke="#112c50" strokeWidth="4"/>
 <rect x={a} y={b-26} width={name.length*16+29} height="51" rx="5" fill="#112c50"/>
 <text x={a+13} y={b+10} fill="white" fontFamily="Arial,sans-serif" fontSize="29">{name}</text>
 </g>)}
 <text x="284" y="-361" fontSize="28" fill="#112c50">↑ N</text>
 <path d="M170 386v10h100v-10" fill="none" stroke="#112c50" strokeWidth="4"/>
 <text x="180" y="381" fontSize="25" fill="#112c50">100 m</text>
 </svg>
}
