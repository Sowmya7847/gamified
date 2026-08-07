const fs = require('fs');
const path = require('path');

const replacements = [
  { from: /quiz/g, to: 'test' },
  { from: /Quiz/g, to: 'Test' },
  { from: /quizzes/g, to: 'tests' },
  { from: /Quizzes/g, to: 'Tests' },
  { from: /quizResults/g, to: 'results' },
  { from: /questionBank/g, to: 'questions' },
  { from: /EcoPlatform/g, to: 'NCERT LMS' }
];

const files = [
  { src: 'views/quiz-list.ejs', dest: 'views/test-list.ejs' },
  { src: 'views/quiz-details.ejs', dest: 'views/test-details.ejs' },
  { src: 'views/quiz-player.ejs', dest: 'views/test-player.ejs' },
  { src: 'views/quiz-result.ejs', dest: 'views/test-result.ejs' },
  { src: 'views/teacher/quiz-generator.ejs', dest: 'views/teacher/test-generator.ejs' }
];

files.forEach(f => {
  const srcPath = path.join(__dirname, '../', f.src);
  const destPath = path.join(__dirname, '../', f.dest);

  if (fs.existsSync(srcPath)) {
    let content = fs.readFileSync(srcPath, 'utf8');
    replacements.forEach(r => {
      content = content.replace(r.from, r.to);
    });
    fs.writeFileSync(destPath, content, 'utf8');
    console.log(`✔ Refactored & Created: ${f.dest}`);
    fs.unlinkSync(srcPath);
  } else {
    console.log(`⚠️ File not found: ${f.src}`);
  }
});
