/**
 * Quiz to Test Migration Script
 * Refactors and renames controllers, routes, and views.
 */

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

const subjectReplacements = [
  `const PREDEFINED_CATEGORIES = [
  'Climate Change',
  'Waste Management',
  'Biodiversity',
  'Water Conservation',
  'Renewable Energy',
  'Sustainable Living',
  'Environmental Policies',
  'General Environmental Awareness'
];`,
  `const PREDEFINED_CATEGORIES = [
  'Mathematics', 'Science', 'Physics', 'Chemistry', 'Biology', 'English', 
  'Social Science', 'History', 'Geography', 'Political Science', 'Economics', 
  'Computer Science', 'Hindi', 'Sanskrit'
];`
];

const filesToMigrate = [
  // Controllers
  { src: 'controllers/quizController.js', dest: 'controllers/testController.js' },
  { src: 'controllers/studentQuizController.js', dest: 'controllers/studentTestController.js' },
  { src: 'controllers/teacherQuizController.js', dest: 'controllers/teacherTestController.js' },
  // Routes
  { src: 'routes/quizRoutes.js', dest: 'routes/testRoutes.js' },
  { src: 'routes/studentQuizRoutes.js', dest: 'routes/studentTestRoutes.js' },
  { src: 'routes/teacherQuizRoutes.js', dest: 'routes/teacherTestRoutes.js' },
  // Views
  { src: 'views/student/quiz-list.ejs', dest: 'views/student/test-list.ejs' },
  { src: 'views/student/quiz-details.ejs', dest: 'views/student/test-details.ejs' },
  { src: 'views/student/quiz-attempt.ejs', dest: 'views/student/test-attempt.ejs' },
  { src: 'views/student/quiz-result.ejs', dest: 'views/student/test-result.ejs' },
  { src: 'views/student/quiz-history.ejs', dest: 'views/student/test-history.ejs' },
  { src: 'views/teacher/quiz-list.ejs', dest: 'views/teacher/test-list.ejs' },
  { src: 'views/teacher/create-quiz.ejs', dest: 'views/teacher/create-test.ejs' },
  { src: 'views/teacher/edit-quiz.ejs', dest: 'views/teacher/edit-test.ejs' },
  { src: 'views/teacher/manage-questions.ejs', dest: 'views/teacher/manage-questions.ejs' },
  { src: 'views/teacher/question-bank.ejs', dest: 'views/teacher/question-bank.ejs' }
];

function migrateFiles() {
  console.log('--- STARTING QUIZ TO TEST CONVERSION ---');

  filesToMigrate.forEach(f => {
    const srcPath = path.join(__dirname, '../', f.src);
    const destPath = path.join(__dirname, '../', f.dest);

    if (!fs.existsSync(srcPath)) {
      console.log(`⚠️ Source file not found: ${f.src}`);
      return;
    }

    let content = fs.readFileSync(srcPath, 'utf8');

    // Run replacements
    replacements.forEach(r => {
      content = content.replace(r.from, r.to);
    });

    // Subject lists mapping for category dropdowns
    if (content.includes('PREDEFINED_CATEGORIES') && content.includes('Climate Change')) {
      content = content.replace(subjectReplacements[0], subjectReplacements[1]);
    }

    // Ensure output directories exist
    const destDir = path.dirname(destPath);
    if (!fs.existsSync(destDir)) {
      fs.mkdirSync(destDir, { recursive: true });
    }

    fs.writeFileSync(destPath, content, 'utf8');
    console.log(`✔ Refactored & Created: ${f.dest}`);

    // Delete source files to maintain clean directories
    fs.unlinkSync(srcPath);
    console.log(`  Cleaned up old source: ${f.src}`);
  });

  console.log('✔ Quiz to Test refactoring completed.');
}

migrateFiles();
