const fs = require('fs');

const files = [
  { file: 'server/data/themes/geografia.json', expectedTheme: 'Geografia' },
  { file: 'server/data/themes/historia.json', expectedTheme: 'História' },
  { file: 'server/data/themes/ciencia-tecnologia.json', expectedTheme: 'Ciência & Tecnologia' },
  { file: 'server/data/themes/historia-do-brasil.json', expectedTheme: 'História do Brasil' }
];

let allOk = true;
const summary = {};

files.forEach(({ file, expectedTheme }) => {
  console.log('=== Checking', file, '===');
  if (!fs.existsSync(file)) {
    console.error('File does not exist:', file);
    allOk = false;
    return;
  }
  const content = fs.readFileSync(file, 'utf8');
  let data;
  try {
    data = JSON.parse(content);
  } catch (e) {
    console.error('Invalid JSON:', e.message);
    allOk = false;
    return;
  }

  console.log('Total questions:', data.length);
  if (data.length < 110) {
    console.error('ERROR: Total questions < 110:', data.length);
    allOk = false;
  }

  const diffCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  const correctCounts = { 0: 0, 1: 0, 2: 0, 3: 0 };
  const questionTexts = new Set();

  data.forEach((item, idx) => {
    if (item.theme !== expectedTheme) {
      console.error('Row ' + idx + ': unexpected theme ' + item.theme + ', expected ' + expectedTheme);
      allOk = false;
    }
    if (!Number.isInteger(item.difficulty) || item.difficulty < 1 || item.difficulty > 5) {
      console.error('Row ' + idx + ': invalid difficulty ' + item.difficulty);
      allOk = false;
    } else {
      diffCounts[item.difficulty]++;
    }

    if (!item.question || typeof item.question !== 'string' || item.question.trim().length === 0) {
      console.error('Row ' + idx + ': invalid question string');
      allOk = false;
    }
    const qNorm = item.question.trim().toLowerCase();
    if (questionTexts.has(qNorm)) {
      console.error('Row ' + idx + ': duplicate question: ' + item.question);
      allOk = false;
    }
    questionTexts.add(qNorm);

    if (!Array.isArray(item.options) || item.options.length !== 4) {
      console.error('Row ' + idx + ': options must be array of 4 items');
      allOk = false;
    } else {
      const optSet = new Set(item.options);
      if (optSet.size !== 4) {
        console.error('Row ' + idx + ': duplicate options inside item: ' + JSON.stringify(item.options));
        allOk = false;
      }
    }

    if (![0, 1, 2, 3].includes(item.correctIndex)) {
      console.error('Row ' + idx + ': invalid correctIndex ' + item.correctIndex);
      allOk = false;
    } else {
      correctCounts[item.correctIndex]++;
    }
  });

  console.log('Difficulty breakdown:', diffCounts);
  for (let d = 1; d <= 5; d++) {
    if (diffCounts[d] < 22) {
      console.error('ERROR: difficulty ' + d + ' has only ' + diffCounts[d] + ' (expected >= 22)');
      allOk = false;
    }
  }
  console.log('CorrectIndex distribution:', correctCounts);
  console.log('Unique questions count:', questionTexts.size);

  summary[expectedTheme] = {
    total: data.length,
    difficulties: diffCounts,
    correctDistribution: correctCounts
  };
});

if (allOk) {
  console.log('\n>>> ALL 4 FILES PASSED ALL VALIDATION CHECKS! <<<');
  console.log(JSON.stringify(summary, null, 2));
} else {
  console.error('\n>>> VALIDATION FAILED! <<<');
  process.exit(1);
}
