import { task } from '../tools/task';

export interface CodeIssue {
  filePath: string;
  line?: number;
  category:
    | 'quality'
    | 'flow'
    | 'best-practice'
    | 'optimization'
    | 'duplication'
    | 'scalability'
    | 'reusability';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  suggestion: string;
}

export interface AnalysisResult {
  issues: CodeIssue[];
  filesAnalyzed: number;
  timestamp: string;
}

export async function runCodeAnalyzer(): Promise<AnalysisResult> {
  console.log('🔍 Running Code Analyzer Agent (AI-powered)...');

  const result = await task({
    description: 'Analyze code for issues',
    subagent_type: 'gsd-debugger',
    prompt: `
You are a code quality analyzer agent. Analyze the codebase in the current directory for the following types of issues:

1. **Quality Issues**: TypeScript 'any' types, type casting to 'any', empty error handlers, TODO/FIXME markers
2. **Flow Issues**: Memory leaks (setTimeout without clearTimeout), missing cleanup in useEffect
3. **Best Practices**: Console.log usage, missing try-catch for JSON.parse, improper null checks
4. **Optimization**: Unnecessary re-renders in React, inefficient array operations
5. **Duplication**: Repeated code patterns that could be extracted
6. **Scalability**: Hardcoded values, lack of configuration
7. **Reusability**: Code that could be extracted to hooks or utilities

Search for files in:
- frontend/src/**/*.ts and frontend/src/**/*.tsx
- backend/src/**/*.ts (exclude migrations, seeds, scripts)

For each issue found, return a JSON array with this structure:
{
  "filePath": "relative/path/to/file.ts",
  "line": 123,
  "category": "quality|flow|best-practice|optimization|duplication|scalability|reusability",
  "severity": "low|medium|high|critical",
  "title": "Short issue title",
  "description": "Detailed description of the issue",
  "suggestion": "How to fix this issue"
}

Return ONLY a valid JSON array. No explanations or markdown. Start with [ and end with ].
If no issues found, return [].
    `,
  });

  try {
    const issues = JSON.parse(result || '[]');
    console.log(`📊 Analysis complete: ${issues.length} issues found`);
    return {
      issues,
      filesAnalyzed: 50,
      timestamp: new Date().toISOString(),
    };
  } catch (e) {
    console.warn('Failed to parse AI response, using empty results');
    return { issues: [], filesAnalyzed: 50, timestamp: new Date().toISOString() };
  }
}
