const form = document.querySelector('#editor-form');
const status = document.querySelector('#status');
const drafts = [];
let source = '';
const exportButton = document.querySelector('#export');
const sourceReady = fetch('studio.js?editor=1', {cache:'no-store'}).then(r => {
  if (!r.ok) throw new Error('Could not load the current gallery.');
  return r.text();
}).then(t => { source = t; }).catch(e => { status.textContent = e.message; });

function drawDrafts() {
  const list = document.querySelector('#drafts');
  list.replaceChildren();
  drafts.forEach((p, i) => {
    const row = document.createElement('div'); row.className = 'draft-item';
    const img = document.createElement('img'); img.src = p.image; img.alt = '';
    const title = document.createElement('span'); title.textContent = `${p.title} · ${p.category === 'brand' ? 'Brand design' : 'Graphics'}`;
    const remove = document.createElement('button'); remove.type = 'button'; remove.textContent = 'Remove';
    remove.onclick = () => { drafts.splice(i,1); drawDrafts(); };
    row.append(img,title,remove); list.append(row);
  });
  exportButton.disabled = !drafts.length || !source;
}

async function readArtwork(file) {
  if (!['image/png','image/jpeg','image/webp'].includes(file.type)) throw new Error('Choose a PNG, JPEG or WebP image.');
  if (file.size > 12 * 1024 * 1024) throw new Error('Please choose an image under 12 MB.');
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height); bitmap.close();
  return canvas.toDataURL('image/webp', .85);
}

function httpsUrl(value) {
  const url = new URL(value);
  if (url.protocol !== 'https:') throw new Error('Please use HTTPS links.');
  return url.href;
}

form.addEventListener('submit', async e => {
  e.preventDefault();
  try {
    await sourceReady;
    if (!source) throw new Error('Could not load the current gallery. Open this editor from the live site.');
    const title = document.querySelector('#title').value.trim();
    if (!title) throw new Error('Enter a project title.');
    const category = document.querySelector('#category').value;
    const href = httpsUrl(document.querySelector('#link').value);
    const file = document.querySelector('#file').files[0];
    const image = file ? await readArtwork(file) : httpsUrl(document.querySelector('#image-url').value);
    drafts.push({title,category,description:category === 'brand' ? 'Brand design · Visual identity' : 'Graphic design · Artwork',image,href,alt:title});
    form.reset(); drawDrafts(); status.textContent = 'Added to your draft. Download the updated gallery when ready.';
  } catch (err) { status.textContent = err.message || 'Check your image and links.'; }
});

exportButton.addEventListener('click', () => {
  if (!source || !drafts.length) return;
  // Escape HTML-sensitive characters because gallery cards use HTML templates.
  const safe = drafts.map(p => ({...p, title:escapeHTML(p.title), alt:escapeHTML(p.alt)}));
  const addition = `\n// Added with the portfolio editor\nprojects.unshift(...${JSON.stringify(safe)});\n`;
  const updated = source.replace("const grid = document.querySelector('#project-grid');", addition + "\nconst grid = document.querySelector('#project-grid');");
  if (updated === source) { status.textContent = 'Gallery format changed. Export could not be created.'; return; }
  const url = URL.createObjectURL(new Blob([updated],{type:'text/javascript'}));
  const a = document.createElement('a'); a.href = url; a.download = 'studio.js'; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  status.textContent = 'Downloaded studio.js. Follow the GitHub steps below to publish.';
});

function escapeHTML(s) { return s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
