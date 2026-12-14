import React from "react";
import { ease } from "../../engine/edit";
import { At } from "../../engine/Scene";
import { Display, Label, COPPER, ICE, INK, QUIET } from "../../engine/SplitEditorialScene";
import { beat, type Shot } from "./clock";
import archive from "./archive.json";

const files=archive.files;
const sample = files.indexOf("AbcInequalityRationals.lean");
const list = [
  "abc", "Roth", "Mordell", "Vojta", "Zilber–Pink", "Absolute shtuka",
  "Extended Riemann hypothesis", "Corollaries",
];

export function Archive({time}: Shot) {
  const sorry=beat("sorry");
  const pause=beat("missing")-.18;
  const absent=beat("missing","no")-.21;
  const uncertain=time>beat("caution")-.14;
  if(time>=beat("caution","Even")-.2) return <>
    <At x={109} y={145} align="left"><Label size={33}>Did both teams use a shtuka?</Label></At>
    {["Alpöge and colleague","OpenAI"].map((name,i)=><React.Fragment key={name}>
      <At x={106} y={344+i*310} align="left">
        <Display size={80} color={i?ICE:COPPER}>{name}</Display></At>
      <At x={1041} y={344+i*310} align="left"><Display size={82}>{i?"No mention":"Unknown"}</Display></At>
      <At x={1045} y={445+i*310} align="left">
        <Label color={QUIET} size={31}>{i?"Scholze’s reading":"No proof in the archive"}</Label></At>
    </React.Fragment>)}
  </>;
  if(time>=pause) return <>
    <At x={109} y={127} align="left"><Label size={32}>Alpöge · announced 7 Dec</Label></At>
    <At x={1808} y={127} align="right"><Label size={32} color={QUIET}>Statements in the download</Label></At>
    {list.map((item,i)=>{
      const sixth=i===5;
      const color=sixth?COPPER:INK;
      const y=247+i*83;
      return <React.Fragment key={item}>
        <At x={105} y={y} align="left"><Label size={34} color={sixth?COPPER:QUIET}>0{i+1}</Label></At>
        <At x={216} y={y} align="left"><Display size={57} italic={sixth} color={color}>{item}</Display></At>
        <At x={1793} y={y} align="right" opacity={sixth?ease(time,absent,.4):1}>
          <Label size={37} color={sixth?COPPER:ICE}>{sixth?"No file":"Present"}</Label>
        </At>
      </React.Fragment>;
    })}
    {uncertain && <At x={1199} y={661}><Label size={36} color={COPPER}>Used for abc?</Label></At>}
  </>;
  const scroll = 5 + 30 * (1-ease(time,beat("files")-.22,2.84));
  const stop=ease(time,beat("files")+.39,2.63);
  const start=(1-stop)*scroll+stop*sample;
  const reveal=ease(time,sorry+.17,.43);
  return <>
    <At x={112} y={133} align="left"><Label size={36} color={QUIET}>statements_only.tar.gz</Label></At>
    <At x={104} y={409} align="left">
      <Display size={119}><i style={{color:ICE}}>{files.length}</i> files<br/>of statements</Display>
    </At>
    <div style={{position:"absolute",left:947,top:106,width:923,height:576,overflow:"hidden",
      maskImage:"linear-gradient(transparent,#000 31%,#000 68%,transparent)"}}>
      {files.map((name,i)=>
        <At key={name} x={1} y={282+(i-start)*66} align="left" opacity={i===sample?1:.45}>
          <Label size={32} color={i===sample?COPPER:QUIET}>{name}</Label>
        </At>)}
    </div>
    <At x={960} y={792} opacity={ease(time,beat("files")+.88,.6)}>
      <Label size={59} color={INK}><span style={{color:ICE}}>theorem</span>{archive.theorem.slice(7, -5)}
        <span style={{color:COPPER,opacity:reveal}}>sorry</span></Label>
    </At>
  </>;
}
