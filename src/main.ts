import './style.css';

// ===== Types =====
interface PosterFormData {
  title: string;
  event: string;
  name: string;
  laboratory: string;
  affiliation: string;
  keywords: string[];
  sections: SectionData[];
}

interface SectionData {
  title: string;
  content: string;
  imageDataUrl: string | null;
}

// ===== App entry =====
const app = document.getElementById('app') as HTMLElement;
if (!app) throw new Error('App element not found');

loadForm();

// ===== Form =====
function loadForm() {
  app.innerHTML = '';
  document.body.style.cssText = '';

  const page = document.createElement('div');
  page.id = 'form-page';

  // Header
  const header = el('div', 'form-header');
  header.innerHTML = `<h1>Research Poster Maker</h1><p>A0サイズ（841mm × 1189mm）・2段組レイアウト</p>`;
  page.appendChild(header);

  // Basic info section
  const basicSection = formSection('基本情報');
  const titleInput = labeledInput('タイトル', 'text', 'ポスタータイトルを入力');
  const eventInput = labeledInput('発表イベント・学会名', 'text', '例：第○○回○○学会');
  const nameInput = labeledInput('発表者名', 'text', '氏名を入力');
  const labInput = labeledInput('研究室名', 'text', '研究室名を入力');
  const affInput = labeledInput('所属機関', 'text', '大学・学部名を入力');
  basicSection.append(titleInput.group, eventInput.group, nameInput.group, labInput.group, affInput.group);
  page.appendChild(basicSection);

  // Keywords section
  const kwSection = formSection('キーワード');
  const kwList = el('div', '');
  kwList.id = 'keywords-list';

  const addKwBtn = el('button', 'btn btn-secondary') as HTMLButtonElement;
  addKwBtn.textContent = '+ キーワードを追加';
  addKwBtn.type = 'button';
  addKwBtn.addEventListener('click', () => addKeyword('', kwList));
  kwSection.append(kwList, addKwBtn);
  page.appendChild(kwSection);

  // Sections
  const secSection = formSection('セクション（2段組で配置されます）');
  const secList = el('div', '');
  secList.id = 'sections-list';

  const addSecBtn = el('button', 'btn btn-secondary') as HTMLButtonElement;
  addSecBtn.textContent = '+ セクションを追加';
  addSecBtn.type = 'button';
  addSecBtn.addEventListener('click', () => addSection({ title: '', content: '', imageDataUrl: null }, secList));
  secSection.append(secList, addSecBtn);
  page.appendChild(secSection);

  // Actions
  const actionsDiv = el('div', '');
  const genBtn = el('button', 'btn btn-generate') as HTMLButtonElement;
  genBtn.textContent = 'ポスターを生成';
  genBtn.type = 'button';
  genBtn.addEventListener('click', () => handleGenerate(
    titleInput.input, eventInput.input, nameInput.input,
    labInput.input, affInput.input, kwList, secList
  ));
  actionsDiv.appendChild(genBtn);
  page.appendChild(actionsDiv);

  app.appendChild(page);

  // Restore saved data
  const saved = localStorage.getItem('posterFormData');
  if (saved) {
    try {
      const data: PosterFormData = JSON.parse(saved);
      (titleInput.input as HTMLInputElement).value = data.title;
      (eventInput.input as HTMLInputElement).value = data.event;
      (nameInput.input as HTMLInputElement).value = data.name;
      (labInput.input as HTMLInputElement).value = data.laboratory;
      (affInput.input as HTMLInputElement).value = data.affiliation;
      data.keywords.forEach(k => addKeyword(k, kwList));
      data.sections.forEach(s => addSection(s, secList));
    } catch {}
  }
}

// ===== Form helpers =====
function el(tag: string, className: string): HTMLElement {
  const e = document.createElement(tag);
  if (className) e.className = className;
  return e;
}

function formSection(title: string): HTMLElement {
  const sec = el('div', 'form-section');
  const h2 = document.createElement('h2');
  h2.textContent = title;
  sec.appendChild(h2);
  return sec;
}

function labeledInput(label: string, type: string, placeholder: string) {
  const group = el('div', 'form-group');
  const lbl = document.createElement('label');
  lbl.textContent = label;
  const input = document.createElement('input') as HTMLInputElement;
  input.type = type;
  input.placeholder = placeholder;
  group.append(lbl, input);
  return { group, input };
}

function addKeyword(value: string, container: HTMLElement) {
  const item = el('div', 'keyword-item');
  const input = document.createElement('input');
  input.type = 'text';
  input.value = value;
  input.placeholder = 'キーワード';
  const removeBtn = el('button', 'remove-btn') as HTMLButtonElement;
  removeBtn.textContent = '×';
  removeBtn.type = 'button';
  removeBtn.addEventListener('click', () => item.remove());
  item.append(input, removeBtn);
  container.appendChild(item);
  input.focus();
}

function addSection(section: SectionData, container: HTMLElement) {
  const idx = container.querySelectorAll('.section-item').length + 1;
  const item = el('div', 'section-item');

  const num = el('div', 'section-num');
  num.textContent = `Section ${idx}`;
  item.appendChild(num);

  const removeBtn = el('button', 'remove-section-btn') as HTMLButtonElement;
  removeBtn.textContent = '×';
  removeBtn.type = 'button';
  removeBtn.addEventListener('click', () => {
    item.remove();
    // Renumber
    container.querySelectorAll('.section-item .section-num').forEach((n, i) => {
      n.textContent = `Section ${i + 1}`;
    });
  });
  item.appendChild(removeBtn);

  const titleInput = document.createElement('input');
  titleInput.type = 'text';
  titleInput.placeholder = 'セクションタイトル（例：はじめに）';
  titleInput.value = section.title;
  item.appendChild(titleInput);

  const contentInput = document.createElement('textarea');
  contentInput.placeholder = '本文を入力（改行可）';
  contentInput.value = section.content;
  item.appendChild(contentInput);

  const fileLabel = el('div', 'form-group');
  const fileLabelText = document.createElement('label');
  fileLabelText.textContent = '画像（オプション）';
  fileLabelText.style.fontSize = '12px';
  fileLabelText.style.color = '#1565C0';
  fileLabelText.style.marginBottom = '4px';
  fileLabelText.style.display = 'block';
  const fileInput = document.createElement('input') as HTMLInputElement;
  fileInput.type = 'file';
  fileInput.accept = 'image/*';
  fileLabel.append(fileLabelText, fileInput);

  // Thumbnail preview for saved image
  const preview = el('img', '') as HTMLImageElement;
  preview.style.cssText = 'max-width:100%;max-height:80px;border-radius:4px;margin-top:4px;display:none;';
  if (section.imageDataUrl) {
    preview.src = section.imageDataUrl;
    preview.style.display = 'block';
  }

  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        preview.src = e.target?.result as string;
        preview.style.display = 'block';
        (item as any)._imageDataUrl = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    } else {
      preview.style.display = 'none';
      (item as any)._imageDataUrl = null;
    }
  });

  fileLabel.appendChild(preview);
  item.appendChild(fileLabel);

  // Store data url for saved sections
  (item as any)._imageDataUrl = section.imageDataUrl;

  container.appendChild(item);
}

// ===== Collect & Generate =====
function handleGenerate(
  titleEl: HTMLElement, eventEl: HTMLElement, nameEl: HTMLElement,
  labEl: HTMLElement, affEl: HTMLElement,
  kwList: HTMLElement, secList: HTMLElement
) {
  const getValue = (el: HTMLElement) => (el as HTMLInputElement).value.trim();

  const keywords: string[] = [];
  kwList.querySelectorAll<HTMLInputElement>('.keyword-item input').forEach(i => {
    if (i.value.trim()) keywords.push(i.value.trim());
  });

  const sections: SectionData[] = [];
  secList.querySelectorAll<HTMLElement>('.section-item').forEach(item => {
    const titleIn = item.querySelector<HTMLInputElement>('input[type="text"]');
    const contentIn = item.querySelector<HTMLTextAreaElement>('textarea');
    sections.push({
      title: titleIn?.value.trim() ?? '',
      content: contentIn?.value.trim() ?? '',
      imageDataUrl: (item as any)._imageDataUrl ?? null
    });
  });

  const data: PosterFormData = {
    title: getValue(titleEl),
    event: getValue(eventEl),
    name: getValue(nameEl),
    laboratory: getValue(labEl),
    affiliation: getValue(affEl),
    keywords,
    sections
  };

  // Save (without images for storage efficiency)
  const saveData = { ...data, sections: data.sections.map(s => ({ ...s, imageDataUrl: null })) };
  localStorage.setItem('posterFormData', JSON.stringify(saveData));

  renderPoster(data);
}

// ===== Poster Render =====
function renderPoster(data: PosterFormData) {
  // Set A0 body
  document.body.style.cssText = `
    width: 841mm;
    height: 1189mm;
    margin: 0;
    padding: 0;
    background: #ffffff;
    /* overflow: hidden; */
    font-family: 'Segoe UI', 'Helvetica Neue', Arial, sans-serif;
  `;

  // Inject poster stylesheet
  const existingStyle = document.getElementById('poster-style');
  if (existingStyle) existingStyle.remove();
  const style = document.createElement('style');
  style.id = 'poster-style';
  style.textContent = POSTER_CSS;
  document.head.appendChild(style);

  app.innerHTML = '';
  app.className = 'poster';

  // ===== HEADER =====
  const header = el('div', 'poster-header');

  const titleEl = el('h1', 'poster-title');
  titleEl.textContent = data.title || 'ポスタータイトル';
  header.appendChild(titleEl);

  const metaRow = el('div', 'poster-meta');
  const authorSpan = el('span', 'poster-author');
  authorSpan.textContent = data.name;
  const labSpan = el('span', 'poster-lab');
  labSpan.textContent = data.laboratory;
  const affSpan = el('span', 'poster-aff');
  affSpan.textContent = data.affiliation;
  metaRow.append(authorSpan, labSpan, affSpan);
  header.appendChild(metaRow);

  if (data.event) {
    const eventBadge = el('div', 'poster-event');
    eventBadge.textContent = data.event;
    header.appendChild(eventBadge);
  }

  if (data.keywords.length > 0) {
    const kwRow = el('div', 'poster-keywords');
    const kwLabel = el('span', 'kw-label');
    kwLabel.textContent = 'Keywords:';
    kwRow.appendChild(kwLabel);
    data.keywords.forEach(kw => {
      const badge = el('span', 'kw-badge');
      badge.textContent = kw;
      kwRow.appendChild(badge);
    });
    header.appendChild(kwRow);
  }

  app.appendChild(header);

  // ===== 2-COLUMN BODY =====
  const body = el('div', 'poster-body');

  // 行数を計算し、等高・全埋めレイアウトを設定
  // 偶数: ちょうど N/2 行で全面埋め
  // 奇数: ceil(N/2) 行で、最終行の右列は空白
  if (data.sections.length > 0) {
    const nRows = Math.ceil(data.sections.length / 2);
    body.style.gridTemplateRows = `repeat(${nRows}, 1fr)`;
  }

  if (data.sections.length === 0) {
    const empty = el('div', 'poster-empty');
    empty.textContent = 'セクションが登録されていません';
    body.appendChild(empty);
  } else {
    data.sections.forEach((section, idx) => {
      const card = el('div', 'poster-card');

      const secHeader = el('div', 'card-header');
      const secNum = el('span', 'card-num');
      secNum.textContent = String(idx + 1).padStart(2, '0');
      const secTitle = el('h2', 'card-title');
      secTitle.textContent = section.title || `Section ${idx + 1}`;
      secHeader.append(secNum, secTitle);
      card.appendChild(secHeader);

      const content = el('p', 'card-content');
      // Support newlines
      content.innerHTML = section.content.replace(/\n/g, '<br>');
      card.appendChild(content);

      if (section.imageDataUrl) {
        const imgWrap = el('div', 'card-img-wrap');
        const img = document.createElement('img') as HTMLImageElement;
        img.src = section.imageDataUrl;
        img.className = 'card-img';
        imgWrap.appendChild(img);
        card.appendChild(imgWrap);
      }

      body.appendChild(card);
    });
  }

  app.appendChild(body);

  // ===== FOOTER =====
  const footer = el('div', 'poster-footer');
  footer.textContent = data.affiliation ? `© ${data.laboratory}  ·  ${data.affiliation}` : data.laboratory;
  app.appendChild(footer);

  // Back button (hidden on print)
  const backBtn = el('button', 'back-btn no-print') as HTMLButtonElement;
  backBtn.textContent = '← フォームに戻る';
  backBtn.addEventListener('click', loadForm);
  document.body.appendChild(backBtn);

  // Print button
  const printBtn = el('button', 'print-btn no-print') as HTMLButtonElement;
  printBtn.textContent = '印刷 / PDF保存';
  printBtn.addEventListener('click', () => window.print());
  document.body.appendChild(printBtn);
}

// ===== Poster CSS (injected at render time) =====
const POSTER_CSS = `
/* ============================================
   POSTER STYLES  —  A0 Portrait (841×1189mm)
   Blue Split Complementary palette:
     Base:    #0D47A1 / #1565C0 / #42A5F5
     Split 1: #F57F17  (Amber)
     Split 2: #BF360C  (Red-Orange)
   ============================================ */

.poster {
  width: 841mm;
  height: 1189mm;
  background: #ffffff;
  display: flex;
  flex-direction: column;
  
}

/* --- Header --- */
.poster-header {
  background: linear-gradient(160deg, #0A2472 0%, #0D47A1 60%, #1565C0 100%);
  color: white;
  padding: 18mm 20mm 14mm;
  flex-shrink: 0;
}

.poster-title {
  font-size: 112pt;
  font-weight: 800;
  line-height: 1.2;
  letter-spacing: 0.3px;
  margin-bottom: 8mm;
  text-shadow: 0 2px 8px rgba(0,0,0,0.2);
}

.poster-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4mm 10mm;
  margin-bottom: 6mm;
}

.poster-author {
  font-size: 64pt;
  font-weight: 700;
  color: #E3F2FD;
}

.poster-lab,
.poster-aff {
  font-size: 52pt;
  color: #90CAF9;
  position: relative;
}

.poster-lab::before,
.poster-aff::before {
  content: '|';
  margin-right: 10mm;
  opacity: 0.4;
}

.poster-event {
  display: inline-block;
  background: #BF360C;
  color: white;
  font-size: 44pt;
  font-weight: 600;
  padding: 3mm 7mm;
  border-radius: 3mm;
  margin-bottom: 5mm;
  letter-spacing: 0.5px;
}

.poster-keywords {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2mm 4mm;
  margin-top: 3mm;
}

.kw-label {
  font-size: 44pt;
  color: #90CAF9;
  font-weight: 600;
  margin-right: 2mm;
}

.kw-badge {
  background: rgba(245, 127, 23, 0.2);
  border: 1.5px solid #F57F17;
  color: #FFE0B2;
  font-size: 42pt;
  padding: 1.5mm 5mm;
  border-radius: 20mm;
  font-weight: 500;
}

/* --- 2-column body --- */
.poster-body {
  flex: 1;
  display: grid;
  grid-template-columns: 1fr 1fr;
  /* grid-template-rows は JS で動的に設定 */
  gap: 6mm;
  padding: 8mm 12mm;
  /* overflow: hidden; */
}

.poster-card {
  background: #ffffff;
  border: 1.5px solid #BBDEFB;
  border-radius: 3mm;
  /* overflow: hidden; */
  display: flex;
  flex-direction: column;
  box-shadow: 0 1mm 4mm rgba(13, 71, 161, 0.08);
}

.card-header {
  background: linear-gradient(135deg, #E3F2FD, #EFF8FF);
  border-bottom: 2px solid #42A5F5;
  padding: 4mm 5mm;
  display: flex;
  align-items: center;
  gap: 4mm;
}

.card-num {
  font-size: 80pt;
  font-weight: 900;
  color: #F57F17;
  line-height: 1;
  flex-shrink: 0;
  font-style: italic;
}

.card-title {
  font-size: 60pt;
  font-weight: 700;
  color: #0D47A1;
  line-height: 1.3;
}

.card-content {
  font-size: 44pt;
  line-height: 1.7;
  color: #1A237E;
  padding: 5mm 5mm;
  flex: 1;
}

.card-img-wrap {
  padding: 0 5mm 5mm;
  text-align: center;
}

.card-img {
  max-width: 100%;
  max-height: 80mm;
  height: auto;
  border-radius: 2mm;
  border: 1px solid #E3F2FD;
}

/* --- Footer --- */
.poster-footer {
  background: #0A2472;
  color: #90CAF9;
  text-align: center;
  font-size: 36pt;
  padding: 4mm 12mm;
  flex-shrink: 0;
  letter-spacing: 0.5px;
}

/* --- Back/Print buttons (screen only) --- */
.back-btn,
.print-btn {
  position: fixed;
  top: 16px;
  border: none;
  cursor: pointer;
  font-size: 14px;
  font-weight: 600;
  padding: 10px 18px;
  border-radius: 6px;
  z-index: 9999;
  box-shadow: 0 3px 10px rgba(0,0,0,0.2);
  transition: all 0.2s;
}

.back-btn {
  left: 16px;
  background: #1565C0;
  color: white;
}

.back-btn:hover {
  background: #0D47A1;
}

.print-btn {
  right: 16px;
  background: #F57F17;
  color: white;
}

.print-btn:hover {
  background: #E65100;
}

.poster-empty {
  grid-column: 1 / -1;
  text-align: center;
  color: #90CAF9;
  font-size: 56pt;
  padding: 30mm;
}

/* --- Print --- */
@media print {
  .no-print { display: none !important; }

  html, body {
    width: 841mm;
    height: 1189mm;
    margin: 0;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .poster {
    height: 1189mm;
    page-break-after: avoid;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .poster-header,
  .poster-footer,
  .poster-event,
  .card-header,
  .kw-badge {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  @page {
    size: A0 portrait;
    margin: 0;
  }
}
`;
