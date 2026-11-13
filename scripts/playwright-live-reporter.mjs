#!/usr/bin/env node
/**
 * Playwright 实时看板 Reporter
 *
 * @description
 * 在测试进程内启动一个本地 HTTP 服务，通过 SSE 把用例开始/步骤/结束事件推送到浏览器看板；
 * 截图等附件以 URL 形式提供，便于在 headless 执行过程中直接观察测试进展。
 * 通过 `E2E_LIVE=1` 启用，端口可用 `PW_LIVE_PORT` 覆盖。
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const DASHBOARD = fs.readFileSync(
  new URL('./live-dashboard.html', import.meta.url),
  'utf8'
);

/** @type {Set<import('node:http').ServerResponse>} */
const clients = new Set();
/** @type {Map<string, { data: Buffer, contentType: string }>} */
const attachments = new Map();
/** @type {unknown[]} */
const history = [];
let attachmentSeq = 0;
/** @type {import('node:http').Server | undefined} */
let server;

const writeEvent = (res, event) => {
  res.write(`data: ${JSON.stringify(event)}\n\n`);
};

const broadcast = event => {
  history.push(event);
  if (history.length > 2000) history.shift();
  for (const res of clients) writeEvent(res, event);
};

const registerAttachment = attachment => {
  let data;
  if (attachment.body) data = attachment.body;
  else if (attachment.path) {
    try {
      data = fs.readFileSync(attachment.path);
    } catch {
      return null;
    }
  } else {
    return null;
  }
  const id = String(++attachmentSeq);
  attachments.set(id, {
    data,
    contentType: attachment.contentType || 'application/octet-stream',
  });
  return `/attachment/${id}`;
};

const testMeta = test => ({
  id: test.id,
  title: test.title,
  file: path.relative(globalThis.process.cwd(), test.location.file),
  line: test.location.line,
  project: test.parent?.project?.()?.name ?? '',
});

const startServer = port => {
  server = http.createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');

    if (url.pathname === '/') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end(DASHBOARD);
      return;
    }

    if (url.pathname === '/events') {
      res.writeHead(200, {
        'content-type': 'text/event-stream',
        'cache-control': 'no-cache',
        connection: 'keep-alive',
      });
      res.write(': connected\n\n');
      for (const event of history) writeEvent(res, event);
      clients.add(res);
      req.on('close', () => clients.delete(res));
      return;
    }

    if (url.pathname.startsWith('/attachment/')) {
      const item = attachments.get(url.pathname.slice('/attachment/'.length));
      if (!item) {
        res.writeHead(404);
        res.end('not found');
        return;
      }
      res.writeHead(200, {
        'content-type': item.contentType,
        'cache-control': 'no-store',
      });
      res.end(item.data);
      return;
    }

    res.writeHead(404);
    res.end('not found');
  });

  server.on('error', error => {
    if (error.code === 'EADDRINUSE' && port !== 0) {
      startServer(0);
      return;
    }
    throw error;
  });

  server.listen(port, '127.0.0.1', () => {
    const address = server.address();
    const actualPort =
      typeof address === 'object' && address ? address.port : port;
    console.log(`\n[live] 实时看板: http://127.0.0.1:${actualPort}\n`);
  });
  server.unref();
};

export default class LiveReporter {
  onBegin(_config, suite) {
    startServer(Number(globalThis.process.env.PW_LIVE_PORT || 5198));
    broadcast({ type: 'begin', total: suite.allTests().length });
  }

  onTestBegin(test) {
    broadcast({ type: 'test-begin', test: testMeta(test) });
  }

  onStepBegin(test, _result, step) {
    if (step.category !== 'test.step') return;
    broadcast({ type: 'step-begin', testId: test.id, title: step.title });
  }

  onStepEnd(test, _result, step) {
    if (step.category !== 'test.step') return;
    broadcast({
      type: 'step-end',
      testId: test.id,
      title: step.title,
      duration: step.duration,
    });
  }

  onTestEnd(test, result) {
    const resultAttachments = result.attachments
      .map(attachment => ({
        name: attachment.name,
        contentType: attachment.contentType,
        url: registerAttachment(attachment),
      }))
      .filter(item => item.url);

    broadcast({
      type: 'test-end',
      test: testMeta(test),
      status: result.status,
      duration: result.duration,
      error: result.error?.message ?? '',
      attachments: resultAttachments,
    });
  }

  async onEnd(result) {
    broadcast({
      type: 'end',
      status: result.status,
      duration: result.duration,
      stats: result.stats,
    });
    const keep = Number(globalThis.process.env.PW_LIVE_KEEP || 0);
    if (keep > 0) {
      console.log(`[live] 测试结束，看板保留 ${keep}s ...`);
      await new Promise(resolve => setTimeout(resolve, keep * 1000));
    }
  }

  onExit() {
    for (const res of clients) res.end();
    server?.close();
  }
}
