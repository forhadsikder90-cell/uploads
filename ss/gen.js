// Paste into an aistudio.google.com tab via javascript_tool (defines window.ssGen2), then start it WITHOUT await:
//   window.__job='running'; window.ssGen2(JOB, KEY).then(r=>window.__job=r).catch(e=>window.__job='ERR '+e.message); 'started'
// and poll window.__job every ~20s. JOB = {id, voice, texts:[scene narration...], queries:[[wikimedia query, fallback query], ...]}
// Downloads into Chrome's download folder (D:\claude youtube): <id>_voice.wav, <id>_iNN.jpg, <id>_meta.json
window.ssGen2 = async function (job, KEY) {
  const STYLE = job.style || "Read the following Bangla (Bengali, Bangladesh accent) narration as a lively, energetic, captivating storyteller for a YouTube video — expressive and warm, with excitement at surprising moments. Pause for about one full second between paragraphs. Do not read these instructions aloud.\n\n";
  const sleep = (ms) => new Promise((s) => setTimeout(s, ms));
  const dl = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); };
  const pad = (i) => String(i).padStart(2, '0');
  const models = job.ttsModels || ['gemini-3.8-flash-tts', 'gemini-3.1-flash-tts-preview', 'gemini-2.5-flash-preview-tts', 'gemini-3.8-flash-lite-tts', 'gemini-2.5-pro-preview-tts'];
  let audio = null, used_model = null, errs = [];
  for (const m of models) {
    for (let k = 0; k < 2 && !audio; k++) {
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + m + ':generateContent', {
        method: 'POST', headers: { 'x-goog-api-key': KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: STYLE + job.texts.join('\n\n') }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: job.voice } } } } })
      });
      const j = await r.json();
      if (!j.error) { audio = j.candidates[0].content.parts[0].inlineData; used_model = m; break; }
      errs.push(m + ':' + j.error.code);
      if (j.error.code >= 500) { await sleep(15000); continue; }
      break; // 429/4xx -> next model
    }
    if (audio) break;
  }
  if (!audio) return 'TTS FAILED ' + errs.join(',');
  dl(new Blob([Uint8Array.from(atob(audio.data), (c) => c.charCodeAt(0))], { type: 'audio/wav' }), `${job.id}_voice.wav`);
  const meta = { id: job.id, tts_model: used_model, images: [] }; const usedT = new Set();
  async function commons(q) {
    const u = 'https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrlimit=15&gsrsearch=' + encodeURIComponent(q + ' filetype:bitmap') + '&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=1600&format=json&origin=*';
    const j = await (await fetch(u)).json();
    const pages = Object.values(j.query?.pages || {}).sort((a, b) => a.index - b.index);
    for (const p of pages) {
      const ii = p.imageinfo[0], m = ii.extmetadata || {}; const lic = (m.LicenseShortName?.value || '');
      if (ii.width < 900 || usedT.has(p.title) || /NC|ND|fair use/i.test(lic) || !lic) continue; usedT.add(p.title);
      return { title: p.title, url: ii.thumburl, lic, artist: (m.Artist?.value || '').replace(/<[^>]+>/g, '').trim().slice(0, 80) };
    }
    return null;
  }
  for (let i = 0; i < job.queries.length; i++) {
    const qs = job.queries[i] || []; let c = null;
    for (const q of qs) { c = await commons(q); if (c) break; }
    if (c) { dl(await (await fetch(c.url)).blob(), `${job.id}_i${pad(i)}.jpg`); await sleep(500); }
    meta.images.push(c);
  }
  dl(new Blob([JSON.stringify(meta, null, 1)], { type: 'application/json' }), `${job.id}_meta.json`);
  return 'DONE ' + used_model + ' ' + errs.join(',') + ' | ' + meta.images.map((c, i) => i + ':' + (c ? c.title + ' [' + c.lic + ']' : 'NONE')).join(' ; ');
};
'ssGen2 ready';
