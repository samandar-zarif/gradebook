// @ts-check
import fs from 'node:fs';
import path from 'node:path';
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import importPlugin from 'eslint-plugin-import';
import checkFile from 'eslint-plugin-check-file';
import reactHooks from 'eslint-plugin-react-hooks';

// ---------------------------------------------------------------------------
// Layers:  app  ->  pages  ->  features  ->  shared
// A layer may import only from layers to its right. Slices inside pages/ and
// features/ may not import each other.
// ---------------------------------------------------------------------------

const listDirs = (dir) =>
  fs.existsSync(dir)
    ? fs.readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)
    : [];

/** One zone per slice: it may import from its own folder, never from a sibling. */
const isolate = (layerDir, hint) =>
  listDirs(layerDir).map((name) => ({
    target: path.posix.join(layerDir, name),
    from: layerDir,
    except: [`./${name}`],
    message: `"${name}" must not import a sibling. ${hint}`,
  }));

const MAX_COMPONENT_DEPTH = 2; // components/A/components/B is the limit
const PASCAL = /^[A-Z][a-zA-Z0-9]*$/;

const local = {
  rules: {
    structure: {
      meta: { type: 'problem', schema: [] },
      create(context) {
        const rel = path.relative(context.cwd, context.filename).split(path.sep);
        const dirs = rel.slice(0, -1);
        const file = rel.at(-1) ?? '';
        if (dirs.includes('ui')) return {}; // shared/ui is vendored shadcn code
        const problems = [];

        const badFolder = dirs.find(
          (d, i) => i > 0 && ['pages', 'components', 'layouts'].includes(dirs[i - 1]) && !PASCAL.test(d),
        );
        if (badFolder) problems.push(`Folder "${badFolder}" must be PascalCase.`);

        if (dirs.at(-1) === 'components' && file.endsWith('.tsx'))
          problems.push(`Put "${file}" in its own folder: components/${file.replace('.tsx', '')}/.`);

        const depth = dirs.filter((d) => d === 'components').length;
        if (depth > MAX_COMPONENT_DEPTH)
          problems.push(`Components nested ${depth} levels deep (max ${MAX_COMPONENT_DEPTH}). Flatten or move up.`);

        return problems.length
          ? { Program: (node) => problems.forEach((message) => context.report({ node, message })) }
          : {};
      },
    },
  },
};

// Folders whose contents must be consumed through their index.ts.
const SEGMENTS = ['hooks', 'utils', 'types', 'constants', 'schemas', 'api', 'store', 'context', 'lib', 'i18n'];

export default tseslint.config(
  {
    ignores: ['dist', 'build', 'coverage', 'node_modules', 'supabase', 'src/shared/api/database.types.ts'],
  },

  js.configs.recommended,
  ...tseslint.configs.recommended,

  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { import: importPlugin, 'check-file': checkFile, 'react-hooks': reactHooks, local },
    settings: { 'import/resolver': { typescript: { project: './tsconfig.json' } } },
    rules: {
      ...reactHooks.configs.recommended.rules,

      // --- Size -------------------------------------------------------------
      'max-lines': ['error', { max: 200, skipBlankLines: true, skipComments: true }],
      'max-lines-per-function': ['warn', { max: 80, skipBlankLines: true, skipComments: true }],
      complexity: ['warn', 12],

      // --- Exports ----------------------------------------------------------
      'import/no-default-export': 'error',

      // --- Layers -----------------------------------------------------------
      'import/no-restricted-paths': [
        'error',
        {
          zones: [
            { target: './src/shared', from: './src/features', message: 'shared must not depend on features.' },
            { target: './src/shared', from: './src/pages', message: 'shared must not depend on pages.' },
            { target: './src/shared', from: './src/app', message: 'shared must not depend on app.' },
            { target: './src/features', from: './src/pages', message: 'features must not depend on pages.' },
            { target: './src/features', from: './src/app', message: 'features must not depend on app.' },
            { target: './src/pages', from: './src/app', message: 'pages must not depend on app.' },
            ...isolate('./src/pages', 'Move shared code into a feature or src/shared.'),
            ...isolate('./src/features', 'Compose features in a page, or move the code to src/shared.'),
          ],
        },
      ],

      // --- Public API only --------------------------------------------------
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^@/shared/(?!lib/|ui/|assets/|theme/theme\\.css$)[^/]+/.+',
              message: 'Import from the folder index, e.g. "@/shared/components".',
            },
            {
              regex: '^@/shared/lib(/[^/]+/.+)?$',
              message: 'Import one lib wrapper at a time, e.g. "@/shared/lib/toast".',
            },
            {
              regex: '^@/features/[^/]+/.+',
              message: 'Import a feature through its index, e.g. "@/features/grades".',
            },
            {
              regex: '^@/pages/[^/]+/.+',
              message: 'Import a page only through its entry point, e.g. "@/pages/PageA".',
            },
            {
              regex: '^(\\.\\./)+(.+/)?(shared|features|pages|app)(/|$)',
              message: 'Use the "@/" alias to reach another layer.',
            },
            {
              regex: '^\\.{1,2}/(.+/)?components/[^/]+/.+',
              message: 'Import a component through its folder index, e.g. "./components".',
            },
            {
              regex: `^\\.{1,2}/(.+/)?(${SEGMENTS.join('|')})/.+`,
              message: 'Import through the folder index, e.g. "./hooks".',
            },
          ],
        },
      ],

      // --- Env only through shared/config ----------------------------------
      'no-restricted-syntax': [
        'error',
        {
          selector: "MemberExpression[object.type='MetaProperty'][property.name='env']",
          message: 'Read env vars from "@/shared/config", which validates them at startup.',
        },
      ],

      'import/no-cycle': ['error', { maxDepth: 10 }],
      'import/no-duplicates': 'error',
      'import/no-self-import': 'error',
      'import/no-useless-path-segments': ['error', { noUselessIndex: true }],

      // --- Naming -----------------------------------------------------------
      'local/structure': 'error',
      'check-file/filename-naming-convention': [
        'error',
        {
          '**/!(index|main).tsx': 'PASCAL_CASE',
          '**/hooks/!(index).ts': 'use+([A-Z])*([a-zA-Z0-9])',
          '**/*Context.ts': 'PASCAL_CASE',
          '**/!(hooks)/!(index|*Context).ts': 'CAMEL_CASE',
        },
        { ignoreMiddleExtensions: true },
      ],

      // Allows `interface LazyLoadedSlices extends WithSlice<...> {}` (Redux) and module augmentation
      '@typescript-eslint/no-empty-object-type': ['error', { allowInterfaces: 'with-single-extends' }],
    },
  },

  { files: ['src/shared/config/env.ts'], rules: { 'no-restricted-syntax': 'off' } },
  {
    files: ['src/**/*.d.ts'],
    rules: { 'check-file/filename-naming-convention': 'off', 'import/no-default-export': 'off' },
  },

  // shadcn components are generated: kebab-case, single files, some over 200 lines.
  {
    files: ['src/shared/ui/**'],
    rules: {
      'check-file/filename-naming-convention': 'off',
      'max-lines': 'off',
      'max-lines-per-function': 'off',
    },
  },

  // index files are barrels: re-exports only
  {
    files: ['src/**/index.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Program > :not(ExportNamedDeclaration[source], ExportAllDeclaration)',
          message: 'index files may only re-export: export { X } from "./X".',
        },
      ],
    },
  },

  // Page entry points: the only default export in the app (React.lazy needs it)
  { files: ['src/pages/*/index.tsx'], rules: { 'import/no-default-export': 'off' } },

  {
    files: ['src/**/*.{test,spec,stories}.{ts,tsx}'],
    rules: {
      'max-lines': ['error', { max: 400, skipBlankLines: true, skipComments: true }],
      'max-lines-per-function': 'off',
      'import/no-default-export': 'off',
    },
  },
);
