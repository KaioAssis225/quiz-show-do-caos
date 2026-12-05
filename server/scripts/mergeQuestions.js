import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const THEMES_DIR = path.resolve(__dirname, '../data/themes');
const OUTPUT_FILE = path.resolve(__dirname, '../data/questions.json');

export function mergeQuestions(options = { dryRun: false }) {
  if (!fs.existsSync(THEMES_DIR)) {
    console.error(`Diretório de temas não encontrado: ${THEMES_DIR}`);
    return { success: false, total: 0 };
  }

  const files = fs.readdirSync(THEMES_DIR).filter(file => file.endsWith('.json'));
  console.log(`Encontrados ${files.length} arquivos JSON em ${THEMES_DIR}`);

  const allQuestions = [];
  const seenQuestions = new Set();
  const duplicateList = [];
  const invalidList = [];

  const statsByTheme = {};
  const statsByStar = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

  for (const file of files) {
    const filePath = path.join(THEMES_DIR, file);
    let items = [];
    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      items = JSON.parse(content);
      if (!Array.isArray(items)) {
        console.error(`Aviso: O arquivo ${file} não contém um array de perguntas.`);
        continue;
      }
    } catch (err) {
      console.error(`Erro ao ler/parsear ${file}:`, err.message);
      continue;
    }

    for (const item of items) {
      // Validação
      if (!item || typeof item !== 'object') {
        invalidList.push({ file, reason: 'Item não é objeto', item });
        continue;
      }

      const theme = typeof item.theme === 'string' ? item.theme.trim() : '';
      const question = typeof item.question === 'string' ? item.question.trim() : '';
      const optionsArr = Array.isArray(item.options) ? item.options.map(o => String(o).trim()) : [];
      const correctIndex = item.correctIndex;
      const difficulty = Number.isInteger(item.difficulty)
        ? Math.min(Math.max(item.difficulty, 1), 5)
        : (item.difficulty ? Math.min(Math.max(Math.round(item.difficulty), 1), 5) : 3);

      if (!theme) {
        invalidList.push({ file, reason: 'Tema ausente ou inválido', item });
        continue;
      }

      if (!question) {
        invalidList.push({ file, reason: 'Pergunta ausente ou vazia', item });
        continue;
      }

      if (optionsArr.length !== 4) {
        invalidList.push({ file, reason: 'Opções não contêm exatamente 4 elementos', item });
        continue;
      }

      // Validar 4 itens únicos
      const uniqueOptions = new Set(optionsArr.map(o => o.toLowerCase()));
      if (uniqueOptions.size !== 4) {
        invalidList.push({ file, reason: 'Opções contêm itens duplicados', item });
        continue;
      }

      if (typeof correctIndex !== 'number' || !Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3) {
        invalidList.push({ file, reason: 'correctIndex inválido (deve ser 0..3)', item });
        continue;
      }

      // Deduplicação
      const normKey = question.toLowerCase();
      if (seenQuestions.has(normKey)) {
        duplicateList.push({ theme, question });
        continue;
      }
      seenQuestions.add(normKey);

      const validQuestion = {
        theme,
        difficulty,
        question,
        options: optionsArr,
        correctIndex
      };

      allQuestions.push(validQuestion);

      // Atualiza estatísticas
      if (!statsByTheme[theme]) {
        statsByTheme[theme] = { total: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
      }
      statsByTheme[theme].total++;
      statsByTheme[theme][difficulty]++;
      statsByStar[difficulty]++;
    }
  }

  console.log('\n=========================================');
  console.log('       RELATÓRIO DE CONSOLIDAÇÃO');
  console.log('=========================================');
  console.log(`Total de arquivos processados: ${files.length}`);
  console.log(`Perguntas válidas adicionadas: ${allQuestions.length}`);
  console.log(`Perguntas duplicadas ignoradas: ${duplicateList.length}`);
  console.log(`Perguntas inválidas ignoradas: ${invalidList.length}`);

  if (invalidList.length > 0) {
    console.log(`\nExemplos de itens inválidos (${Math.min(invalidList.length, 5)}):`);
    invalidList.slice(0, 5).forEach((inv, i) => {
      console.log(`  [${i + 1}] Arquivo: ${inv.file} | Motivo: ${inv.reason}`);
    });
  }

  console.log('\n--- DISTRIBUIÇÃO GERAL POR NÍVEL DE ESTRELAS ---');
  for (let s = 1; s <= 5; s++) {
    const count = statsByStar[s] || 0;
    const pct = allQuestions.length > 0 ? ((count / allQuestions.length) * 100).toFixed(1) : '0.0';
    console.log(`  ${'★'.repeat(s)}${'☆'.repeat(5 - s)} (${s} estrelas): ${count} perguntas (${pct}%)`);
  }

  console.log('\n--- DISTRIBUIÇÃO POR TEMA ---');
  const themesSorted = Object.keys(statsByTheme).sort();
  for (const theme of themesSorted) {
    const st = statsByTheme[theme];
    console.log(`\n  📚 Tema: "${theme}" (Total: ${st.total})`);
    console.log(`     ★1: ${st[1]} | ★2: ${st[2]} | ★3: ${st[3]} | ★4: ${st[4]} | ★5: ${st[5]}`);
  }

  console.log('\n=========================================');

  if (options.dryRun) {
    console.log('Modo dry-run: Nenhum arquivo foi modificado no disco.');
  } else {
    // Se nenhum arquivo de tema foi processado e a lista estiver vazia, não sobrescrever a menos que seja intencional
    if (allQuestions.length === 0 && files.length === 0) {
      console.log('Nenhum arquivo de tema processado. questions.json preservado.');
    } else {
      fs.writeFileSync(OUTPUT_FILE, JSON.stringify(allQuestions, null, 2), 'utf-8');
      console.log(`✅ Arquivo gravado com sucesso em: ${OUTPUT_FILE}`);
    }
  }

  return {
    total: allQuestions.length,
    duplicates: duplicateList.length,
    invalids: invalidList.length,
    statsByTheme,
    statsByStar
  };
}

// Execução direta via CLI
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const isDryRun = process.argv.includes('--dry-run');
  mergeQuestions({ dryRun: isDryRun });
}
