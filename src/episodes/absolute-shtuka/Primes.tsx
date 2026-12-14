import React from "react";
import { Img, staticFile, useCurrentFrame } from "remotion";
import { ringSize } from "../../engine/studies/rings";
import { Study } from "../../engine/studies/Study";
import { Layer } from "../../engine/Scene";
import { COPPER, Display, Label, SplitEditorialScene } from "../../engine/SplitEditorialScene";
import { beat, cut, type Shot } from "./clock";
import { ringStart } from "./plate";

const all = ringStart(cut);

export function Primes({time,plate}:Shot) {
  const frame=useCurrentFrame();
  const hope=beat("hope")-.14;
  const space=beat("space")-.16;
  return <Layer time={time} from={all} keepCanvas duration={.23}>
    <SplitEditorialScene art={plate==="armillary"
      ? <Img src={staticFile("plates/"+frame+".png")} width={ringSize} height={ringSize}/>
      : <Study id="armillary" time={time-all}/>}>
      <div style={{ position:"relative", height:552 }}>
        <Layer time={time} to={hope} duration={.16}>
          <Label>Peter Scholze · since 2014</Label>
          <div style={{height:62}}/>
          <Display size={119}>One object<br/>for <i>every</i><br/>prime</Display>
        </Layer>
        <Layer time={time} from={hope} to={space} duration={.16}>
          <Label color={COPPER}>A candidate</Label>
          <div style={{height:55}}/>
          <Display size={120}>The<br/><i>absolute</i><br/>shtuka?</Display>
        </Layer>
        <Layer time={time} from={space} duration={.16}>
          <Label>Scholze’s hope</Label>
          <div style={{height:60}}/>
          <Display size={108}>Calculus<br/>on the<br/><i>integers?</i></Display>
        </Layer>
      </div>
    </SplitEditorialScene>
  </Layer>;
}
