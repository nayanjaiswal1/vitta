import { runOrchestrator } from './orchestrator';

const args = process.argv.slice(2);

const config = {
  maxCycles: parseInt(args.find((a) => a.startsWith('--cycles='))?.split('=')[1] || '3'),
  intervalMs: parseInt(args.find((a) => a.startsWith('--interval='))?.split('=')[1] || '30000'),
  stopOnZeroIssues: args.includes('--stop-on-zero'),
};

console.log('Starting AI-Powered Code Quality Agent System...\n');
console.log('This system uses opencode AI agents to:');
console.log('1. Analyze code for quality, flow, best practices, optimization issues');
console.log('2. Generate test plans for found issues');
console.log('3. Continuously monitor and improve code quality\n');

runOrchestrator(config)
  .then((results) => {
    console.log('\n✅ Agent system completed');
    process.exit(0);
  })
  .catch((err) => {
    console.error('❌ Agent system failed:', err);
    process.exit(1);
  });
