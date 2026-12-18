/** Apply the site's explicit full-motion policy while retaining responsive/contrast rules. */
module.exports = () => ({
  postcssPlugin: 'b2wide-full-motion',
  OnceExit(root, { list }) {
    root.walkAtRules('media', rule => {
      if (!/prefers-reduced-motion/.test(rule.params)) return;
      // Navigation and interaction feedback honor the actual OS preference.
      const file = rule.source?.input.file?.replace(/\\/g, '/');
      if ([
        '/src/styles/transitions.css',
        '/src/styles/navigation-glass.css',
        '/src/components/Header.module.css',
        '/src/components/LanguageSwitch.module.css',
        '/src/components/auth/LoginForm.module.css',
        '/src/components/DiagnosticQuiz.module.css',
      ].some(path => file?.endsWith(path))) return;
      const alternatives = list.comma(rule.params).flatMap(query => {
        if (/\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)/.test(query)) return [];
        return [query
          .replace(/\s+and\s+\(\s*prefers-reduced-motion\s*:\s*no-preference\s*\)/g, '')
          .replace(/\(\s*prefers-reduced-motion\s*:\s*no-preference\s*\)\s+and\s+/g, '')
          .replace(/\(\s*prefers-reduced-motion\s*:\s*no-preference\s*\)/g, 'all')];
      });
      if (!alternatives.length) rule.remove();
      else if (alternatives.includes('all')) rule.replaceWith(...rule.nodes);
      else rule.params = alternatives.join(', ');
    });
  },
});
module.exports.postcss = true;
