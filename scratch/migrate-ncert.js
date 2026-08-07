/**
 * NCERT Academic Hierarchy Seeding Script
 * Populates Firestore with Classes 1-12, Standard Subjects, Chapters, and Topics.
 */

const { db } = require('../config/firebase');

const classesList = Array.from({ length: 12 }, (_, i) => `Class ${i + 1}`);

const subjectsByClass = {
  // Elementary / Middle
  'Class 1': ['Mathematics', 'English', 'Hindi', 'Environmental Studies'],
  'Class 5': ['Mathematics', 'English', 'Hindi', 'Environmental Studies'],
  'Class 8': ['Mathematics', 'Science', 'Social Science', 'English', 'Hindi', 'Sanskrit'],
  // High School
  'Class 9': ['Mathematics', 'Science', 'Social Science', 'English', 'Hindi', 'Sanskrit'],
  'Class 10': ['Mathematics', 'Science', 'Social Science', 'English', 'Hindi', 'Sanskrit'],
  // Senior Secondary
  'Class 11': ['Physics', 'Chemistry', 'Mathematics', 'Biology', 'English', 'Computer Science', 'Economics', 'Political Science', 'History'],
  'Class 12': ['Physics', 'Chemistry', 'Mathematics', 'Biology', 'English', 'Computer Science', 'Economics', 'Political Science', 'History']
};

// Fallback subjects list for classes not specifically configured above
const defaultSubjects = ['Mathematics', 'Science', 'Social Science', 'English', 'Hindi'];

const sampleChaptersBySubject = {
  'Physics': [
    { name: 'Electric Charges and Fields', topics: ['Frictional Electricity', 'Coulombs Law', 'Electric Field Intensity'] },
    { name: 'Electrostatic Potential and Capacitance', topics: ['Electrostatic Potential', 'Capacitors and Capacitance', 'Dielectrics'] }
  ],
  'Chemistry': [
    { name: 'Solutions', topics: ['Types of Solutions', 'Solubility', 'Vapour Pressure'] },
    { name: 'Electrochemistry', topics: ['Galvanic Cells', 'Nernst Equation', 'Conductance'] }
  ],
  'Science': [
    { name: 'Chemical Reactions and Equations', topics: ['Balanced Equations', 'Combination Reaction', 'Oxidation and Reduction'] },
    { name: 'Life Processes', topics: ['Nutrition', 'Respiration', 'Transportation in Humans'] }
  ],
  'Mathematics': [
    { name: 'Real Numbers', topics: ['Euclids Division Lemma', 'Fundamental Theorem of Arithmetic', 'Irrational Numbers'] },
    { name: 'Relations and Functions', topics: ['Types of Relations', 'One-to-One and Onto Functions', 'Binary Operations'] }
  ]
};

async function seedNcert() {
  console.log('--- SEEDING NCERT ACADEMIC DATA TREE ---');

  try {
    const batch = db.batch();

    for (let cName of classesList) {
      const classId = cName.replace(/\s+/g, '-').toLowerCase();
      const classRef = db.collection('classes').doc(classId);
      
      batch.set(classRef, {
        classId,
        name: cName,
        createdAt: new Date()
      });

      console.log(`Prepared class: ${cName}`);

      const subjects = subjectsByClass[cName] || defaultSubjects;

      for (let sName of subjects) {
        const subjectId = `${classId}-${sName.replace(/\s+/g, '-').toLowerCase()}`;
        const subRef = db.collection('subjects').doc(subjectId);

        batch.set(subRef, {
          subjectId,
          classId,
          className: cName,
          name: sName,
          createdAt: new Date()
        });

        // Seed chapters if sample exists
        const chapters = sampleChaptersBySubject[sName] || [
          { name: `Introduction to ${sName}`, topics: [`Overview of ${sName}`, `Basic Concepts of ${sName}`] }
        ];

        let chapIndex = 1;
        for (let ch of chapters) {
          const chapterId = `${subjectId}-ch${chapIndex}`;
          const chapRef = db.collection('chapters').doc(chapterId);

          batch.set(chapRef, {
            chapterId,
            subjectId,
            classId,
            name: ch.name,
            order: chapIndex,
            createdAt: new Date()
          });

          let topicIndex = 1;
          for (let tpName of ch.topics) {
            const topicId = `${chapterId}-tp${topicIndex}`;
            const topicRef = db.collection('topics').doc(topicId);

            batch.set(topicRef, {
              topicId,
              chapterId,
              subjectId,
              classId,
              name: tpName,
              order: topicIndex,
              createdAt: new Date()
            });

            topicIndex++;
          }
          chapIndex++;
        }
      }
    }

    console.log('Committing seed batch to Firestore...');
    await batch.commit();
    console.log('✔ Seeding complete. NCERT database tables are successfully populated.');
  } catch (err) {
    console.error('❌ Seeding failed:', err.message);
  }
}

seedNcert();
