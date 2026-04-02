const fs = require('fs');
const path = require('path');

const files = [
  'app/pricing/page.tsx',
  'app/page.tsx',
  'app/onboarding/page.tsx',
  'app/generate/page.tsx',
  'app/dashboard/page.tsx',
  'app/auth/signup/page.tsx',
  'app/auth/reset/page.tsx',
  'app/auth/login/page.tsx',
  'app/auth/layout.tsx',
  'app/account/page.tsx'
];

files.forEach(f => {
  const fullPath = path.join(__dirname, f);
  if (fs.existsSync(fullPath)) {
    let content = fs.readFileSync(fullPath, 'utf8');
    content = content.replace(/<style>\{`/g, '<style dangerouslySetInnerHTML={{ __html: `');
    content = content.replace(/`\}<\/style>/g, '` }} />');
    fs.writeFileSync(fullPath, content);
    console.log(`Updated ${f}`);
  }
});
