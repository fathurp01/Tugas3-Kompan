const uploadForm = document.getElementById('uploadForm');
const fileInput = document.getElementById('fileInput');
const uploadBtn = document.getElementById('uploadBtn');
const tableBody = document.getElementById('filesTableBody');
const alertContainer = document.getElementById('alertContainer');
const searchInput = document.getElementById('searchInput');

let allFiles = [];

const showAlert = (message, type = 'success') => {
  alertContainer.innerHTML = `
    <div class="alert alert-${type} alert-dismissible fade show" role="alert">
      ${message}
      <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    </div>
  `;
};

const formatDate = (rawDate) => {
  const date = new Date(rawDate);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleString();
};

const formatFileSize = (bytes) => {
  const size = Number(bytes || 0);
  if (!size) return '0 Bytes';
  const units = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const index = Math.floor(Math.log(size) / Math.log(1024));
  const value = size / Math.pow(1024, index);
  return `${value.toFixed(index === 0 ? 0 : 2)} ${units[index]}`;
};

const escapeHtml = (value) => {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\"/g, '&quot;')
    .replace(/'/g, '&#039;');
};

const renderTable = (files) => {
  if (!files.length) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="4" class="text-center text-muted py-4">No files found.</td>
      </tr>
    `;
    return;
  }

  tableBody.innerHTML = files
    .map((file) => {
      const safeName = escapeHtml(file.file_name);
      const safeSize = escapeHtml(formatFileSize(file.file_size));
      const uploaded = formatDate(file.upload_date);

      const previewUrl = `/preview.html?name=${encodeURIComponent(file.file_name)}&url=${encodeURIComponent(
        file.file_url
      )}&type=${encodeURIComponent(file.file_type || '')}`;

      return `
        <tr>
          <td>${safeName}</td>
          <td>${safeSize}</td>
          <td>${escapeHtml(uploaded)}</td>
          <td class="text-end">
            <a class="btn btn-sm btn-outline-primary me-1" href="${previewUrl}">Preview</a>
            <a class="btn btn-sm btn-outline-success me-1" href="${file.file_url}" target="_blank" rel="noopener">Download</a>
            <button class="btn btn-sm btn-outline-danger" data-delete-id="${file.id}">Delete</button>
          </td>
        </tr>
      `;
    })
    .join('');
};

const fetchFiles = async () => {
  try {
    const response = await fetch('/files');
    if (!response.ok) {
      throw new Error('Failed to fetch files');
    }

    allFiles = await response.json();
    renderTable(allFiles);
  } catch (error) {
    console.error(error);
    tableBody.innerHTML = `
      <tr>
        <td colspan="4" class="text-center text-danger py-4">Unable to load files.</td>
      </tr>
    `;
  }
};

const uploadFile = async (event) => {
  event.preventDefault();

  const file = fileInput.files[0];
  if (!file) {
    showAlert('Please select a file to upload.', 'warning');
    return;
  }

  const formData = new FormData();
  formData.append('file', file);

  uploadBtn.disabled = true;
  uploadBtn.textContent = 'Uploading...';

  try {
    const response = await fetch('/upload', {
      method: 'POST',
      body: formData
    });

    const payload = await response.json();

    if (!response.ok) {
      throw new Error(payload.message || 'Upload failed');
    }

    showAlert('File uploaded successfully.');
    uploadForm.reset();
    await fetchFiles();
  } catch (error) {
    console.error(error);
    showAlert(error.message || 'Upload failed.', 'danger');
  } finally {
    uploadBtn.disabled = false;
    uploadBtn.textContent = 'Upload File';
  }
};

const handleDeleteClick = async (event) => {
  const target = event.target;
  if (!target.matches('[data-delete-id]')) return;

  const fileId = target.getAttribute('data-delete-id');
  if (!fileId) return;

  const shouldDelete = window.confirm('Delete this file from storage?');
  if (!shouldDelete) return;

  target.disabled = true;

  try {
    const response = await fetch(`/files/${fileId}`, {
      method: 'DELETE'
    });

    const payload = await response.json();

    if (!response.ok) {
      throw new Error(payload.message || 'Delete failed');
    }

    showAlert('File deleted successfully.');
    await fetchFiles();
  } catch (error) {
    console.error(error);
    showAlert(error.message || 'Delete failed.', 'danger');
  } finally {
    target.disabled = false;
  }
};

const handleSearch = () => {
  const query = searchInput.value.trim().toLowerCase();

  if (!query) {
    renderTable(allFiles);
    return;
  }

  const filtered = allFiles.filter((file) => file.file_name.toLowerCase().includes(query));
  renderTable(filtered);
};

uploadForm.addEventListener('submit', uploadFile);
tableBody.addEventListener('click', handleDeleteClick);
searchInput.addEventListener('input', handleSearch);

fetchFiles();
