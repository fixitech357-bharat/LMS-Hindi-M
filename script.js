
const fs = require('fs');
const file = 'c:/Users/Veera/Documents/Codex/2026-06-21/you-are-a-senior-full-stack/quick-hindi-lms/apps/web/src/pages/Dashboards.tsx';
let content = fs.readFileSync(file, 'utf8');

// Find the start of All Courses block
const startStr = '    if (activeTab === \'All Courses\') {';
const startIndex = content.indexOf(startStr);
if (startIndex === -1) throw new Error('Could not find All Courses block');

// Find the end of All Courses block
const endStr = '      );\n    }';
const endIndex = content.indexOf(endStr, startIndex) + endStr.length;

let allCoursesBlock = content.substring(startIndex, endIndex);

// Change \if (activeTab === 'All Courses') {\ to \const renderCourseSyllabus = () => {\
allCoursesBlock = allCoursesBlock.replace(startStr, '  const renderCourseSyllabus = () => {');

// Remove it from renderStudent
content = content.substring(0, startIndex) + content.substring(endIndex);

// Add it just before renderStudent
const renderStudentStr = '  const renderStudent = () => {';
content = content.replace(renderStudentStr, allCoursesBlock + '\n\n' + renderStudentStr);

// Update the fallback tabs
const fallbackStr = '  if (activeTab === \'Course Publishing\' || activeTab === \'My Courses\') {\n    return <ContentLibrary isManageable={true} />;\n  }';
const newFallbackStr = '  if (activeTab === \'All Courses\' || activeTab === \'Course Publishing\' || activeTab === \'My Courses\') {\n    return renderCourseSyllabus();\n  }';
content = content.replace(fallbackStr, newFallbackStr);

fs.writeFileSync(file, content);
console.log('Successfully refactored All Courses into renderCourseSyllabus');

