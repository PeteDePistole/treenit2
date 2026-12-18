// Browser stand-in for @mlc-ai/web-llm, used to test the Pages coach without downloading a model.
// localStorage.MOCKLLMFAIL=1 makes loading fail, MOCKGENFAIL=1 makes answering fail. The last prompt is kept in window.__lastPrompt.
// localStorage.MOCKCACHE holds a comma-separated list of "cached" model ids for hasModelInCache.
const cached = () => (localStorage.MOCKCACHE || '').split(',').filter(Boolean);
export async function hasModelInCache(id){ return cached().includes(id); }
export async function deleteModelAllInfoInCache(id){ localStorage.MOCKCACHE = cached().filter(x => x !== id).join(','); }
export async function CreateMLCEngine(model, cfg, chatOpts){
  window.__mockModel = model; window.__mockChatOpts = chatOpts;
  if(!cached().includes(model)) localStorage.MOCKCACHE = cached().concat(model).join(',');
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
      // MOCKCRASH=1: reload the page mid-answer, like iPhone Safari does when memory runs out
      // (a real crash fires no page events, so keep the app's unload handlers from clearing its run marker)
      if(localStorage.MOCKCRASH === '1'){
        localStorage.removeItem('MOCKCRASH');
        const rm = Storage.prototype.removeItem;
        Storage.prototype.removeItem = function(k){ if(k === 'sali-syksy26-llm-run') return; return rm.call(this, k); };
        setTimeout(() => location.reload(), 50); await new Promise(() => {});
      }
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
