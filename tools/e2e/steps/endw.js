(async()=>{ const iv=setInterval(()=>{ if(G.state.ended){ BOT.say('ENDING SCREEN shown: '+document.getElementById('end')?.textContent); clearInterval(iv);} },250); return 'ok'; })()
