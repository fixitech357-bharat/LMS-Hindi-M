import fs from 'fs';
import path from 'path';

const srcDir = path.join(__dirname, 'apps/web/src');

function walkDir(dir: string) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      walkDir(fullPath);
    } else if (fullPath.endsWith('.tsx') || fullPath.endsWith('.ts')) {
      let content = fs.readFileSync(fullPath, 'utf8');
      
      // We want to replace `import.meta.env.VITE_API_URL || 'http://localhost:4000'`
      // with `import.meta.env.VITE_API_URL ?? ''` or something that works if it's not defined.
      // Wait, if it's not defined, it is undefined. `undefined ?? ''` is `''`.
      // Let's replace `${import.meta.env.VITE_API_URL || 'http://localhost:4000'}` with `${import.meta.env.VITE_API_URL || ''}`
      // And we will require .env.development to have VITE_API_URL=http://localhost:4000
      
      if (content.includes("import.meta.env.VITE_API_URL || 'http://localhost:4000'")) {
        content = content.replace(/import\.meta\.env\.VITE_API_URL \|\| 'http:\/\/localhost:4000'/g, "import.meta.env.VITE_API_URL ?? ''");
        fs.writeFileSync(fullPath, content);
        console.log(`Updated ${fullPath}`);
      }
    }
  }
}

walkDir(srcDir);
