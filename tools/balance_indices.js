const fs = require('fs');

const files = [
  'server/data/themes/geografia.json',
  'server/data/themes/historia.json',
  'server/data/themes/ciencia-tecnologia.json',
  'server/data/themes/historia-do-brasil.json'
];

// Deterministic shuffle with target index rotation
files.forEach((file, fIdx) => {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  
  data.forEach((item, idx) => {
    const correctVal = item.options[item.correctIndex];
    // Deterministic new target index roughly evenly distributed 0, 1, 2, 3
    const targetIdx = (idx * 3 + fIdx) % 4;
    
    // Create new options array
    const wrongOptions = item.options.filter((_, i) => i !== item.correctIndex);
    
    // Put wrong options around targetIdx
    const newOptions = [];
    let wrongPtr = 0;
    for (let i = 0; i < 4; i++) {
      if (i === targetIdx) {
        newOptions.push(correctVal);
      } else {
        newOptions.push(wrongOptions[wrongPtr++]);
      }
    }
    
    item.options = newOptions;
    item.correctIndex = targetIdx;
  });

  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
  console.log('Balanced options for', file);
});
