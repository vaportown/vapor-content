import React from "react";
import { Img, staticFile, useCurrentFrame } from "remotion";
import { ringSize } from "../../engine/studies/rings";
import { Study } from "../../engine/studies/Study";
import { ease, handoff } from "../../engine/edit";
import { At, Layer } from "../../engine/Scene";
import { Display, COPPER, ICE, INK, Label, SplitEditorialScene } from "../../engine/SplitEditorialScene";
import { Dial } from "./Dial";
import { Addresses } from "./Curve";
import { beat, cut, type Shot } from "./clock";
import { ringStart } from "./plate";

const all = ringStart(cut);

function Clocks({ time }: Shot) {
  const introduce = beat("seven") - .42;
  const pair = ease(time, introduce, .92);
  const compare = handoff(ease(time, beat("different"), .65));
  const four = ease(time, beat("clock", "count") - .18, 2.78);
  const one = ease(time, beat("clock", "one") - .05, 1.02);
  const next = ease(time, beat("seven", "land") - .45, .82);
  return <>
    <At x={960} y={138} opacity={compare.outgoing}><Display size={99}>Counting past <i>four</i></Display></At>
    <At x={960} y={138} opacity={compare.incoming}><Display size={96}>One prime at a time</Display></At>
    {[5, 7].map((p, i) => {
      const step = i ? next : one;
      const x = i ? 1380 : 960 - pair * 420;
      const show = i ? pair : 1;
      return <React.Fragment key={i}>
        <At x={x} y={488} opacity={show} scale={i ? .88 + .12 * pair : 1}>
          <Dial size={548} modulus={p} position={4 * four + step} start={4 * four}/>
        </At>
        <At x={x} y={831} opacity={show}>
          {four < 1 ? <Label size={43} color={ICE}>{p} positions</Label> :
            <Display size={79} color={INK}>4 + 1 = <span style={{ color: COPPER }}>{step > .92 ? 5 % p : "?"}</span>
              <span style={{ fontSize: 53, color: ICE }}> (mod {p})</span></Display>}
        </At>
      </React.Fragment>;
    })}
  </>;
}

export function Primes(shot: Shot) {
  const { time } = shot;
  const clock = beat("clock") - .14;
  const frame = useCurrentFrame();
  const name = beat("scholze") - .08;
  const caveat = beat("caution") - .08;
  return <>
    <Layer time={time} to={clock} duration={0}>
      <At x={960} y={214}><Display size={117}>Back to the <i>primes</i></Display></At>
      <Addresses start={beat("return")} time={time}/>
    </Layer>
    <Layer time={time} from={clock} to={all} fadeIn={0} fadeOut={.21}><Clocks {...shot}/></Layer>
    <Layer time={time} from={all} keepCanvas>
      <SplitEditorialScene art={shot.plate === "armillary"
        ? <Img src={staticFile("plates/" + frame + ".png")} width={ringSize} height={ringSize}/>
        : <Study id="armillary" time={time - all}/>}>
        <div style={{ position: "relative", height: 538 }}>
          <Layer time={time} to={name} duration={.2}>
            <Label color={COPPER}>The goal</Label>
            <div style={{ height: 52 }}/>
            <Display size={122}>One object<br/>for <i>every</i><br/>prime</Display>
          </Layer>
          <Layer time={time} from={name} to={caveat} duration={.2}>
            <Label>Peter Scholze</Label>
            <div style={{ height: 59 }}/>
            <Display size={116}>Could this be<br/>the <i>absolute</i><br/>shtuka?</Display>
          </Layer>
          <Layer time={time} from={caveat} duration={.2}>
            <Label color={COPPER}>Scholze’s caution</Label>
            <div style={{ height: 58 }}/>
            <Display size={117}>Did the proofs<br/>use <i>item 6?</i></Display>
          </Layer>
        </div>
      </SplitEditorialScene>
    </Layer>
  </>;
}
