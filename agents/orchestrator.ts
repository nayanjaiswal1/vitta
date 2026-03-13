import { runCodeAnalyzer, AnalysisResult } from './code-analyzer';
import { runTestPlanner, TestPlanResult, formatTestPlanReport } from './test-planner';

export interface AgentCycleResult {
  cycleNumber: number;
  analysis: AnalysisResult;
  testPlans: TestPlanResult;
  duration: number;
}

export interface OrchestratorConfig {
  maxCycles: number;
  intervalMs: number;
  stopOnZeroIssues: boolean;
}

export class CodeQualityOrchestrator {
  private cycleCount = 0;
  private history: AgentCycleResult[] = [];
  private isRunning = false;
  private config: OrchestratorConfig;

  constructor(config: Partial<OrchestratorConfig> = {}) {
    this.config = {
      maxCycles: config.maxCycles ?? 3,
      intervalMs: config.intervalMs ?? 30000,
      stopOnZeroIssues: config.stopOnZeroIssues ?? true,
    };
  }

  async start(): Promise<void> {
    this.isRunning = true;
    console.log('🚀 Starting Code Quality Orchestrator (AI Agents)...');
    console.log(`Config: maxCycles=${this.config.maxCycles}, interval=${this.config.intervalMs}ms`);

    while (this.isRunning && this.cycleCount < this.config.maxCycles) {
      this.cycleCount++;
      const startTime = Date.now();

      console.log(`\n--- Cycle ${this.cycleCount}/${this.config.maxCycles} ---`);

      try {
        const analysis = await runCodeAnalyzer();
        const testPlans = await runTestPlanner(analysis);

        const result: AgentCycleResult = {
          cycleNumber: this.cycleCount,
          analysis,
          testPlans,
          duration: Date.now() - startTime,
        };

        this.history.push(result);
        this.printCycleSummary(result);

        if (this.config.stopOnZeroIssues && analysis.issues.length === 0) {
          console.log('✅ No issues found! Stopping.');
          break;
        }

        if (this.cycleCount < this.config.maxCycles) {
          console.log(`⏳ Waiting ${this.config.intervalMs}ms before next cycle...`);
          await this.sleep(this.config.intervalMs);
        }
      } catch (error) {
        console.error(`❌ Cycle ${this.cycleCount} failed:`, error);
      }
    }

    this.printFinalReport();
    this.isRunning = false;
  }

  stop(): void {
    this.isRunning = false;
    console.log('🛑 Orchestrator stopped');
  }

  private printCycleSummary(result: AgentCycleResult): void {
    console.log(`📈 Cycle ${result.cycleNumber} Summary:`);
    console.log(`   - Files analyzed: ~50`);
    console.log(`   - Issues found: ${result.analysis.issues.length}`);
    console.log(`   - Test plans generated: ${result.testPlans.plans.length}`);
    console.log(`   - Duration: ${result.duration}ms`);

    if (result.analysis.issues.length > 0) {
      const byCategory = this.groupByCategory(result.analysis.issues);
      console.log('   - Issues by category:');
      for (const [cat, issues] of Object.entries(byCategory)) {
        console.log(`     • ${cat}: ${(issues as any[]).length}`);
      }
    }
  }

  private groupByCategory(issues: any[]): Record<string, any[]> {
    return issues.reduce((acc, issue) => {
      const cat = issue.category;
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(issue);
      return acc;
    }, {});
  }

  private printFinalReport(): void {
    console.log('\n' + '='.repeat(50));
    console.log('📊 FINAL REPORT');
    console.log('='.repeat(50));

    const totalIssues = this.history.reduce((sum, r) => sum + r.analysis.issues.length, 0);
    const totalPlans = this.history.reduce((sum, r) => sum + r.testPlans.plans.length, 0);
    const avgDuration = this.history.reduce((sum, r) => sum + r.duration, 0) / this.history.length;

    console.log(`Total cycles: ${this.cycleCount}`);
    console.log(`Total issues found: ${totalIssues}`);
    console.log(`Total test plans: ${totalPlans}`);
    console.log(`Average cycle duration: ${avgDuration.toFixed(0)}ms`);

    if (totalPlans > 0) {
      console.log('\n--- Test Plan Report ---');
      const allPlans = this.history.flatMap((r) => r.testPlans.plans);
      console.log(formatTestPlanReport(allPlans));
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  getHistory(): AgentCycleResult[] {
    return this.history;
  }
}

export async function runOrchestrator(
  config?: Partial<OrchestratorConfig>,
): Promise<AgentCycleResult[]> {
  const orchestrator = new CodeQualityOrchestrator(config);
  await orchestrator.start();
  return orchestrator.getHistory();
}

export { AgentCycleResult, OrchestratorConfig };
