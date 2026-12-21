const postFormat = {
  title: '',
  content: null,
  createdAt: null,
  updatedAt: null,
  attachments: [],
  color: null,
  area: null,
  tags: [],
  replies: [],
  isReply: false,
  isAI: false,
};

const getDirectoryPath = (filePath) => {
  const isAbsolute = filePath.startsWith('/');
  const pathArr = filePath.split(/[/\\]/);
  pathArr.pop();
  let directoryPath = window.electron.joinPath(...pathArr);

  if (isAbsolute && !directoryPath.startsWith('/')) {
    directoryPath = '/' + directoryPath;
  }

  return directoryPath;
};

const getFormattedTimestamp = (date = new Date()) => {
  const year = String(date.getFullYear()).slice(-2);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');

  const fileName = `${year}${month}${day}-${hours}${minutes}${seconds}.md`;

  return fileName;
};

const getFilePathForNewPost = (basePath, timestamp = new Date()) => {
  const date = new Date(timestamp);
  const month = date.toLocaleString('default', { month: 'short' });
  const year = date.getFullYear().toString();
  const fileName = getFormattedTimestamp(date);
  const path = window.electron.joinPath(basePath, year, month, fileName);

  return path;
};

// Only move the calendar day; keep the time of day you actually wrote it,
// so YYMMDD-HHMMSS.md stays unique when backfilling several entries.
const getWritingDateAsDate = (isoDate) => {
  if (!isoDate) return null;
  const [year, month, day] = isoDate.split('-').map(Number);
  const now = new Date();
  return new Date(
    year,
    month - 1,
    day,
    now.getHours(),
    now.getMinutes(),
    now.getSeconds(),
    now.getMilliseconds()
  );
};

const createDirectory = (directoryPath) => {
  return window.electron.mkdir(directoryPath);
};

const getFiles = async (dir) => {
  const files = await window.electron.getFiles(dir);

  return files;
};

const saveFile = (path, file) => {
  return new Promise((resolve, reject) => {
    window.electron.writeFile(path, file, (err) => {
      if (err) {
        console.error('Error writing to file.', err);
        reject(err);
      } else {
        resolve();
      }
    });
  });
};

const deleteFile = (path) => {
  return new Promise((resolve, reject) => {
    window.electron.deleteFile(path, (err) => {
      if (err) {
        console.error('Error deleting file.', err);
        reject(err);
      } else {
        resolve();
      }
    });
  });
};

const generateMarkdown = (content, data) => {
  return window.electron.ipc.invoke('matter-stringify', { content, data });
};

export {
  postFormat,
  createDirectory,
  saveFile,
  deleteFile,
  getFiles,
  getDirectoryPath,
  getFilePathForNewPost,
  getWritingDateAsDate,
  generateMarkdown,
};
