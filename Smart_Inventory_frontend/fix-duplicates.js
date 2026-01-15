const fs = require('fs');
const path = require('path');

const pagesDir = path.join(__dirname, 'src/pages');
const files = fs.readdirSync(pagesDir).filter(f => f.endsWith('.jsx'));

files.forEach(file => {
  const filePath = path.join(pagesDir, file);
  let content = fs.readFileSync(filePath, 'utf8');
  
  // Tìm vị trí của export default đầu tiên
  const firstExportIndex = content.indexOf('export default');
  if (firstExportIndex === -1) return;
  
  // Tìm vị trí kết thúc của export default (dòng tiếp theo sau function/component)
  // Tìm dòng cuối cùng có code trước khi có import lại
  let endIndex = firstExportIndex;
  
  // Tìm dòng export default và lấy đến hết function/component
  const lines = content.split('\n');
  let exportLineIndex = -1;
  let braceCount = 0;
  let inFunction = false;
  
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('export default')) {
      exportLineIndex = i;
      // Tìm function/const trước đó
      for (let j = i; j >= 0; j--) {
        if (lines[j].trim().startsWith('function ') || 
            lines[j].trim().startsWith('const ') && lines[j].includes('=') && lines[j].includes('()')) {
          // Tìm closing brace của function này
          braceCount = 0;
          inFunction = false;
          for (let k = j; k < lines.length; k++) {
            const line = lines[k];
            for (const char of line) {
              if (char === '{') {
                braceCount++;
                inFunction = true;
              } else if (char === '}') {
                braceCount--;
                if (inFunction && braceCount === 0) {
                  endIndex = content.indexOf(lines[k + 1] || '', content.indexOf(lines[k]));
                  if (endIndex === -1) {
                    endIndex = content.indexOf(lines[k]) + lines[k].length;
                  }
                  break;
                }
              }
            }
            if (inFunction && braceCount === 0 && endIndex > firstExportIndex) break;
          }
          break;
        }
      }
      break;
    }
  }
  
  // Kiểm tra xem có phần duplicate không (có import sau export default)
  const afterExport = content.substring(endIndex);
  const hasDuplicateImport = afterExport.includes('import ') && 
                            (afterExport.includes('import MainLayout') || 
                             afterExport.includes('import {') ||
                             afterExport.includes('import Button'));
  
  if (hasDuplicateImport) {
    // Tìm vị trí bắt đầu của phần duplicate (dòng import đầu tiên sau export)
    const duplicateStart = content.indexOf('import ', endIndex);
    if (duplicateStart !== -1) {
      // Xóa từ dòng duplicate trở đi
      const newContent = content.substring(0, duplicateStart).trim() + '\n';
      fs.writeFileSync(filePath, newContent, 'utf8');
      console.log(`Fixed: ${file}`);
    }
  }
});

console.log('Done!');


const path = require('path');

const pagesDir = path.join(__dirname, 'src/pages');
const files = fs.readdirSync(pagesDir).filter(f => f.endsWith('.jsx'));

files.forEach(file => {
  const filePath = path.join(pagesDir, file);
  let content = fs.readFileSync(filePath, 'utf8');
  
  // Tìm vị trí của export default đầu tiên
  const firstExportIndex = content.indexOf('export default');
  if (firstExportIndex === -1) return;
  
  // Tìm vị trí kết thúc của export default (dòng tiếp theo sau function/component)
  // Tìm dòng cuối cùng có code trước khi có import lại
  let endIndex = firstExportIndex;
  
  // Tìm dòng export default và lấy đến hết function/component
  const lines = content.split('\n');
  let exportLineIndex = -1;
  let braceCount = 0;
  let inFunction = false;
  
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('export default')) {
      exportLineIndex = i;
      // Tìm function/const trước đó
      for (let j = i; j >= 0; j--) {
        if (lines[j].trim().startsWith('function ') || 
            lines[j].trim().startsWith('const ') && lines[j].includes('=') && lines[j].includes('()')) {
          // Tìm closing brace của function này
          braceCount = 0;
          inFunction = false;
          for (let k = j; k < lines.length; k++) {
            const line = lines[k];
            for (const char of line) {
              if (char === '{') {
                braceCount++;
                inFunction = true;
              } else if (char === '}') {
                braceCount--;
                if (inFunction && braceCount === 0) {
                  endIndex = content.indexOf(lines[k + 1] || '', content.indexOf(lines[k]));
                  if (endIndex === -1) {
                    endIndex = content.indexOf(lines[k]) + lines[k].length;
                  }
                  break;
                }
              }
            }
            if (inFunction && braceCount === 0 && endIndex > firstExportIndex) break;
          }
          break;
        }
      }
      break;
    }
  }
  
  // Kiểm tra xem có phần duplicate không (có import sau export default)
  const afterExport = content.substring(endIndex);
  const hasDuplicateImport = afterExport.includes('import ') && 
                            (afterExport.includes('import MainLayout') || 
                             afterExport.includes('import {') ||
                             afterExport.includes('import Button'));
  
  if (hasDuplicateImport) {
    // Tìm vị trí bắt đầu của phần duplicate (dòng import đầu tiên sau export)
    const duplicateStart = content.indexOf('import ', endIndex);
    if (duplicateStart !== -1) {
      // Xóa từ dòng duplicate trở đi
      const newContent = content.substring(0, duplicateStart).trim() + '\n';
      fs.writeFileSync(filePath, newContent, 'utf8');
      console.log(`Fixed: ${file}`);
    }
  }
});

console.log('Done!');


const path = require('path');

const pagesDir = path.join(__dirname, 'src/pages');
const files = fs.readdirSync(pagesDir).filter(f => f.endsWith('.jsx'));

files.forEach(file => {
  const filePath = path.join(pagesDir, file);
  let content = fs.readFileSync(filePath, 'utf8');
  
  // Tìm vị trí của export default đầu tiên
  const firstExportIndex = content.indexOf('export default');
  if (firstExportIndex === -1) return;
  
  // Tìm vị trí kết thúc của export default (dòng tiếp theo sau function/component)
  // Tìm dòng cuối cùng có code trước khi có import lại
  let endIndex = firstExportIndex;
  
  // Tìm dòng export default và lấy đến hết function/component
  const lines = content.split('\n');
  let exportLineIndex = -1;
  let braceCount = 0;
  let inFunction = false;
  
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('export default')) {
      exportLineIndex = i;
      // Tìm function/const trước đó
      for (let j = i; j >= 0; j--) {
        if (lines[j].trim().startsWith('function ') || 
            lines[j].trim().startsWith('const ') && lines[j].includes('=') && lines[j].includes('()')) {
          // Tìm closing brace của function này
          braceCount = 0;
          inFunction = false;
          for (let k = j; k < lines.length; k++) {
            const line = lines[k];
            for (const char of line) {
              if (char === '{') {
                braceCount++;
                inFunction = true;
              } else if (char === '}') {
                braceCount--;
                if (inFunction && braceCount === 0) {
                  endIndex = content.indexOf(lines[k + 1] || '', content.indexOf(lines[k]));
                  if (endIndex === -1) {
                    endIndex = content.indexOf(lines[k]) + lines[k].length;
                  }
                  break;
                }
              }
            }
            if (inFunction && braceCount === 0 && endIndex > firstExportIndex) break;
          }
          break;
        }
      }
      break;
    }
  }
  
  // Kiểm tra xem có phần duplicate không (có import sau export default)
  const afterExport = content.substring(endIndex);
  const hasDuplicateImport = afterExport.includes('import ') && 
                            (afterExport.includes('import MainLayout') || 
                             afterExport.includes('import {') ||
                             afterExport.includes('import Button'));
  
  if (hasDuplicateImport) {
    // Tìm vị trí bắt đầu của phần duplicate (dòng import đầu tiên sau export)
    const duplicateStart = content.indexOf('import ', endIndex);
    if (duplicateStart !== -1) {
      // Xóa từ dòng duplicate trở đi
      const newContent = content.substring(0, duplicateStart).trim() + '\n';
      fs.writeFileSync(filePath, newContent, 'utf8');
      console.log(`Fixed: ${file}`);
    }
  }
});

console.log('Done!');


const path = require('path');

const pagesDir = path.join(__dirname, 'src/pages');
const files = fs.readdirSync(pagesDir).filter(f => f.endsWith('.jsx'));

files.forEach(file => {
  const filePath = path.join(pagesDir, file);
  let content = fs.readFileSync(filePath, 'utf8');
  
  // Tìm vị trí của export default đầu tiên
  const firstExportIndex = content.indexOf('export default');
  if (firstExportIndex === -1) return;
  
  // Tìm vị trí kết thúc của export default (dòng tiếp theo sau function/component)
  // Tìm dòng cuối cùng có code trước khi có import lại
  let endIndex = firstExportIndex;
  
  // Tìm dòng export default và lấy đến hết function/component
  const lines = content.split('\n');
  let exportLineIndex = -1;
  let braceCount = 0;
  let inFunction = false;
  
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('export default')) {
      exportLineIndex = i;
      // Tìm function/const trước đó
      for (let j = i; j >= 0; j--) {
        if (lines[j].trim().startsWith('function ') || 
            lines[j].trim().startsWith('const ') && lines[j].includes('=') && lines[j].includes('()')) {
          // Tìm closing brace của function này
          braceCount = 0;
          inFunction = false;
          for (let k = j; k < lines.length; k++) {
            const line = lines[k];
            for (const char of line) {
              if (char === '{') {
                braceCount++;
                inFunction = true;
              } else if (char === '}') {
                braceCount--;
                if (inFunction && braceCount === 0) {
                  endIndex = content.indexOf(lines[k + 1] || '', content.indexOf(lines[k]));
                  if (endIndex === -1) {
                    endIndex = content.indexOf(lines[k]) + lines[k].length;
                  }
                  break;
                }
              }
            }
            if (inFunction && braceCount === 0 && endIndex > firstExportIndex) break;
          }
          break;
        }
      }
      break;
    }
  }
  
  // Kiểm tra xem có phần duplicate không (có import sau export default)
  const afterExport = content.substring(endIndex);
  const hasDuplicateImport = afterExport.includes('import ') && 
                            (afterExport.includes('import MainLayout') || 
                             afterExport.includes('import {') ||
                             afterExport.includes('import Button'));
  
  if (hasDuplicateImport) {
    // Tìm vị trí bắt đầu của phần duplicate (dòng import đầu tiên sau export)
    const duplicateStart = content.indexOf('import ', endIndex);
    if (duplicateStart !== -1) {
      // Xóa từ dòng duplicate trở đi
      const newContent = content.substring(0, duplicateStart).trim() + '\n';
      fs.writeFileSync(filePath, newContent, 'utf8');
      console.log(`Fixed: ${file}`);
    }
  }
});

console.log('Done!');




