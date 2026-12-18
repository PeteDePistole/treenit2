// Browser stand-in for @mlc-ai/web-llm, used to test the Pages coach without downloading a model.
// localStorage.MOCKLLMFAIL=1 makes loading fail, MOCKGENFAIL=1 makes answering fail. The last prompt is kept in window.__lastPrompt.
export async function CreateMLCEngine(model, cfg){
  window.__mockModel = model;
  for(const p of [0.1, 0.4, 0.8, 1]){
    await new Promise(r => setTimeout(r, 150));
    cfg && cfg.initProgressCallback && cfg.initProgressCallback({ progress: p, text: 'mock' });
  }
  if(localStorage.MOCKLLMFAIL === '1') throw new Error('Failed to fetch');
  let stop = false;
  return {
    async resetChat(){},
    async unload(){ window.__unloaded = (window.__unloaded || 0) + 1; },
    interruptGenerate(){ stop = true; },
    chat: { completions: { async create({ messages }){
      window.__lastPrompt = messages[0].content;
      if(localStorage.MOCKGENFAIL === '1') throw new Error('mock generation failure');
      stop = false;
      const words = 'Hyvä **treeni**! Maastaveto nousi tasaisesti. Jatka samaan malliin ensi kerralla. 💪'.split(' ');
      return (async function*(){
        for(const w of words){
          if(stop) return;
          await new Promise(r => setTimeout(r, 60));
          yield { choices: [{ delta: { content: w + ' ' } }] };
        }
      })();
    } } }
  };
}
