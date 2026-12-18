const fs = require('fs');
let code = fs.readFileSync('apps/web/src/pages/Dashboards.tsx', 'utf8');

// The issue in renderStudent is missing closing divs for grid grid-cols-1 md:grid-cols-3 and the main div.
// It ends around line 618.
const fix1 = code.replace(
  /(\<div className="text-slate-300 group-hover:text-indigo-600 transition-colors"\>\s*\<Download className="w-4 h-4" \/\>\s*\<\/div\>\s*\<\/div\>\s*\)\)\}\s*\<\/div\>\s*\<\/div\>\s*\<\/div\>\s*)(?=\<\/div\>\s*\);\s*\};)/,
  \      </div>\n    </div>\n // add two more closing divs
);

// Actually, regex can be flaky. Let's just do a manual string replacement.
// Find the exact chunk from earlier:
const brokenChunkStudent =                   </div>
                ))}
              </div>
            </div>
          </div>
      </div>
    );
  };;

const fixedChunkStudent =                   </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };;
  
let fixedCode = code.replace(brokenChunkStudent, fixedChunkStudent);

// Wait, renderTutor and renderAdmin might also have syntax errors according to tsc.
// Let's check them.
// "src/pages/Dashboards.tsx(732,3): error TS1381: Unexpected token. Did you mean {'}'} or &rbrace;?"
// "src/pages/Dashboards.tsx(850,3): error TS1381: Unexpected token. Did you mean {'}'} or &rbrace;?"
// Let's run a small script to find unmatched tags in JSX!
fs.writeFileSync('apps/web/src/pages/Dashboards.tsx', fixedCode);
console.log('Fixed renderStudent.');
