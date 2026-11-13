#!/usr/bin/env node
/**
 * E2E 结果摘要
 *
 * @description 读取 Playwright JSON reporter 的输出，汇总 expected / unexpected / flaky / skipped，
 * 并写入 GitHub Step Summary（存在 GITHUB_STEP_SUMMARY 时），用于单人维护时的快速回归判断。
 */
import fs from 'node:fs';

const REPORT_FILE = 'test-results/e2e-results.json';

if (!fs.existsSync(REPORT_FILE)) process.exit(0);

const report = JSON.parse(fs.readFileSync(REPORT_FILE, 'utf8'));
const stats = report.stats ?? {};
const flaky = [];

const walk = suites => {
  for (const suite of suites ?? []) {
    for (const spec of suite.specs ?? []) {
      if (spec.tests?.some(test => test.status === 'flaky')) {
        flaky.push(spec.title);
      }
    }
    walk(suite.suites);
  }
};
walk(report.suites);

const lines = [
  '### E2E 结果',
  `- expected: ${stats.expected ?? 0}`,
  `- unexpected: ${stats.unexpected ?? 0}`,
  `- flaky: ${stats.flaky ?? 0}`,
  `- skipped: ${stats.skipped ?? 0}`,
  `- duration: ${((stats.duration ?? 0) / 1000).toFixed(1)}s`,
];
if (flaky.length) {
  lines.push('', '**Flaky 用例**', ...flaky.map(title => `- ${title}`));
}

const markdown = `${lines.join('\n')}\n`;
const summaryFile = globalThis.process.env.GITHUB_STEP_SUMMARY;
if (summaryFile) fs.appendFileSync(summaryFile, markdown);
console.log(markdown);
