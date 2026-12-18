// Browser stand-in for the Supabase Edge Function "coach" (classic script, load it in <head> before the app).
// Replaces fetch() for .../functions/v1/coach. localStorage.MOCKFN picks the reply:
//   (unset) streamed answer as server-sent events, '404' function not deployed, 'nokey' GROQ_API_KEY missing,
//   '429' free quota used up, '502' Groq error. The last request is kept in window.__coachReq.
(function(){
  const real = window.fetch.bind(window);
  const sse = (parts, signal) => new ReadableStream({
    async start(c){
      const enc = new TextEncoder();
      for(const p of parts){
        await new Promise(r => setTimeout(r, 60));
        if(signal && signal.aborted){ c.error(new DOMException('The user aborted a request.', 'AbortError')); return; }
        // split a chunk across reads on purpose, like a real network stream
        const s = 'data: ' + JSON.stringify({ choices: [{ delta: { content: p } }] }) + '\n\n';
        c.enqueue(enc.encode(s.slice(0, 7))); c.enqueue(enc.encode(s.slice(7)));
      }
      c.enqueue(enc.encode('data: [DONE]\n\n')); c.close();
    }
  });
  window.fetch = async (url, opt) => {
    if(!String(url).includes('/functions/v1/coach')) return real(url, opt);
    window.__coachReq = { url: String(url), headers: opt.headers, body: JSON.parse(opt.body) };
    const m = localStorage.MOCKFN;
    const j = (o, s) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json' } });
    if(m === '404') return j({ code: 'NOT_FOUND', message: 'Requested function was not found' }, 404);
    if(m === 'nokey') return j({ error: 'no_key' }, 500);
    if(m === '429') return j({ error: 'upstream', status: 429 }, 429);
    if(m === '502') return j({ error: 'upstream', status: 400, detail: 'model_decommissioned' }, 502);
    return new Response(sse(['Hyvä **treeni**! ', 'Maastaveto nousi ', 'tasaisesti. ', 'Jatka samaan malliin. 💪'], opt.signal),
      { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
  };
})();
