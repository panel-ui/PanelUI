/**
 * The issue forms, the pull request template and the workflow that labels AI use
 * are three files that have to agree on their wording: the workflow finds an
 * author's answer by the text the templates put round it. Reworded in one place,
 * the label would stop being added and nothing would say so.
 *
 * So the workflow's own script is run here, against descriptions built from the
 * real templates.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

const github = (file) => readFile(new URL(`../.github/${file}`, import.meta.url), 'utf8');

/** The workflow's script, taken out of its `run: |` block. */
async function script() {
  const lines = (await github('workflows/label-ai-used.yml')).split('\n');
  const at = lines.findIndex((line) => /^\s*run: \|$/.test(line));
  const indent = lines[at].indexOf('run:') + 2;
  return lines
    .slice(at + 1)
    .map((line) => line.slice(indent))
    .join('\n');
}

/** Runs the script as a runner would, with one issue on GitHub's list, and returns the labels it asked for. */
async function labelsFor(body, labels = []) {
  const requests = [];
  const server = createServer((request, response) => {
    let text = '';
    request.on('data', (chunk) => (text += chunk));
    request.on('end', () => {
      if (request.method === 'GET') {
        assert.match(request.url, /^\/repos\/panel-ui\/PanelUI\/issues\?.*since=\d{4}-\d{2}-\d{2}T/);
        return response.end(JSON.stringify([{ number: 7, body, labels }]));
      }
      requests.push({ url: request.url, method: request.method, ...JSON.parse(text) });
      response.end('[]');
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const folder = await mkdtemp(path.join(tmpdir(), 'label-ai-used-'));
  try {
    // A custom shell gets the script in a file with no extension, and is run by its name.
    const file = path.join(folder, 'script');
    await writeFile(file, await script());
    const code = await new Promise((resolve) => {
      const child = spawn(process.execPath, [file], {
        env: {
          ...process.env,
          GITHUB_API_URL: `http://127.0.0.1:${server.address().port}`,
          GITHUB_REPOSITORY: 'panel-ui/PanelUI',
          GITHUB_TOKEN: 'token',
        },
        stdio: ['ignore', 'ignore', 'inherit'],
      });
      child.on('close', resolve);
    });
    assert.equal(code, 0);
  } finally {
    server.close();
    await rm(folder, { recursive: true, force: true });
  }
  for (const request of requests) {
    assert.equal(request.method, 'POST');
    assert.equal(request.url, '/repos/panel-ui/PanelUI/issues/7/labels');
  }
  return requests.flatMap((request) => request.labels);
}

/** The AI question of an issue form and its options, as written in the file. */
async function aiQuestion(form) {
  const block = (await github(`ISSUE_TEMPLATE/${form}.yml`)).split(/\n(?= {2}- type:)/).find((part) => /\n {4}id: ai\n/.test(part));
  assert.ok(block, `${form}: asks nobody about AI`);
  return {
    label: block.match(/label: (.*)/)[1],
    options: [...block.matchAll(/^ {8}- '(.*)'$/gm)].map(([, option]) => option),
  };
}

test('an untouched pull request template declares nothing', async () => {
  assert.deepEqual(await labelsFor(await github('PULL_REQUEST_TEMPLATE.md')), []);
});

test('ticking the AI box in the pull request template adds the label', async () => {
  const template = await github('PULL_REQUEST_TEMPLATE.md');
  const ticked = template.replace('- [ ] AI was used.', '- [x] AI was used.');
  assert.notEqual(ticked, template);
  assert.deepEqual(await labelsFor(ticked), ['AI-used']);
  assert.deepEqual(await labelsFor(ticked.replace(/\n/g, '\r\n')), ['AI-used']);
  assert.deepEqual(await labelsFor(ticked, [{ name: 'AI-used' }]), []);
  const without = template.replace('- [ ] No AI was used', '- [x] No AI was used');
  assert.notEqual(without, template);
  assert.deepEqual(await labelsFor(without), []);
});

for (const form of ['bug_report', 'feature_request', 'accessibility']) {
  test(`${form}: a yes to the AI question adds the label, and a no does not`, async () => {
    const { label, options } = await aiQuestion(form);
    assert.equal(options.length, 3);
    for (const option of options) {
      // How GitHub writes a form's answers into the issue.
      const body = `### What happened\n\nAI was used in my app\n\n### ${label}\n\n${option}\n\n### Before submitting\n\n- [x] I searched`;
      assert.deepEqual(await labelsFor(body), option.startsWith('Yes') ? ['AI-used'] : [], option);
    }
    assert.deepEqual(await labelsFor(`### ${label}\n\n_No response_\n\n### Next\n\nYes`), []);
  });
}

test('a signed description counts, and an empty one does not break the run', async () => {
  assert.deepEqual(await labelsFor('Fixes the sheet.\n\n🤖 Generated with [a tool](https://example.com)'), ['AI-used']);
  assert.deepEqual(await labelsFor(null), []);
});

test('the workflow starts, and never runs what a pull request brings', async () => {
  const workflow = await github('workflows/label-ai-used.yml');
  const triggers = workflow.slice(workflow.indexOf('\non:'), workflow.indexOf('\npermissions:'));
  // GitHub refuses to start a workflow with this trigger in a public repository.
  assert.doesNotMatch(triggers, /pull_request/);
  assert.match(triggers, /schedule:/);
  const steps = workflow.slice(workflow.indexOf('\njobs:'));
  assert.doesNotMatch(steps, /uses:/);
  // A description put into the script by the runner would be run as code.
  assert.doesNotMatch(steps, /\$\{\{(?! github\.token \}\})/);
  assert.match(workflow, /permissions:\n {2}issues: write\n {2}pull-requests: write\n/);
});

test('the forms ask for the problem in this repository before anything else can be sent', async () => {
  for (const form of ['bug_report', 'feature_request']) {
    const block = (await github(`ISSUE_TEMPLATE/${form}.yml`)).split(/\n(?= {2}- type:)/).find((part) => /\n {4}id: core\n/.test(part));
    assert.match(block ?? '', /required: true/, form);
  }
});
