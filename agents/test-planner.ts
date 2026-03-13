import { task } from '../tools/task';
import { CodeIssue, AnalysisResult } from './code-analyzer';

export interface TestPlan {
  issueId: string;
  filePath: string;
  line?: number;
  category: string;
  testType: 'unit' | 'integration' | 'e2e';
  testCases: TestCase[];
  priority: number;
}

export interface TestCase {
  description: string;
  expectedBehavior: string;
  testMethod: string;
}

export interface TestPlanResult {
  plans: TestPlan[];
  summary: string;
}

export async function runTestPlanner(analysisResult: AnalysisResult): Promise<TestPlanResult> {
  console.log('📋 Running Test Planner Agent (AI-powered)...');

  if (analysisResult.issues.length === 0) {
    return { plans: [], summary: 'No issues to create tests for' };
  }

  const issuesJson = JSON.stringify(analysisResult.issues.slice(0, 20));

  const result = await task({
    description: 'Generate test plans for issues',
    subagent_type: 'gsd-planner',
    prompt: `
You are a test planning agent. Based on the following code issues, generate test plans.

Issues:
${issuesJson}

For each issue, create a test plan with this JSON structure:
{
  "issueId": "ISSUE-1",
  "filePath": "path/to/file.ts",
  "line": 123,
  "category": "quality|flow|best-practice|optimization|duplication|scalability|reusability",
  "testType": "unit|integration|e2e",
  "testCases": [
    {
      "description": "What this test validates",
      "expectedBehavior": "What should happen",
      "testMethod": "How to test (unit test, integration test, manual review, etc.)"
    }
  ],
  "priority": 1-4 (1 is highest)
}

Return ONLY a valid JSON array of test plans. No explanations or markdown.
Return [] if no issues provided.
    `,
  });

  try {
    const plans = JSON.parse(result || '[]');
    console.log(`✅ Generated ${plans.length} test plans`);
    return {
      plans,
      summary: `Generated ${plans.length} test plans from ${analysisResult.issues.length} issues`,
    };
  } catch (e) {
    console.warn('Failed to parse AI response');
    return { plans: [], summary: 'Failed to generate test plans' };
  }
}
