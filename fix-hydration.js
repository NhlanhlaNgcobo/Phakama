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
    // Ensure we only add it if it isn't already there
    if (!content.includes('suppressHydrationWarning')) {
      content = content.replace(/<style dangerouslySetInnerHTML/g, '<style suppressHydrationWarning dangerouslySetInnerHTML');
      fs.writeFileSync(fullPath, content);
      console.log(`Updated ${f}`);
    }
  }
});
