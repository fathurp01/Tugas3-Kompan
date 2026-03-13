const previewTitle = document.getElementById('previewTitle');
const previewContainer = document.getElementById('previewContainer');

const params = new URLSearchParams(window.location.search);
const fileName = params.get('name') || 'Unknown file';
const fileUrl = params.get('url') || '';
const fileType = (params.get('type') || '').toLowerCase();

const getExtension = (name) => {
  const parts = name.split('.');
  return parts.length > 1 ? parts.pop().toLowerCase() : '';
};

const escapeHtml = (value) => {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\"/g, '&quot;')
    .replace(/'/g, '&#039;');
};

const renderUnsupported = () => {
  previewContainer.innerHTML = `
    <div class="alert alert-warning mb-0">
      Preview not supported for this file type.
      <a href="${fileUrl}" target="_blank" rel="noopener" class="alert-link">Open file</a>.
    </div>
  `;
};

const renderPreview = async () => {
  if (!fileUrl) {
    previewContainer.innerHTML = '<div class="alert alert-danger mb-0">Missing file URL.</div>';
    return;
  }

  const ext = getExtension(fileName);
  const isImage = fileType.startsWith('image/') || ['jpg', 'jpeg', 'png', 'gif'].includes(ext);
  const isPdf = fileType === 'application/pdf' || ext === 'pdf';
  const isVideo = fileType.startsWith('video/') || ext === 'mp4';
  const isText = fileType.startsWith('text/') || ['txt', 'md', 'json', 'csv', 'log'].includes(ext);

  if (isImage) {
    previewContainer.innerHTML = `<img src="${fileUrl}" alt="${escapeHtml(fileName)}" class="img-fluid rounded" />`;
    return;
  }

  if (isPdf) {
    previewContainer.innerHTML = `<iframe src="${fileUrl}" class="w-100 border rounded" style="height: 75vh;" title="PDF Preview"></iframe>`;
    return;
  }

  if (isVideo) {
    previewContainer.innerHTML = `
      <video controls class="w-100 rounded" style="max-height: 75vh;">
        <source src="${fileUrl}" type="video/mp4" />
        Your browser does not support video preview.
      </video>
    `;
    return;
  }

  if (isText) {
    try {
      const response = await fetch(fileUrl);
      if (!response.ok) throw new Error('Unable to fetch text preview');
      const textContent = await response.text();
      previewContainer.innerHTML = `<pre class="text-preview mb-0">${escapeHtml(textContent)}</pre>`;
      return;
    } catch (error) {
      console.error(error);
      previewContainer.innerHTML = `
        <div class="alert alert-warning mb-0">
          Text preview unavailable (check S3 CORS/public access).
          <a href="${fileUrl}" target="_blank" rel="noopener" class="alert-link">Open file</a>.
        </div>
      `;
      return;
    }
  }

  renderUnsupported();
};

previewTitle.textContent = fileName;
renderPreview();
