// @ts-check
// react-structure standard v2
import fs from "node:fs";
import path from "node:path";
import js from "@eslint/js";
import tseslint from "typescript-eslint";
import importPlugin from "eslint-plugin-import";
import checkFile from "eslint-plugin-check-file";
import reactHooks from "eslint-plugin-react-hooks";

// ---------------------------------------------------------------------------
// Layers:  app  ->  pages  ->  features  ->  shared
// A layer may import only from layers to its right. Slices inside pages/ and
// features/ may not import each other.
//
// Units: a page, layout, component or hook is a FOLDER whose index file IS the
// unit. Its types and constants live in its own types/ and constants/ folders.
// Collection folders (components/, hooks/, utils/, a feature root, shared
// modules) have an index that only re-exports.
// ---------------------------------------------------------------------------

const listDirs = (dir) =>
  fs.existsSync(dir)
    ? fs
        .readdirSync(dir, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => d.name)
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
const HOOK = /^use[A-Z][a-zA-Z0-9]*$/;
const COMPONENT_PARENTS = ["pages", "components", "layouts"];

const local = {
  rules: {
    structure: {
      meta: { type: "problem", schema: [] },
      create(context) {
        const rel = path
          .relative(context.cwd, context.filename)
          .split(path.sep);
        const dirs = rel.slice(0, -1);
        const file = rel.at(-1) ?? "";
        if (dirs.includes("ui")) return {}; // shared/ui is vendored shadcn code
        const parent = dirs.at(-1) ?? "";
        const grand = dirs.at(-2) ?? "";
        const problems = [];

        dirs.forEach((d, i) => {
          if (i === 0) return;
          if (COMPONENT_PARENTS.includes(dirs[i - 1]) && !PASCAL.test(d))
            problems.push(`Folder "${d}" must be PascalCase.`);
          if (dirs[i - 1] === "hooks" && !HOOK.test(d))
            problems.push(`Hook folder "${d}" must be named useSomething.`);
        });

        // Collection folders hold unit folders plus index.ts, nothing else.
        if (COMPONENT_PARENTS.includes(parent) && file !== "index.ts")
          problems.push(
            `${parent}/ may only contain folders and index.ts. Move "${file}" into its own folder.`,
          );
        if (parent === "hooks" && file !== "index.ts")
          problems.push(
            `hooks/ may only contain hook folders and index.ts. Move "${file}" to hooks/${file.replace(/\.tsx?$/, "")}/index.ts.`,
          );

        // Unit folders keep their code in index; everything else goes into a subfolder.
        if (COMPONENT_PARENTS.includes(grand) && file === "index.ts")
          problems.push(
            "Rename to index.tsx and put the component code in it (no separate component file).",
          );
        else if (COMPONENT_PARENTS.includes(grand) && file !== "index.tsx")
          problems.push(
            `A component folder keeps its code in index.tsx. Move "${file}" into types/, constants/, hooks/ or utils/.`,
          );
        if (grand === "hooks" && file !== "index.ts")
          problems.push(
            `A hook folder keeps its code in index.ts. Move "${file}" into types/, constants/ or utils/.`,
          );

        const depth = dirs.filter((d) => d === "components").length;
        if (depth > MAX_COMPONENT_DEPTH)
          problems.push(
            `Components nested ${depth} levels deep (max ${MAX_COMPONENT_DEPTH}). Flatten or move up.`,
          );

        return problems.length
          ? {
              Program: (node) =>
                problems.forEach((message) =>
                  context.report({ node, message }),
                ),
            }
          : {};
      },
    },
  },
};

// Folders whose contents must be consumed through their index.
const SEGMENTS = [
  "hooks",
  "utils",
  "types",
  "constants",
  "schemas",
  "api",
  "store",
  "context",
  "lib",
  "i18n",
];

// no-restricted-syntax options are replaced (not merged) by later blocks, so build them from parts.
const NO_ENV = {
  selector: "MemberExpression[object.type='MetaProperty'][property.name='env']",
  message:
    'Read env vars from "@/shared/config", which validates them at startup.',
};
const UNIT_ONLY_CODE = [
  NO_ENV,
  {
    selector:
      "TSTypeAliasDeclaration, TSInterfaceDeclaration, TSEnumDeclaration",
    message: "Types go in this unit's types/index.ts, not in the unit file.",
  },
  {
    selector:
      ":function > :matches(Identifier, ObjectPattern) > TSTypeAnnotation > TSTypeLiteral",
    message:
      "Declare the props/params type in types/index.ts (e.g. TProps) instead of inline.",
  },
  {
    selector:
      ":matches(Program, Program > ExportNamedDeclaration) > VariableDeclaration > VariableDeclarator[init.type!=/^(ArrowFunctionExpression|FunctionExpression|CallExpression)$/]",
    message:
      "Constants go in this unit's constants/index.ts, not in the unit file.",
  },
];

// Unit files: page/layout/component index.tsx and hook index.ts.
const UNIT_FILES = [
  "src/pages/*/index.tsx",
  "src/**/components/*/index.tsx",
  "src/**/layouts/*/index.tsx",
  "src/**/hooks/*/index.ts",
];

export default tseslint.config(
  {
    ignores: [
      "dist",
      "build",
      "coverage",
      "node_modules",
      "supabase",
      "src/shared/api/database.types.ts",
    ],
  },

  js.configs.recommended,
  ...tseslint.configs.recommended,

  {
    files: ["src/**/*.{ts,tsx}"],
    plugins: {
      import: importPlugin,
      "check-file": checkFile,
      "react-hooks": reactHooks,
      local,
    },
    settings: {
      "import/resolver": { typescript: { project: "./tsconfig.json" } },
    },
    rules: {
      ...reactHooks.configs.recommended.rules,

      // --- Size -------------------------------------------------------------
      "max-lines": [
        "error",
        { max: 200, skipBlankLines: true, skipComments: true },
      ],
      "max-lines-per-function": [
        "warn",
        { max: 80, skipBlankLines: true, skipComments: true },
      ],
      complexity: ["warn", 12],

      // --- Exports ----------------------------------------------------------
      "import/no-default-export": "error",

      // --- Layers -----------------------------------------------------------
      "import/no-restricted-paths": [
        "error",
        {
          zones: [
            {
              target: "./src/shared",
              from: "./src/features",
              message: "shared must not depend on features.",
            },
            {
              target: "./src/shared",
              from: "./src/pages",
              message: "shared must not depend on pages.",
            },
            {
              target: "./src/shared",
              from: "./src/app",
              message: "shared must not depend on app.",
            },
            {
              target: "./src/features",
              from: "./src/pages",
              message: "features must not depend on pages.",
            },
            {
              target: "./src/features",
              from: "./src/app",
              message: "features must not depend on app.",
            },
            {
              target: "./src/pages",
              from: "./src/app",
              message: "pages must not depend on app.",
            },
            ...isolate(
              "./src/pages",
              "Move shared code into a feature or src/shared.",
            ),
            ...isolate(
              "./src/features",
              "Compose features in a page, or move the code to src/shared.",
            ),
          ],
        },
      ],

      // --- Public API only --------------------------------------------------
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              regex:
                "^@/shared/(?!lib/|ui/|assets/|theme/theme\\.css$)[^/]+/.+",
              message:
                'Import from the folder index, e.g. "@/shared/components".',
            },
            {
              regex: "^@/shared/lib(/[^/]+/.+)?$",
              message:
                'Import one lib wrapper at a time, e.g. "@/shared/lib/toast".',
            },
            {
              regex: "^@/features/[^/]+/.+",
              message:
                'Import a feature through its index, e.g. "@/features/grades".',
            },
            {
              regex: "^@/pages/[^/]+/.+",
              message:
                'Import a page only through its entry point, e.g. "@/pages/PageA".',
            },
            {
              regex: "^(\\.\\./)+(.+/)?(shared|features|pages|app)(/|$)",
              message: 'Use the "@/" alias to reach another layer.',
            },
            {
              regex: "^\\.{1,2}/(.+/)?components/[^/]+/.+",
              message:
                'Import a component through its collection index, e.g. "./components".',
            },
            {
              regex: `^\\.{1,2}/(.+/)?(${SEGMENTS.join("|")})/.+`,
              message: 'Import through the folder index, e.g. "./hooks".',
            },
          ],
        },
      ],

      "no-restricted-syntax": ["error", NO_ENV],

      "import/no-cycle": ["error", { maxDepth: 10 }],
      "import/no-duplicates": "error",
      "import/no-self-import": "error",
      "import/no-useless-path-segments": ["error", { noUselessIndex: true }],

      // --- Naming -----------------------------------------------------------
      "local/structure": "error",
      "check-file/filename-naming-convention": [
        "error",
        {
          "**/!(index|main).tsx": "PASCAL_CASE",
          "**/*Context.ts": "PASCAL_CASE",
          "**/!(index|*Context).ts": "CAMEL_CASE",
        },
        { ignoreMiddleExtensions: true },
      ],
      "@typescript-eslint/naming-convention": [
        "error",
        {
          selector: ["typeAlias", "interface"],
          format: ["PascalCase"],
          prefix: ["T"],
          // Names fixed by libraries (module augmentation) keep their original name.
          filter: {
            regex: "^(LazyLoadedSlices|Register|ImportMeta|ImportMetaEnv)$",
            match: false,
          },
        },
      ],

      // Allows `interface LazyLoadedSlices extends WithSlice<...> {}` (Redux) and module augmentation
      "@typescript-eslint/no-empty-object-type": [
        "error",
        { allowInterfaces: "with-single-extends" },
      ],
    },
  },

  // Components are long JSX trees; the 200-line file limit is their size check.
  { files: ["src/**/*.tsx"], rules: { "max-lines-per-function": "off" } },

  // Unit files hold only the unit: no type declarations, no inline param types, no constants.
  {
    files: UNIT_FILES,
    rules: { "no-restricted-syntax": ["error", ...UNIT_ONLY_CODE] },
  },

  // Collection index files only re-export. Unit files and types/constants/schemas indexes hold code.
  {
    files: ["src/**/index.{ts,tsx}"],
    ignores: [...UNIT_FILES, "src/**/{types,constants,schemas}/index.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "Program > :not(ExportNamedDeclaration[source], ExportAllDeclaration)",
          message:
            'This is a collection index: only re-export, e.g. export { X } from "./X".',
        },
      ],
    },
  },

  // Page entry points: the only default export in the app (React.lazy needs it)
  {
    files: ["src/pages/*/index.tsx"],
    rules: { "import/no-default-export": "off" },
  },

  {
    files: ["src/shared/config/env.ts"],
    rules: { "no-restricted-syntax": "off" },
  },
  {
    files: ["src/**/*.d.ts"],
    rules: {
      "check-file/filename-naming-convention": "off",
      "import/no-default-export": "off",
    },
  },

  // shadcn components are generated: kebab-case, single files, inline prop types, some over 200 lines.
  {
    files: ["src/shared/ui/**"],
    rules: {
      "check-file/filename-naming-convention": "off",
      "@typescript-eslint/naming-convention": "off",
      "max-lines": "off",
    },
  },

  {
    files: ["src/**/*.{test,spec,stories}.{ts,tsx}"],
    rules: {
      "max-lines": [
        "error",
        { max: 400, skipBlankLines: true, skipComments: true },
      ],
      "max-lines-per-function": "off",
      "import/no-default-export": "off",
      "no-restricted-syntax": ["error", NO_ENV],
    },
  },
);
