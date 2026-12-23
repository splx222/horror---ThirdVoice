(async()=>{ window.RUN12_DONE=false;
window.RUN12=(async()=>{
  const t0=performance.now(); BOT.tp(-260.5,-96,0); BOT.say('at exit');
  await BOT.until(()=>BOT.find(/Сесть в машину/).length>0,60,'dawn+car'); BOT.say('dawn reached '+((performance.now()-t0)/1000).toFixed(1)+'s after exit; walking to car');
  await BOT.until(()=>!G.player.moveLocked,20,'dawn visible'); // he really walks: a shut gate or a blocked road must fail here
  const walk=async(x,z)=>{ const t=performance.now(); for(;;){ G.input.locked=true; const p=G.player,dx=x-p.pos.x,dz=z-p.pos.z; if(Math.hypot(dx,dz)<0.5) break; p.yaw=Math.atan2(-dx,-dz); G.input.keys.add('KeyW'); if(performance.now()-t>20000){ G.input.keys.delete('KeyW'); throw new Error('stuck on the way to '+x+','+z+' at '+p.pos.x.toFixed(2)+','+p.pos.z.toFixed(2)); } await BOT.sleep(30); } G.input.keys.delete('KeyW'); };
  await walk(0.6,-11); await walk(0.6,-7); await walk(2.0,-2.2); BOT.say('walked through the gate to the car');
  const it=BOT.find(/Сесть в машину/)[0]; it.onUse(it); BOT.say('entered car');
  await BOT.until(()=>G.player.seat,15,'seat'); await BOT.sleep(6000);
  const P=G.player; const mp={x:0,y:1.38,z:-0.55}; const iv=setInterval(()=>{ const e=P.camera.position; P.yaw=Math.atan2(-(mp.x-e.x),-(mp.z-e.z)); P.pitch=Math.atan2(mp.y-e.y,Math.hypot(mp.x-e.x,mp.z-e.z)); },60);
  await BOT.until(()=>G.state.ended,60,'ending B'); clearInterval(iv); BOT.say('ending B finished '+((performance.now()-t0)/1000).toFixed(1)+'s after pressing exit');
  window.RUN12_DONE=true;
})().catch(e=>BOT.say('RUN12 error '+e+' '+(e&&e.stack||'').slice(0,300)));
return 'started'; })()
